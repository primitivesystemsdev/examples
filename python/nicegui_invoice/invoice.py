"""A local NiceGUI page for one synthetic account. A separate process does the work."""

import argparse
import asyncio
import sqlite3
from pathlib import Path

from first_worker.app_jobs.jobs import Conflict, Jobs

from match import CASES, KEY, PAYMENT, download, read, save, work


def report_page(database: Path, account: str):
    """The operator selects the fixture before serving the page."""
    from nicegui import ui

    case = CASES[account]

    async def page():
        # A new page always starts with a lookup, even after an app restart.
        lock = asyncio.Lock()
        attempted = False
        with ui.column().classes("w-full max-w-xl mx-auto px-3 py-8 gap-5"):
            ui.label("PAYMENT REVIEW    /    LOCAL SAMPLE").classes(
                "text-xs font-bold tracking-widest text-teal-9"
            )
            ui.label(f"How many invoices cover ${PAYMENT / 100:.2f}?").classes(
                "text-3xl font-bold tracking-tight text-blue-grey-10"
            )
            with ui.card().classes("w-full p-6 gap-4").props("flat bordered"):
                with ui.row().classes("w-full justify-between items-center"):
                    ui.label(f"{account.title()} account").classes("text-lg font-medium")
                    ui.label(KEY).classes("font-mono text-blue-grey-8")
                with ui.row().classes("gap-3"):
                    for cents in case.invoices:
                        ui.label(f"${cents / 100:.2f}").classes(
                            "bg-blue-grey-1 text-blue-grey-10 px-4 py-2 rounded text-lg"
                        )
                ui.separator()
                status = ui.label("Checking receipt").classes("text-xl font-semibold").props(
                    "role=status aria-live=polite"
                )
                detail = ui.label().classes("leading-relaxed text-blue-grey-9")
                with ui.row().classes("gap-2 items-center"):
                    submit = ui.button("Save request", color="teal-9")
                    refresh = ui.button("Check again", color="teal-9")
                    export = ui.button("Download CSV", color="teal-9")
                    for button in (submit, refresh, export):
                        button.props("no-caps unelevated")
                        button.set_visibility(False)
            ui.label("Synthetic invoices. Saving a request leaves the calculation for the worker.").classes(
                "text-sm text-blue-grey-8"
            )

        async def update(action):
            nonlocal attempted
            if lock.locked() or (action is save and attempted):
                return
            async with lock:
                for button in (submit, refresh, export):
                    button.set_visibility(False)
                status.set_text("Checking receipt")
                detail.set_text("")
                try:
                    if action is save:
                        attempted = True
                    value = await asyncio.to_thread(action, database, case)
                    if action is download:
                        if value is None:
                            raise Conflict
                        ui.download.content(value, f"{account}-{KEY}.csv", "text/csv")
                        status.set_text("CSV ready")
                        detail.set_text("You can check the same match again without running the worker.")
                        export.set_visibility(True)
                        refresh.set_visibility(True)
                        return
                    if value is None:
                        if attempted:
                            raise Conflict
                        status.set_text("No saved request")
                        detail.set_text("Each invoice can count once. Save this match before starting the worker.")
                        submit.set_visibility(True)
                    elif value["state"] == "pending":
                        attempted = True
                        status.set_text("Request saved")
                        detail.set_text("You can close the app now. Run the worker for this account, then reopen the page or check again.")
                    else:
                        attempted = True
                        count = value["result"]["minimumInvoices"]
                        status.set_text(f"Minimum match · {count} invoices")
                        detail.set_text("This answer came from the saved request.")
                        export.set_visibility(True)
                except Conflict:
                    attempted = True
                    status.set_text("Check the original request")
                    detail.set_text("The saved match is missing or different. Check the account, queue and worker version before continuing.")
                except (OSError, sqlite3.Error, ValueError):
                    attempted = True
                    status.set_text("Receipt unavailable")
                    detail.set_text("Keep the original queue. Check the disk and read the request again before taking another action.")
                refresh.set_visibility(True)

        async def submit_match():
            await update(save)

        async def check_match():
            await update(read)

        async def save_file():
            await update(download)

        submit.on_click(submit_match)
        refresh.on_click(check_match)
        export.on_click(save_file)
        await check_match()

    return page


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    for action in ("init", "serve", "work"):
        command = commands.add_parser(action)
        command.add_argument("database", type=Path)
        if action != "init":
            command.add_argument("account", choices=CASES)
    args = parser.parse_args()
    database = args.database.absolute()
    try:
        if args.action == "init":
            Jobs(database).init()
            print("Created the queue.")
        elif args.action == "work":
            case = CASES[args.account]
            changed = work(database, case)
            if (read(database, case) or {}).get("state") != "succeeded":
                raise Conflict
            print("Saved the match." if changed else "Match already saved.")
        else:
            from nicegui import ui
            ui.run(report_page(database, args.account), host="127.0.0.1", port=8080,
                   reload=False, show=False, title="Invoice match")
    except Conflict:
        raise SystemExit("No matching request. Check the account, saved input and original worker version.") from None
    except FileExistsError:
        raise SystemExit("Path already exists. Use init only for a new queue.") from None
    except (OSError, sqlite3.Error, RuntimeError, ValueError):
        raise SystemExit("Stopped. Check the original queue, app and worker before continuing.") from None


if __name__ == "__main__":
    main()
