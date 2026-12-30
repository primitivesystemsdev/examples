"""Exercise an SDK approval pause and app permission changes without a provider."""

import asyncio
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from agents import Agent, Model, ModelResponse, RunConfig, Runner, Usage, set_tracing_disabled
from openai.types.responses import ResponseFunctionToolCall, ResponseOutputMessage, ResponseOutputText

from first_worker import local
from openai_forecast import ForecastTools, Selection


class RequestOnce(Model):
    """Ask for the bound forecast, then finish. All responses are fixtures."""

    def __init__(self):
        self.turns = 0

    async def get_response(self, *args, **kwargs):
        self.turns += 1
        if self.turns == 1:
            item = ResponseFunctionToolCall(
                name="request_forecast", arguments="{}", id="fc_1",
                call_id="call_1", type="function_call",
            )
        elif self.turns == 2:
            item = ResponseOutputMessage(
                id="msg_2", type="message", status="completed", role="assistant",
                content=[ResponseOutputText(type="output_text", text="done", annotations=[])],
            )
        else:
            raise RuntimeError("The fixture should request only one forecast.")
        return ModelResponse(output=[item], usage=Usage(), response_id=None)

    def stream_response(self, *args, **kwargs):
        raise RuntimeError("This exercise uses Runner.run.")


async def check(approve, revoke, expected):
    with TemporaryDirectory() as tmp:
        database = Path(tmp).resolve() / "stock.sqlite"
        selection = Selection(database, 1, local.init(database))
        grants = {"read", "start"}

        def authorized(item, action):
            return item == selection and action in grants

        binding = ForecastTools(selection, authorized)
        agent = Agent(
            name="Forecast request", model=RequestOnce(),
            tools=binding.tools(allow_request=True),
        )
        config = RunConfig(tracing_disabled=True, trace_include_sensitive_data=False)

        async def saved_state():
            return json.loads(await binding.status(None, "{}"))["state"]

        paused = await Runner.run(agent, "Request this forecast", run_config=config, max_turns=4)
        if len(paused.interruptions) != 1 or await saved_state() != "ready":
            raise RuntimeError("Expected an approval pause before any request was saved.")

        # Simulate a human decision. Keep this state and selection together.
        state = paused.to_state()
        if approve:
            state.approve(paused.interruptions[0])
        else:
            state.reject(paused.interruptions[0])
        if revoke:
            grants.remove("start")

        resumed = await Runner.run(agent, state, run_config=config, max_turns=4)
        if resumed.interruptions or resumed.final_output != "done":
            raise RuntimeError("Expected the same SDK run to finish.")
        actual = await saved_state()
        if actual != expected:
            raise RuntimeError(f"Expected {expected}, got {actual}.")
        print("approved" if approve else "rejected", "revoked" if revoke else "unchanged", actual)


async def main():
    set_tracing_disabled(True)
    await check(False, False, "ready")
    await check(True, True, "ready")
    await check(True, False, "pending")


if __name__ == "__main__":
    asyncio.run(main())
