"""Bind OpenAI Agents tools to one app-selected local forecast. No model-supplied IDs."""

import asyncio
import json
import sqlite3
from contextlib import closing
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

from first_worker.local import LocalJob
from forecasts import current, start
from inventory_api import Stopped


@dataclass(frozen=True)
class Selection:
    database: Path
    owner: int
    revision: str


@dataclass(frozen=True)
class ForecastTools:
    selected: Selection
    # The app rechecks the signed-in user's access for this selection and action.
    authorize: Callable[[Selection, str], bool]

    def _invoke(self, arguments, submit):
        unavailable = '{"state":"unavailable"}'
        item = self.selected
        try:
            if json.loads(arguments) != {} or not item.database.is_absolute():
                return unavailable
            if self.authorize(item, "read") is not True:
                return unavailable
            mode = "rw" if submit else "ro"
            uri = item.database.as_uri() + "?mode=" + mode
            with closing(sqlite3.connect(uri, uri=True, isolation_level=None)) as db:
                db.row_factory = sqlite3.Row
                row = current(db, item.owner, item.revision)
                if submit and row["state"] == "ready":
                    if self.authorize(item, "start") is not True:
                        return unavailable
                    row = start(db, LocalJob(item.database), item.owner, item.revision,
                                retry_unconfirmed=False)
            state = row["state"]
            if state not in {"ready", "pending", "unconfirmed", "succeeded", "failed",
                             "cancelled", "timed_out"}:
                return unavailable
            reply = {"state": state}
            if not submit and state == "succeeded" and self.authorize(item, "counts") is True:
                trials, count = row["result"]["trials"], row["result"]["stockouts"]
                if type(trials) is not int or trials != 100000 or type(count) is not int or not 0 <= count <= trials:
                    return unavailable
                reply.update(stockouts=count, trials=trials)
            return json.dumps(reply, separators=(",", ":"))
        except (Stopped, sqlite3.Error, OSError, ValueError, TypeError, KeyError):
            return unavailable

    async def status(self, context, arguments):
        return await asyncio.to_thread(self._invoke, arguments, False)

    async def request(self, context, arguments):
        return await asyncio.to_thread(self._invoke, arguments, True)

    def tools(self, *, allow_request=False):
        """Give a fresh agent only the read tool unless explicitly requested."""
        from agents import FunctionTool

        def bind(name, description, callback, approve=False):
            return FunctionTool(
                name=name,
                description=description,
                params_json_schema={"type": "object", "properties": {}, "additionalProperties": False},
                on_invoke_tool=callback,
                needs_approval=approve,
            )

        tools = [bind("forecast_status", "Read the last saved forecast once. Never resubmit.",
                      self.status)]
        if allow_request:
            tools.append(bind("request_forecast", "Ask to queue the selected forecast once.",
                              self.request, approve=True))
        return tools
