"""Create a fresh Panel view for every session. Only one button can submit."""

import sqlite3

import panel as pn

from benchmark import BATCH, KEY, save, status
from timing_jobs.jobs import Conflict


def view():
    submit = pn.widgets.Button(label="Save benchmark", color="primary", disabled=True)
    check = pn.widgets.Button(label="Check result")
    message = pn.pane.Markdown("")

    def refresh(event=None):
        submit.disabled = True
        try:
            if event is not None and event.obj is submit:
                save()
            saved = status()
        except (sqlite3.Error, Conflict):
            message.object = "Check the original queue and calculation before continuing."
            return
        message.object = saved or "No saved request."
        submit.disabled = saved is not None

    submit.on_click(refresh)
    check.on_click(refresh)
    refresh()

    return pn.Column(
        "## Did the new renderer save time?",
        f"**{KEY}** · Old minus new, in milliseconds. Each pair uses the same trace.",
        pn.pane.Markdown(" ".join(f"`{x:+}`" for x in BATCH["savings_ms"])),
        "Count all label assignments with at least this much total time saved.",
        "If pending, first check whether a worker is running. If none is, run "
        "`python3 -EBS benchmark.py work` once in the trial folder.",
        pn.Row(submit, check),
        message,
    )


if __name__ == "__main__":
    pn.serve(
        view, address="127.0.0.1", port=5006, show=False,
        websocket_origin="127.0.0.1:5006",
    )
