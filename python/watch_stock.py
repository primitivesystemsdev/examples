# /// script
# requires-python = ">=3.11"
# dependencies = ["prompt-toolkit==3.0.52"]
# ///
"""Watch the local asyncio forecast from another terminal. Press q to leave."""

import argparse
import asyncio
import sqlite3
from pathlib import Path

from prompt_toolkit import Application
from prompt_toolkit.key_binding import KeyBindings
from prompt_toolkit.layout import Layout
from prompt_toolkit.widgets import Label

from async_stock import read
from inventory_api import Stopped


async def watch(database, revision):
    status = Label("Checking the saved forecast...  (q to leave)")
    keys = KeyBindings()
    app = Application(layout=Layout(status), key_bindings=keys, full_screen=True)

    @keys.add("q")
    @keys.add("c-c")
    def leave(event):
        event.app.exit()

    async def refresh():
        while True:
            try:
                saved = await read(database, revision)
                state = saved["state"]
                message = state
                if state == "succeeded":
                    result = saved["result"]
                    message = f"{result['stockouts']:,} stockouts in {result['trials']:,} trials"
                elif state == "unconfirmed":
                    message = "Approval unconfirmed. Check the receipt before proceeding."
            except (OSError, sqlite3.Error, Stopped, KeyError, TypeError, ValueError):
                state = "unavailable"
                message = "Check the original folder and saved revision."
            status.text = f"{message}  (q to leave)"
            app.invalidate()
            if state != "pending":
                return
            await asyncio.sleep(1)

    def start():
        app.create_background_task(refresh())

    await app.run_async(pre_run=start)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    folder = parser.parse_args().folder
    try:
        revision = (folder / "revision.txt").read_text().strip()
    except (OSError, UnicodeError):
        parser.exit(1, "Check the original folder and saved revision.\n")
    if not revision:
        parser.exit(1, "The saved revision is empty.\n")
    asyncio.run(watch(folder / "stock.sqlite3", revision))
