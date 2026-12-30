"""Exercise the local worker in a new process, optionally with OpenAI Agents installed."""

import argparse
import asyncio
import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

from first_worker import local
from openai_forecast import ForecastTools, Selection


async def check(sdk):
    if sdk:
        from agents import set_tracing_disabled
        from agents.tool_context import ToolContext

        set_tracing_disabled(True)

    async def call(binding, submit=False):
        if not sdk:
            callback = binding.request if submit else binding.status
            return json.loads(await callback(None, "{}"))

        tools = binding.tools(allow_request=submit)
        tool = tools[-1]
        names = ["forecast_status", "request_forecast"] if submit else ["forecast_status"]
        if ([t.name for t in tools] != names or tool.needs_approval is not submit
                or tool.params_json_schema["properties"]):
            raise RuntimeError("Unexpected tool or approval policy.")
        context = ToolContext(context=None, tool_name=tool.name, tool_call_id="sample",
                              tool_arguments="{}")
        return json.loads(await tool.on_invoke_tool(context, "{}"))

    with TemporaryDirectory() as tmp:
        path = Path(tmp).resolve() / "stock.sqlite"
        item = Selection(path, 1, local.init(path))
        # Synthetic operator approval. No agent run or SDK approval UI here.
        writer = ForecastTools(item, lambda selected, action:
                               selected == item and action in {"read", "start"})
        await call(writer, submit=True)  # Drop the reply.
        reader = ForecastTools(item, lambda selected, action:
                               selected == item and action in {"read", "counts"})
        pending = await call(reader)
        if pending != {"state": "pending"}:
            raise RuntimeError("No confirmed receipt. Stop without resubmitting.")
        print(json.dumps(pending), flush=True)

        # Only the operator can run the worker and refresh the saved receipt.
        for command in ("work", "refresh"):
            subprocess.run(
                [sys.executable, "-EBS", "local_chat.py", command, str(path), item.revision],
                cwd=Path(__file__).resolve().parent, check=True, stdout=subprocess.DEVNULL,
            )
        result = await call(reader)
        if result != {"state": "succeeded", "stockouts": 49415, "trials": 100000}:
            raise RuntimeError("Unexpected saved forecast.")
        print(json.dumps(result))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sdk", action="store_true", help="invoke the SDK's FunctionTool objects")
    asyncio.run(check(parser.parse_args().sdk))
