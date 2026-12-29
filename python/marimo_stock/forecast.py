# /// script
# requires-python = ">=3.11"
# dependencies = [
#     "marimo==0.26.1",
#     "primitive-fastapi-forecast-demo @ git+https://github.com/primitivesystemsdev/examples.git@708ae8403abca45acf64bc3fa5983c0482e46424#subdirectory=python",
# ]
# ///

import marimo

__generated_with = "0.26.1"
app = marimo.App(width="medium")


@app.cell
def _():
    import marimo as mo
    from contextlib import closing
    from pathlib import Path

    from first_worker import local
    from forecasts import connect, current, record_stock, refresh, start

    return Path, closing, connect, current, local, mo, record_stock, refresh, start


@app.cell
def _(Path, closing, connect, current, local, record_stock, refresh, start):
    database = Path.cwd() / "stock-notebook.sqlite"

    def valid_count(units):
        return type(units) is int and 0 <= units <= 10_000

    def saved_counts():
        counts = {300, 330}
        if database.exists():
            with closing(connect(database)) as db:
                rows = db.execute("SELECT item FROM stock WHERE owner=1 AND item>=3")
                counts.update(row["item"] - 3 for row in rows)
        return sorted(counts)

    def forecast(units, action="read"):
        if not valid_count(units):
            raise ValueError("Choose a whole stock count from 0 to 10,000.")
        # Keep the original two items. Each other count gets its own stable slot.
        item = {300: 1, 330: 2}.get(units, units + 3)
        if not database.exists():
            if action != "approve":
                return {"state": "ready"}
            local.init(database)

        job = local.LocalJob(database)
        with closing(connect(database)) as db:
            row = db.execute(
                "SELECT revision FROM stock WHERE owner=1 AND item=?", (item,)
            ).fetchone()
            if row is None:
                if action != "approve":
                    return {"state": "ready"}
                revision = record_stock(db, 1, item, units, job.target)
            else:
                revision = row["revision"]

            saved = current(db, 1, revision)
            if saved["stock"] != units:
                raise ValueError("Saved input changed. Use a new directory.")
            if action == "approve":
                return start(db, job, 1, revision)
            if saved["state"] == "pending" and action in ("work", "refresh"):
                if action == "work":
                    local.work(database, revision)
                # A worker may have saved its answer just before it stopped.
                return refresh(db, job, 1, revision)
            return saved

    return database, forecast, saved_counts, valid_count


@app.cell
def _(database, mo):
    mo.md(f"""
    # Is another 30 units enough?

    A shop wants enough stock for at least 80% of months. Each forecast
    uses the same 100,000 simulated months of demand. Start with **Approve 300**.
    Once it says **pending**, you can close the notebook and stop the server.

    In this directory run `uv run forecast.py --work 300`. Reopen the app or
    refresh the results. To compare 330 units, approve that level and run
    `uv run forecast.py --work 330`. Try 335 units for an 85% target.
    Editing the count or target never approves a calculation.

    If the worker stopped before printing an answer, choose **Refresh results**
    before running it again. Keep `{database.name}` private to one local user.
    The sales data is synthetic.
    """)
    return


@app.cell
def _(mo):
    comparison = mo.ui.number(0, 10_000, step=1, value=330, label="Compare with")
    comparison
    return (comparison,)


@app.cell
def _(comparison, forecast, mo, valid_count):
    _units = comparison.value
    approve_300 = mo.ui.button(
        label="Approve 300", on_click=lambda _: forecast(300, "approve")
    )
    approve_count = mo.ui.button(
        label=f"Approve {_units}" if valid_count(_units) else "Enter a whole count",
        disabled=not valid_count(_units) or _units == 300,
        on_click=lambda _: forecast(_units, "approve"),
    )
    read_again = mo.ui.run_button(label="Refresh results")
    mo.hstack([approve_300, approve_count, read_again], justify="start")
    return approve_300, approve_count, read_again


@app.cell
def _(approve_300, approve_count, forecast, mo, read_again, saved_counts, valid_count):
    # Reading a button value makes this cell reactive. Only the click saves a request.
    _ = approve_300.value, approve_count.value
    if not mo.running_in_notebook() and "work" in mo.cli_args():
        _units = mo.cli_args()["work"]
        if not valid_count(_units):
            raise SystemExit("Use --work with a whole count from 0 to 10,000.")
        _report = forecast(_units, "work")
        if _report["state"] != "succeeded":
            raise SystemExit(
                f"No confirmed request for {_units}. Check the notebook before retrying."
            )
        print(f"{_units} units", _report["result"])
    _action = "refresh" if read_again.value else "read"
    reports = {units: forecast(units, _action) for units in saved_counts()}
    return (reports,)


@app.cell
def _(mo):
    target = mo.ui.slider(
        50, 100, value=80, label="Target months without a stockout (%)", show_value=True
    )
    target
    return (target,)


@app.cell
def _(mo, reports, target):
    _rows = []
    for _units, _report in reports.items():
        if _report["state"] == "succeeded":
            _result = _report["result"]
            _rate = 100 * (_result["trials"] - _result["stockouts"]) / _result["trials"]
            _verdict = "meets target" if _rate >= target.value else "below target"
            _value = f"{_rate:.3f}% without a stockout, {_verdict}"
        elif _report["state"] == "ready":
            _value = "ready to approve"
        elif _report["state"] == "unconfirmed":
            _value = "unconfirmed. Retry the same approval within one hour."
        elif _report["state"] == "pending":
            _value = f"pending. Run `uv run forecast.py --work {_units}`"
        else:
            _value = _report["state"]
        _rows.append(f"- **{_units} units** — {_value}")
    mo.md("\n".join(_rows))
    return


if __name__ == "__main__":
    app.run()
