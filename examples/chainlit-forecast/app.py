import asyncio
import sqlite3

import chainlit as cl
from inventory_api import Stopped

from forecast import approve, read_forecast


def describe(forecast):
    state = forecast["state"]
    if state == "ready":
        return "No forecast queued. Start a new chat to review the request."
    if state == "pending":
        return (
            "Queued. You can close this chat. Run the worker, then reopen "
            "the chat or type status."
        )
    if state == "succeeded":
        result = forecast["result"]
        return (
            f"With {forecast['stock']} units, the shop ran out in "
            f"{result['stockouts']:,} of {result['trials']:,} simulated months."
        )
    return f"Forecast state is {state}. Stop and check the original receipt."


async def show_forecast(*, offer_approval=False):
    try:
        revision, forecast = await asyncio.to_thread(read_forecast)
        if offer_approval and forecast["state"] == "ready":
            choice = await cl.AskActionMessage(
                content=(
                    f"Queue a local forecast for {forecast['stock']} units? "
                    "The worker runs separately."
                ),
                actions=[
                    cl.Action(
                        name="queue", payload={"queue": True}, label="Queue forecast"
                    ),
                    cl.Action(name="cancel", payload={"queue": False}, label="Cancel"),
                ],
            ).send()
            if choice and choice.get("payload") == {"queue": True}:
                forecast = await asyncio.to_thread(approve, revision)
            else:
                _, forecast = await asyncio.to_thread(read_forecast)
        text = describe(forecast)
    except (OSError, sqlite3.Error, Stopped):
        text = "Cannot verify the forecast. Check the original folder and receipt."
    await cl.Message(content=text).send()


@cl.on_chat_start
async def start():
    await show_forecast(offer_approval=True)


@cl.on_message
async def refresh(message: cl.Message):
    if message.content.strip().lower() == "status":
        await show_forecast()
    else:
        await cl.Message(content="Type status to check the saved forecast.").send()
