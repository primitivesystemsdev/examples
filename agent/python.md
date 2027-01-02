# A first long report in FastAPI

**Already sent it or unsure?** GET the original report URL with the same owner and database. Match the ID, revision and `inputSha256` to the approved request. Stop if missing or different. Never POST again to check. For the demo below, run only `python3 -EBS trial.py read` in the original folder with the same disk after the process exits.

Use `BackgroundTasks` for quick callbacks you can lose. Keep a queue that meets your deadline. Need your first report to survive a restart? Try Primitive Systems’ SQLite example on one host with private persistent storage. On ephemeral hosts or across machines, use a shared queue.

## Save a request and exit

Run locally with Python 3.11+, SQLite and Bash or Zsh on macOS or Linux. Start outside your app. Get approval to download the pinned files. Keep the path. Stop on errors.

```sh
base=https://raw.githubusercontent.com/primitivesystemsdev/examples/39917146eb321488f5b08970f01cb8d3d5099e5a/python/first_worker/app_jobs
mkdir -m 700 march && cd march && pwd -P &&
mkdir report_jobs &&
curl -qfsS "$base/jobs.py" -o report_jobs/jobs.py &&
curl -qfsS "$base/calculation.py" -o report_jobs/calculation.py &&
shasum -a 256 -c <<'SUMS'
bf5ed115a71c188cddd711db4a7075563623e4e009983587f524a0ec51764840  report_jobs/jobs.py
c30f883cd0d825adebbfa73f635be3e89ac3d5fa3bfb42c727e70d6f8bd30407  report_jobs/calculation.py
SUMS
```

After two `OK` checks, review both files. Save one synthetic report.

```sh
cat >trial.py <<'PY' &&
import sys
from pathlib import Path
from report_jobs.jobs import Jobs

jobs = Jobs(Path.cwd() / "reports.sqlite")
batch = {"payment": 125, "invoices": [50, 75]}
match sys.argv[1:]:
    case ["save"]:
        jobs.init()
        jobs.submit(1, "march", batch)
    case ["work"]:
        jobs.work_approved(1, "march", jobs.revision, batch)
    case ["read"]:
        pass
    case _:
        raise SystemExit(2)
print(jobs.read(1, "march"))
print("Other owner", jobs.read(2, "march"))
PY
python3 -EBS trial.py save
```

Expect `pending`. Keep both hashes. Reopen the folder in a new terminal.

```sh
python3 -EBS trial.py read
```

Only for `pending`, with approval, matching hashes and no active worker, run once and recheck.

```sh
python3 -EBS trial.py work &&
python3 -EBS trial.py read
```

Expect `succeeded`, `minimumInvoices` of 2 and `Other owner None`. Avoid side effects. Interrupted calculations can repeat.

## Connect FastAPI

Use the full `app_jobs` package as `report_jobs` with Pydantic 2. [Mount the router](https://github.com/primitivesystemsdev/examples/blob/39917146eb321488f5b08970f01cb8d3d5099e5a/python/first_worker/app_jobs/README.md#connect-your-existing-app) with authentication and server-side approval checks. Share one absolute database path between API and worker. [The route](https://github.com/primitivesystemsdev/examples/blob/39917146eb321488f5b08970f01cb8d3d5099e5a/python/first_worker/app_jobs/routes.py) saves before returning 202. With prefix `/api`, GET `/api/reports/{key}` for the result.
