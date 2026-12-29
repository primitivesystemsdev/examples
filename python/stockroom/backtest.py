"""Create a private, restartable backtest from weekly sales. Queue nothing."""

import argparse
import hashlib
import json
import sqlite3
from pathlib import Path

from first_worker.app_jobs.jobs import Jobs

from .__main__ import counts, read_file, source_file

ROOT = Path(__file__).resolve().parents[1]


def prepare(source, project, horizon):
    raw = read_file(source)
    sales = counts(raw)
    if source.suffix != ".csv" or not 1 <= horizon <= 12 or len(sales) < 4 + horizon:
        raise ValueError
    # Only validated dates and integers enter the snapshot. Keep data out of code.
    dates = [line[:10] for line in raw.decode("utf-8-sig").splitlines()[1:]]
    history = json.dumps({"horizon": horizon, "weeks": list(zip(dates, sales))},
                         indent=2).encode("ascii")
    files = {
        "LICENSE": source_file(ROOT / "LICENSE"),
        ".gitignore": b"*\n",
        "history.json": history,
        "backtest/__init__.py": b"",
        "backtest/__main__.py": source_file(ROOT / "stockroom/scorecard.py"),
        "backtest/calculation.py": source_file(ROOT / "stockroom/model.py"),
        "backtest/jobs.py": source_file(ROOT / "first_worker/app_jobs/jobs.py"),
    }
    project.mkdir(mode=0o700)
    (project / "backtest").mkdir()
    for name, data in files.items():
        with (project / name).open("xb") as output:
            output.write(data)

    # Use the standard queue schema. Pin the model and the held-out sales too.
    jobs = Jobs(project.resolve() / "results.sqlite")
    jobs.init()
    with jobs.connect() as db, db:
        db.execute("CREATE TABLE review AS SELECT ? AS history, ? AS revision",
                   (hashlib.sha256(history).hexdigest(),
                    hashlib.sha256(files["backtest/calculation.py"]).hexdigest()))
    return (len(sales) - 4) // horizon


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path)
    parser.add_argument("project", type=Path, help="New private folder")
    parser.add_argument("--horizon", type=int, default=1, help="Weeks per test period (1–12)")
    args = parser.parse_args()
    try:
        periods = prepare(args.csv, args.project, args.horizon)
    except FileExistsError:
        parser.error("Keep the existing folder. Choose a new folder for a new backtest.")
    except ValueError:
        parser.error("Use a week,units CSV with 4 training weeks plus at least one full "
                     "test period, up to 520 consecutive Mondays. Choose 1–12 weeks per period.")
    except (OSError, sqlite3.Error):
        parser.error("Check the CSV, checkout and new folder. Stop if setup was interrupted.")
    print(f"Prepared {periods} periods. Review history.json and backtest/ before approval.")


if __name__ == "__main__":
    main()
