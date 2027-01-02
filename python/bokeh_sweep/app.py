"""One private Bokeh document per visit. The worker runs separately."""

import sqlite3

from bokeh.layouts import column, row
from bokeh.models import Button, ColumnDataSource, Paragraph, Select
from bokeh.plotting import curdoc, figure

from sweep import DAMPING, QUEUE, Conflict, Jobs, inspect_sweep, save, status


def dashboard(jobs):
    damping = Select(title="Damping", value="0.20", options=list(DAMPING))
    submit = Button(name="submit", label="Save sweep", button_type="primary", width=220)
    refresh = Button(name="refresh", label="Refresh")
    message = Paragraph(width=680)
    source = ColumnDataSource(name="positions", data=dict(amplitude=[], position=[]))
    plot = figure(
        width=680, height=360, title="Duffing oscillator",
        x_axis_label="Drive amplitude", y_axis_label="Position after each cycle",
        x_range=(-0.01, 0.41), y_range=(-2, 2),
    )
    plot.scatter("amplitude", "position", source=source, size=5, alpha=0.55)

    def update(write=False):
        value = damping.value
        plot.title.text = f"Duffing oscillator at damping {value}"
        submit.disabled = True
        try:
            if write:
                save(jobs, value)
            missing, pending, points = inspect_sweep(jobs, value)
        except (Conflict, OSError, ValueError, sqlite3.Error):
            source.data = dict(amplitude=[], position=[])
            message.text = "Stop. Check the original queue and model with the status command."
            return
        source.data = points
        submit.disabled = not missing
        submit.label = f"Save {len(missing)} unsaved amplitudes" if missing else "Saved"
        message.text = status(missing, pending)
        if pending and not missing:
            message.text += f". Run python3 -EBS sweep.py work {value} and refresh."

    submit.on_click(lambda: update(write=True))
    refresh.on_click(lambda: update())
    damping.on_change("value", lambda attr, old, new: update())
    update()
    return column(row(damping, submit, refresh), message, plot)


curdoc().add_root(dashboard(Jobs(QUEUE)))
