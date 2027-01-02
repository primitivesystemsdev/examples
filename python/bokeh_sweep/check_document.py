"""Exercise a real Bokeh document without starting an HTTP server."""

import runpy
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from bokeh.document import Document
from bokeh.events import ButtonClick
from bokeh.io.doc import patch_curdoc
from bokeh.models import Select

import sweep


def open_page(queue):
    doc = Document()
    with patch.object(sweep, "QUEUE", queue), patch_curdoc(doc):
        runpy.run_path(str(Path(__file__).with_name("app.py")))
    return doc


class DocumentTest(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.queue = Path(folder.name) / "oscillator.sqlite"
        self.jobs = sweep.Jobs(self.queue)
        self.jobs.init()

    def test_close_finish_and_reopen(self):
        first = open_page(self.queue)
        submit = first.get_model_by_name("submit")
        first.callbacks.trigger_event(ButtonClick(submit))
        self.assertTrue(submit.disabled)
        first.clear()

        self.assertEqual(sweep.work(self.jobs, "0.20", once=True), 1)
        second = open_page(self.queue)
        source = second.get_model_by_name("positions")
        self.assertEqual(source.data["position"], [1.0] * 24)
        damping = second.select_one({"type": Select})
        damping.value = "0.30"
        self.assertEqual(source.data["position"], [])
        damping.value = "0.20"
        self.assertEqual(len(source.data["position"]), 24)

        self.assertEqual(sweep.work(self.jobs, "0.20"), 20)
        second.callbacks.trigger_event(ButtonClick(second.get_model_by_name("refresh")))
        self.assertEqual(len(source.data["position"]), 504)

    def test_reopen_while_another_session_is_live(self):
        live = open_page(self.queue)
        stale = open_page(self.queue)
        live.callbacks.trigger_event(ButtonClick(live.get_model_by_name("submit")))
        self.assertEqual(sweep.work(self.jobs, "0.20", once=True), 1)
        live.select_one({"type": Select}).value = "0.30"

        reopened = open_page(self.queue)
        self.assertEqual(reopened.select_one({"type": Select}).value, "0.20")
        self.assertEqual(len(reopened.get_model_by_name("positions").data["position"]), 24)
        self.assertEqual(live.get_model_by_name("positions").data["position"], [])

        # A tab opened before the first save still shows an enabled button.
        stale.callbacks.trigger_event(ButtonClick(stale.get_model_by_name("submit")))
        self.assertTrue(stale.get_model_by_name("submit").disabled)
        self.assertEqual(sweep.work(self.jobs, "0.20"), 20)
        self.assertEqual(len(sweep.inspect_sweep(self.jobs, "0.30")[0]), 21)
