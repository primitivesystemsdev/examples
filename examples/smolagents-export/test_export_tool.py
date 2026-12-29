"""Run from this directory with python -B -m unittest test_export_tool."""
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

from smolagents import ToolCallingAgent
from smolagents.models import Model

from export_tool import CheckExport, CLI, NODE


class OfflineModel(Model):
    def generate(self, *args, **kwargs):
        raise AssertionError("No generation expected")


def check_without_node(selected_export):
    """Return the agent's reply and the number of attempts to start Node."""
    agent = ToolCallingAgent(tools=[CheckExport(selected_export)], model=OfflineModel())
    with (
        patch("export_tool.NODE", "/private/node"),
        patch.object(subprocess, "run", side_effect=OSError("/private/node")) as run,
    ):
        reply = str(agent.execute_tool_call("check_selected_export", {}))
        return reply, run.call_count


class ExportTest(unittest.TestCase):
    def test_callback_error_is_hidden(self):
        for error in (PermissionError(13, "Denied", "/private/alice"), Exception("alice's data")):
            with self.subTest(error=error):
                self.assertEqual(check_without_node(Mock(side_effect=error)), ("unknown", 0))
        # Stopping the app must still work.
        with self.assertRaises(KeyboardInterrupt):
            check_without_node(Mock(side_effect=KeyboardInterrupt))

    def test_malformed_selection_never_starts_node(self):
        with tempfile.TemporaryDirectory() as root:
            valid = (root, "november", "2026-11", "november.csv")
            # Each case below differs from this one, which does reach Node.
            self.assertEqual(check_without_node(lambda: valid), ("unknown", 1))
            names = valid[1:]
            for selected in (
                "/private/alice",
                valid[:3],
                (*valid, "extra"),
                (None, *names),
                (".", *names),
                (f"{root}/missing", *names),
                (f"{root}\0", *names),
                (root, 7, "2026-11", "november.csv"),
                (root, "--help", "2026-11", "november.csv"),
                (root, "november\n", "2026-11", "november.csv"),
                (root, "november", "2026-13", "november.csv"),
                (root, "november", "2026-11", "../november.csv"),
            ):
                with self.subTest(selected=selected):
                    self.assertEqual(check_without_node(lambda: selected), ("unknown", 0))

    def test_lost_replies(self):
        self.assertTrue(NODE and Path(NODE).is_absolute(), "Put Node on an absolute PATH")
        with tempfile.TemporaryDirectory(prefix="Export trial ") as root:
            def node(script, *args, cwd=root):
                subprocess.run(
                    [NODE, script, *args], cwd=cwd, env={}, check=True,
                    stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, timeout=30,
                )

            node(CLI.parent / "first-worker.mjs", "--init")
            queue = Path(root) / "first-export"
            database = queue / "first-export.sqlite"
            csv = queue / "november.csv"
            key, month = "november", "2026-11"
            selected = (queue, key, month, csv.name)

            def new_agent():
                return ToolCallingAgent(tools=[CheckExport(lambda: selected)], model=OfflineModel())

            agent = new_agent()

            def check():
                return str(agent.execute_tool_call("check_selected_export", {}))

            self.assertEqual(check(), "unknown")
            self.assertFalse(database.exists())
            node("worker.mjs", "request", key, month, cwd=queue)
            self.assertEqual(check(), "pending")
            node("worker.mjs", "work-checked", key, month, cwd=queue)
            self.assertEqual(check(), "unknown")
            self.assertFalse(csv.exists())
            node("save-csv.mjs", key, month, csv.name, cwd=queue)
            saved = database.read_bytes()
            agent = new_agent()  # No previous agent state.
            self.assertEqual(check(), "verified")
            self.assertEqual(check(), "verified")
            for changed in (None, (queue, key, "2026-12", csv.name), PermissionError("session expired")):
                with self.subTest(changed=changed):
                    lookup = Mock(side_effect=[selected, changed])
                    switched = ToolCallingAgent(tools=[CheckExport(lookup)], model=OfflineModel())
                    answer = switched.execute_tool_call("check_selected_export", {})
                    self.assertEqual(str(answer), "unknown")
                    self.assertEqual(lookup.call_count, 2)
            selected = (str(queue), key, month, csv.name)
            self.assertEqual(check(), "verified")
            selected = (queue, key, "2026-12", csv.name)
            self.assertEqual(check(), "unknown")
            selected = (queue, key, month, csv.name)
            csv.write_bytes(b"changed")
            self.assertEqual(check(), "unknown")
            self.assertEqual(csv.read_bytes(), b"changed")
            self.assertEqual(database.read_bytes(), saved)
            csv.unlink()
            node("save-csv.mjs", key, month, csv.name, cwd=queue)
            self.assertEqual(check(), "verified")
            selected = None
            self.assertEqual(check(), "unknown")
