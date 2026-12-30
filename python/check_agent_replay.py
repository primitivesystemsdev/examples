"""Lose an invoice tool response on either side of a local queue commit.

Run python3 -EBS python/check_agent_replay.py from the examples checkout.
With pydantic-ai-slim==2.84.0 already in your environment, run
python3 -EsB python/check_agent_replay.py --pydantic

The default calls the tool directly. The optional path dispatches through
Pydantic AI's TestModel with real model requests disabled. Rebind the same
name on resume, restore the original approval, recheck access and never
give a replay the initial grant. Reconcile unknown outcomes in the app.
Use invoice_chat.py for the FastAPI route.
"""

import argparse
import hashlib
import os
import subprocess
import sys
from dataclasses import dataclass, replace
from functools import wraps
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from first_worker.app_jobs.jobs import REVISION, Jobs, encode


@dataclass(frozen=True)
class Approval:
    database: Path
    owner: int
    key: str
    revision: str
    invoices: tuple[int, ...]
    payment: int

    def batch(self):
        return {"invoices": list(self.invoices), "payment": self.payment}


def bind(jobs, approved, can_read, *, take_grant=None):
    """Bind one app-selected operation. On resume always omit take_grant."""
    def invoice_report() -> dict:
        """Check the selected invoice match. Never retry an unknown outcome."""
        if jobs.path != approved.database or can_read(approved) is not True:
            return {"state": "unavailable"}
        if jobs.revision != approved.revision:
            return {"state": "conflict"}
        batch = approved.batch()
        owner, key = approved.owner, approved.key
        receipt = jobs.read(owner, key)
        if receipt is None and take_grant is not None and take_grant(approved) is True:
            receipt = jobs.submit(owner, key, batch)
        if receipt is None:
            return {"state": "unknown"}
        digest = hashlib.sha256(encode(batch).encode()).hexdigest()
        if (receipt["id"], receipt["revision"], receipt["inputSha256"]) != (
            key, approved.revision, digest,
        ):
            return {"state": "conflict"}
        return {"state": receipt["state"]}

    return invoice_report


def reviewed(database, revision):
    # Stand-in for a snapshot saved by the host before the first dispatch.
    return Approval(database, 7, "march", revision, (50, 75, 100), 125)


def can_read(item):
    return item.owner == 7


def dispatch(tool, use_sdk):
    if not use_sdk:
        return tool()

    from pydantic_ai import Agent, models
    from pydantic_ai.messages import ToolCallPart, ToolReturnPart
    from pydantic_ai.models.test import TestModel

    with models.override_allow_model_requests(False):
        model = TestModel(call_tools=["invoice_report"])
        result = Agent(tools=[tool]).run_sync("Check my report.", model=model)
    parts = [part for message in result.new_messages() for part in message.parts]
    (call,) = [p for p in parts if isinstance(p, ToolCallPart)]
    (reply,) = [p for p in parts if isinstance(p, ToolReturnPart)]
    if (call.tool_name != "invoice_report" or call.args_as_dict(raise_if_invalid=True)
            or reply.tool_name != call.tool_name or reply.tool_call_id != call.tool_call_id
            or not isinstance(reply.content, dict) or reply.content.keys() != {"state"}):
        raise RuntimeError("Expected one argument-free call and a state-only reply")
    return reply.content


def interrupt(path, revision, point, mode):
    approval = reviewed(Path(path), revision)
    grants = {approval}

    def take_grant(item):
        grants.remove(item)  # Only this initial process gets a synthetic grant.
        if point == "before":
            os._exit(73)
        return True

    invoke = bind(Jobs(Path(path)), approval, can_read, take_grant=take_grant)

    @wraps(invoke)
    def interrupted():
        if invoke() == {"state": "pending"}:
            os._exit(73)  # Exit before returning the receipt to the caller.
        raise RuntimeError("Expected a newly saved request")

    dispatch(interrupted, mode == "sdk")


def check(use_sdk):
    with TemporaryDirectory() as tmp:
        for point in ("before", "after"):
            database = Path(tmp).resolve() / (point + ".sqlite")
            approval = reviewed(database, REVISION)
            Jobs(database).init()
            child = subprocess.run([
                sys.executable, "-EsB" if use_sdk else "-EBS", "-c",
                "import sys, check_agent_replay as demo; demo.interrupt(*sys.argv[1:])",
                str(database), approval.revision, point, "sdk" if use_sdk else "direct",
            ], cwd=Path(__file__).resolve().parent, timeout=25)
            if child.returncode != 73:
                raise RuntimeError("Expected interruption")
            jobs = Jobs(database)

            def resume(item=approval, access=can_read, queue=jobs):
                return dispatch(bind(queue, item, access), use_sdk)

            with patch.object(jobs, "submit", side_effect=AssertionError("Resubmitted")):
                first = resume()
                if first != resume() or first["state"] != (
                    "unknown" if point == "before" else "pending"
                ):
                    raise RuntimeError("Unexpected replay")
            print(point, first["state"])
            if point == "before":
                if jobs.read(7, "march") is not None:
                    raise RuntimeError("Replay submitted a job")
            else:
                if not jobs.work_approved(7, "march", approval.revision, approval.batch()):
                    raise RuntimeError("No matching job")
                if resume() != {"state": "succeeded"}:
                    raise RuntimeError("No saved result")
                changed = replace(approval, invoices=(50, 75))
                if resume(changed) != {"state": "conflict"}:
                    raise RuntimeError("Accepted a different batch")
                if resume(access=lambda _: False) != {"state": "unavailable"}:
                    raise RuntimeError("Ignored revoked access")
                stale = replace(approval, revision="older")
                if resume(stale) != {"state": "conflict"}:
                    raise RuntimeError("Used a different calculation")
                other = Jobs(database.with_name("before.sqlite"))
                if resume(queue=other) != {"state": "unavailable"}:
                    raise RuntimeError("Used a different queue")
                answer = jobs.read(7, "march")["result"]
                if answer != {"minimumInvoices": 2}:
                    raise RuntimeError("Unexpected result")
                if jobs.work_approved(7, "march", approval.revision, approval.batch()):
                    raise RuntimeError("Completed work was repeated")
                print("succeeded", answer)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pydantic", action="store_true", help="run the offline TestModel")
    check(parser.parse_args().pydantic)
