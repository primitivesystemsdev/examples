"""Check a private First Worker export without sending the CSV to a model."""

import json
import os
import re
import subprocess
from pathlib import Path
from shutil import which

from smolagents import Tool

# Run reviewed code from the examples checkout, never code from the data folder.
CLI = Path(__file__).resolve().parents[1] / "first-export"
NODE = which("node")

# The ID, month and filename rules from save-csv.mjs.
PATTERNS = (
    re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,63}"),
    re.compile(r"[0-9]{4}-(0[1-9]|1[0-2])"),
    re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,123}\.csv"),
)


def valid_selection(selected):
    if not isinstance(selected, tuple) or len(selected) != 4:
        return False
    folder, *names = selected
    # os.path.isdir returns False for unreadable paths where Path.is_dir can raise.
    return (
        isinstance(folder, (str, Path)) and os.path.isabs(folder) and os.path.isdir(folder)
        and all(isinstance(name, str) and pattern.fullmatch(name)
                for name, pattern in zip(names, PATTERNS))
    )


class CheckExport(Tool):
    name = "check_selected_export"
    description = (
        "Check the previously selected CSV export. Pending means wait. "
        "Only verified confirms the saved file. Never start or retry a job."
    )
    inputs = {}
    output_type = "string"

    def __init__(self, selected_export):
        super().__init__()
        self.selected_export = selected_export

    def _current(self):
        # The app owns the selection. Never pass a callback failure to the model.
        try:
            selected = self.selected_export()
            return selected if valid_selection(selected) else None
        except Exception:
            return None

    def forward(self) -> str:
        selected = self._current()
        if selected is None or not NODE or not Path(NODE).is_absolute():
            return "unknown"
        folder, key, month, filename = selected

        # The customer can switch accounts while the CLI is reading the file.
        def confirmed(state):
            return state if self._current() == selected else "unknown"

        def read(script, *args):
            reply = subprocess.run(
                [NODE, CLI / script, *args], cwd=folder, env={},
                stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                timeout=15, check=True,
            )
            return json.loads(reply.stdout)

        try:
            job = read("worker.mjs", "status", key)
            if job["id"] != key or job["month"] != month:
                return "unknown"
            if job["status"] == "pending":
                return confirmed("pending")
            if job["status"] != "succeeded":
                return "unknown"
            check = read("save-csv.mjs", "--check", key, month, filename)
            if check == {**job, "status": "verified", "file": filename}:
                return confirmed("verified")
        except (OSError, subprocess.SubprocessError, KeyError, TypeError, ValueError):
            pass
        return "unknown"
