"""Exercise only Worker Planner through ORBIT's stdio client, without a model."""

import asyncio
import sys
from pathlib import Path

import yaml

NAME = "worker-planner"
PLACE = NAME + "__choose_worker_placement"
SIZE = NAME + "__compare_worker_counts"


async def check(server, cli, config):
    sys.path.insert(0, str(server.resolve(strict=True)))
    from services.mcp_client_service import MCPClientManager

    clients = yaml.safe_load(config.read_text(encoding="utf-8"))["mcp_clients"]
    entry, = [item for item in clients["servers"] if item["name"] == NAME]
    assert entry == {
        "name": NAME,
        "transport": "stdio",
        "command": "node",
        "args": [
            "/opt/worker-planner/node_modules/@primitivesystemsdev/first-worker/examples/first-worker.mjs",
            "--mcp",
        ],
        "enabled": False,
        "allow_opportunistic": False,
        "pool_size": 0,
    }
    # ORBIT discovers all enabled servers before filtering by adapter. Never
    # pass the rest of the configuration to either manager in this check.
    disabled = MCPClientManager({"servers": [entry]})
    try:
        assert await disabled.get_all_tools() == []
    finally:
        await disabled.aclose()

    entry["args"][0] = str(cli.resolve(strict=True))
    entry["enabled"] = True
    client = MCPClientManager({"servers": [entry]})
    try:
        tools = await client.get_all_tools(allowed_servers=[NAME])
        assert {tool["function"]["name"] for tool in tools} == {PLACE, SIZE}
        assert await client.get_all_tools(opportunistic_only=True) == []
        decision = await client.call_tool(PLACE, {
            "mayRunInRequest": False, "existingQueueMeetsDeadline": False,
            "mayRunInBrowser": False, "sharedPrivateDisk": False,
            "calculation": "other", "jobSize": "large", "data": "sensitive",
        })
        assert "durable database" in decision.lower(), decision
        jobs = [{"arrivalMs": at, "runMs": 45000} for at in (0, 0, 15000)]
        timing = {"source": "timings", "jobs": jobs, "maxWorkers": 3}
        result = await client.call_tool(SIZE, {**timing, "deadlineMs": 60000})
        assert "meets every deadline is 3" in result, result
        assert "longest total time is 75 seconds" in result, result
        tighter = await client.call_tool(SIZE, {**timing, "deadlineMs": 44000})
        assert "3 of 3 exceed the deadline even without waiting" in tighter, tighter
        print(decision, result, tighter, sep="\n\n")
    finally:
        await client.aclose()


if __name__ == "__main__":
    if not __debug__ or len(sys.argv) not in (3, 4):
        raise SystemExit("Use unoptimized Python. Run smoke.py ORBIT_SERVER_DIR FIRST_WORKER_MJS [EXAMPLE_YAML]")
    example = Path(sys.argv[3]) if len(sys.argv) == 4 else Path(__file__).with_name("worker-planner.yaml")
    asyncio.run(check(Path(sys.argv[1]), Path(sys.argv[2]), example))
