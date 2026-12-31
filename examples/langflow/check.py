"""Exercise the installed LFX loader, receipt recovery and version drift with in-memory HTTP."""

import asyncio
import json
from pathlib import Path
from unittest.mock import patch

import httpx
from lfx.extension.loader import load_seed_extensions
from lfx.schema.data import Data


async def rejection(action):
    try:
        await action
    except ValueError as error:
        return str(error)
    raise AssertionError("Expected the component to stop.")


async def check():
    if not __debug__:
        msg = "Run this check without Python optimization so all receipt checks run."
        raise RuntimeError(msg)
    root = Path(__file__).resolve().parent
    (loaded,) = load_seed_extensions(seed_dir_env=str(root))
    assert loaded.ok, loaded.errors
    classes = {entry.class_name: entry.klass for entry in loaded.components}
    assert set(classes) == {"PrimitiveSubmitJobComponent", "PrimitiveRunStatusComponent"}

    project, version, run_id = "prj_" + "a" * 32, "ver_" + "b" * 32, "run_" + "c" * 32
    payload = {"seed": 41, "stock": 300, "trials": 100000}
    run = {"job": "inventory", "versionId": version, "id": run_id, "status": "queued"}
    active = {"name": "inventory", "activeVersionId": version}
    calls = []

    def handle(request):
        calls.append((request.method, request.url.path))
        assert not request.url.query
        assert request.method == "POST" or not request.content
        if request.url.path == "/v1/me":
            can_run = request.headers["Authorization"] == "Bearer offline-placeholder-submit"
            scopes = ["read", "run"] if can_run else ["read"]
            return httpx.Response(200, json={"projectId": project, "environment": "development", "scopes": scopes})
        if request.url.path == "/v1/jobs":
            return httpx.Response(200, json={"items": [active]})
        if request.url.path == "/v1/jobs/inventory/runs":
            assert request.headers["Idempotency-Key"] == "stock/week-10"
            assert json.loads(request.content) == {"input": payload}
            return httpx.Response(202, json=run)
        assert request.url.path == f"/v1/runs/{run_id}"
        forecast = {"trials": 100000, "stockouts": 49415, "totalShortfall": 1319085}
        body = {**run, "output": forecast} if run["status"] == "succeeded" else run
        return httpx.Response(200, json=body)

    client = httpx.AsyncClient
    with patch("httpx.AsyncClient", lambda **kw: client(transport=httpx.MockTransport(handle), **kw)):
        submit = classes["PrimitiveSubmitJobComponent"]()
        submit.set(
            api_key="offline-placeholder-submit",
            project_id=project,
            version_id=version,
            job_name="inventory",
            request_key="stock/week-10",
            job_input=json.dumps(payload),
            approved=True,
        )
        assert await submit.to_toolkit() == []
        receipt = await submit.submit_job()
        saved = json.loads(json.dumps(receipt.data))
        assert saved == {"project_id": project, "job": "inventory", "version_id": version, "run_id": run_id}

        reader = classes["PrimitiveRunStatusComponent"]()
        reader.set(api_key="offline-placeholder-read", project_id=project, saved_receipt=Data(data=saved))
        (tool,) = await reader.to_toolkit()
        assert set(tool.args) == {"include_output"}
        for status in ("running", "succeeded"):
            run["status"] = status
            result = await tool.ainvoke({"include_output": True})
            assert status in str(result) and "stockouts" not in str(result)

        # After restart, use just the JSON. Operator permission alone cannot expose the result.
        reloaded = classes["PrimitiveRunStatusComponent"]()
        reloaded.set(
            api_key="offline-placeholder-read",
            project_id=project,
            saved_receipt=saved,
            allow_output=True,
        )
        assert isinstance(reloaded.saved_receipt, dict)
        result = await reloaded.check_run()
        assert result.data == {"status": "succeeded", "pending": False, "has_inline_output": True}

        # A receipt from another project stops before HTTP.
        before = len(calls)
        foreign = classes["PrimitiveRunStatusComponent"]()
        foreign.set(api_key="offline-placeholder-read", project_id="prj_" + "e" * 32, saved_receipt=saved)
        assert await rejection(foreign.check_run()) == "Supply the original receipt from this project."
        assert len(calls) == before

        # A changed active version stops the approved component before its POST.
        active["activeVersionId"] = "ver_" + "d" * 32
        message = await rejection(submit.submit_job())
        assert "Check Runs in the original project" in message and "fresh approval" in message

    preflight = [("GET", "/v1/me"), ("GET", "/v1/jobs")]
    status_check = [("GET", "/v1/me"), ("GET", f"/v1/runs/{run_id}")]
    submission = ("POST", "/v1/jobs/inventory/runs")
    assert [call for call in calls if call[0] == "POST"] == [submission]
    assert calls == [*preflight, submission, *(status_check * 3), *preflight]
    print(
        "Loaded 2 components. 1 simulated submission and 3 status checks with output withheld. "
        "Wrong project and version drift stopped without another submission."
    )


if __name__ == "__main__":
    asyncio.run(check())
