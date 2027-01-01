"""One synthetic shop. No credentials, network client or hosted work."""

import sys
from contextlib import closing
from pathlib import Path

import solara

from first_worker import local
from forecasts import connect
from solara_forecast import Forecast

DATABASE = Path("solara-demo.sqlite")


def init():
    local.init(DATABASE)


def work():
    if not DATABASE.is_file():
        raise SystemExit("First run python -m solara_demo init")
    # The local service can have a run before the panel recovers its lost reply.
    with closing(connect(DATABASE)) as db:
        row = db.execute(
            """SELECT d.key, d.run, d.stock FROM forecasts f
               JOIN stock USING (owner, item, revision)
               JOIN demo d ON d.key=f.request_key AND d.stock=f.units
               WHERE f.owner=1 AND f.item=1 AND f.sent IS NOT NULL
                 AND (f.run IS NULL OR f.run=d.run)
                 AND f.terminal IS NULL AND d.answer IS NULL"""
        ).fetchone()
    if row is None:
        raise SystemExit("No waiting forecast")
    result = local.work(DATABASE, receipt=dict(row))
    if result is None:
        raise SystemExit("No waiting forecast")
    print(result)


@solara.component
def Page():
    if not DATABASE.is_file():
        return solara.Warning("First run python -m solara_demo init")
    with closing(connect(DATABASE)) as db:
        revision = db.execute("SELECT revision FROM stock WHERE item=1").fetchone()[0]
    solara.Info("Local simulation. The first reply is deliberately lost.")
    Forecast(
        DATABASE,
        revision,
        reader=lambda: 1,
        approve=lambda owner, selected, recover: True,
        get_api=lambda: local.LocalJob(DATABASE, lose_reply=True),
    )


if __name__ == "__main__":
    if sys.argv[1:] == ["init"]:
        init()
    elif sys.argv[1:] == ["work"]:
        work()
    else:
        raise SystemExit("Use python -m solara_demo init or python -m solara_demo work")
