"""Compare worker counts for two simultaneous four-second stock forecasts."""

import argparse
from datetime import timedelta
from pathlib import Path


def read_worker_count(result, max_workers):
    if not isinstance(result, dict) or result.get("status") != "success":
        raise RuntimeError("The worker estimate failed.")

    plan = result.get("structuredContent")
    if not isinstance(plan, dict) or "firstOnTimeSlots" not in plan:
        raise ValueError("Missing firstOnTimeSlots in structuredContent.")

    # A present JSON null means that no tested count met every deadline.
    count = plan["firstOnTimeSlots"]
    if count is None:
        return None
    if type(count) is not int or not 1 <= count <= max_workers:
        raise ValueError("Worker count outside the tested range.")
    return count


def compare_deadlines(cache):
    from mcp import StdioServerParameters, stdio_client
    from strands.tools.mcp import MCPClient

    server = StdioServerParameters(
        command="npx",
        args=[
            f"--cache={cache}",
            "--offline",
            "--no",
            "--ignore-scripts",
            "--workspaces=false",
            "@primitivesystemsdev/first-worker@0.100.0",
            "--mcp",
        ],
    )
    max_workers = 2
    answers = []
    with MCPClient(lambda: stdio_client(server)) as client:
        for deadline_ms in (8_000, 4_000, 3_999):
            result = client.call_tool_sync(
                tool_use_id=f"forecast-{deadline_ms}",
                name="compare_worker_counts",
                arguments={
                    "source": "timings",
                    "deadlineMs": deadline_ms,
                    "maxWorkers": max_workers,
                    "jobs": [
                        {"arrivalMs": 0, "runMs": 4_000},
                        {"arrivalMs": 0, "runMs": 4_000},
                    ],
                },
                read_timeout_seconds=timedelta(seconds=10),
            )
            answers.append((deadline_ms, read_worker_count(result, max_workers)))
    return answers


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--cache", type=Path, required=True, help="Absolute path to the prepared npm cache.")
    args = parser.parse_args()
    if not args.cache.is_absolute() or args.cache.is_symlink() or not args.cache.is_dir():
        parser.error("Use the absolute path to the private cache directory.")

    for deadline_ms, workers in compare_deadlines(args.cache):
        print(deadline_ms, "ms ->", workers)


if __name__ == "__main__":
    main()
