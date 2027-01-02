# Check a stock forecast in a later Strands session

Will 350 units cover at least 95% of months? Ask once, close the app, run
the simulation in a separate process, then check the answer from a fresh
session. No chat history, cloud account or model key is needed.

**Already asked or lost a reply?** [Check the original plan](#check-the-original-plan)
in the same demo directory before doing anything else.

Using the TypeScript SDK for Strands? [Save and reopen a latency report](../own-function/strands/README.md).

## Overview

This retail example uses [direct tool calls in Strands](https://strandsagents.com/docs/user-guide/sdk/tools/using-tools/)
to exercise two single-tool agents. A local model stub disables inference.
The Python app owns the plan ID `winter-1` and asks for approval outside
the tool. Primitive's local worker stores the request and result in SQLite.

```text
First session    propose_forecast → app asks buyer → request winter-1
Separate process                                   → work-checked winter-1
Later session    read_forecast    → confirm winter-1 → result-checked if ready
```

Neither agent can approve a plan or run the simulation. The reader returns
only the ID, status and two counts. The worker uses synthetic daily demand
from 0 to 20 units for each day in a 30-day month.

## Setup

Use Python 3.11+, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x on
macOS or Linux. Start in the directory containing this README. Make a
private copy on a local disk that persists between sessions. Review the
files before downloading the Python dependencies.

```sh
demo=$(mktemp -d "$HOME/strands-forecast.XXXXXXXX") &&
  cp main.py test_main.py exercise.py deadlines.py requirements.txt "$demo/" &&
  cd "$demo" &&
  pwd &&
  python3 -m venv .venv &&
  .venv/bin/python -m pip install -r requirements.txt
```

Keep the printed path and stay in the demo directory.

## Would a second worker help?

Keep a cancellable forecast inline if it fits the request. Reuse a queue
that meets the deadline. If a forecast must survive closing the app,
[try saving one](#create-the-example-worker).

For an optional capacity check, suppose two stores ask at once and each
forecast takes four seconds. These times are synthetic.

Review [deadlines.py](deadlines.py) and the pinned package. With permission
to download it, prepare an empty private npm cache and run its help command.

```sh
cache=$(mktemp -d "$PWD/planner.XXXXXXXX") &&
  npx --cache="$cache" --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.100.0 --help
```

After that succeeds, stay in this shell. Strands calls the local MCP tool
`compare_worker_counts` offline. It starts no forecasts and creates no queue.

```sh
.venv/bin/python -IB deadlines.py --cache "$cache"
```

| Output | What to try |
| --- | --- |
| `8000 ms -> 1` | One worker can finish both forecasts in sequence. |
| `4000 ms -> 2` | Try two workers in parallel. |
| `3999 ms -> None` | Shorten the calculation or relax the deadline. Even one forecast takes too long. |

`None` means the tool returned a valid `null` in `firstOnTimeSlots`.
A failed call or missing field stops the check. On a cache miss, check the
path and keep offline mode on.
[Compare other timings](../worker-planner/README.md#use-your-own-timings)
and allow for startup, contention and retries.

## Create the example worker

For a new demo, download the generator version that [exercise.py](exercise.py)
checks. This demo saves one plan and runs one worker.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.28.0 --init --forecast
```

Review `main.py`, `forecast-worker/forecast.ts`,
`forecast-worker/sample.json` and `forecast-worker/first-job/job.json`.
Skip the generator's separate exercise. Leave the files unchanged.

## Ask, then close the app

```sh
.venv/bin/python -I main.py ask
```

The proposal calls for 10,000 simulated months with seed 2026 and 350 units
in stock. Type `yes` to save it. Any other answer declines and stops before
saving. Expect `{"id": "winter-1", "status": "pending"}` after approval.
The app can now exit. Nothing picks up a request automatically.

## Check the original plan

Open a new terminal in the same private directory. Even if you lost the
reply after approving, run only the read command first.

```sh
.venv/bin/python -I main.py read
```

- For `pending`, check whether a worker is already running. If none is
  running and you want to execute the reviewed code with your permissions,
  run the commands below.
- For `succeeded`, the answer is already available. Skip the worker.
- On `conflict`, `wrong_plan`, `unconfirmed` or a command error, stop and
  check the original directory, input bytes and job definition. A lost
  reply can mean the save succeeded. Use `read` again before taking any
  other action. Never use `ask` to check a previous request.

```sh
node forecast-worker/first-job/worker.mjs work-checked winter-1 --timeout-ms 30000 < forecast-worker/sample.json
.venv/bin/python -I main.py read
```

Expect 623 stockouts in 10,000 simulated months. The 350 units covered
**93.77%** of months, below the 95% target. Run `read` again to retrieve
the same result without recalculating it.

## Run the whole example in one command

After setup, review [exercise.py](exercise.py). It copies the app and seven
unmodified worker files to a temporary directory. It uses a simulated buyer
and a real local queue. It leaves the queue in your demo directory alone.

```sh
.venv/bin/python -IB exercise.py
```

First the buyer declines. No queue is created. After approval, a new agent
reads the pending receipt. The worker then finishes the job and a fresh
agent counts 623 months out of stock. The check removes its temporary copy.

## Test and adapt

```sh
.venv/bin/python -IB -m unittest discover -v -s . -p test_main.py
```

The tests replace the worker process with synthetic replies, including
a timeout after submitting. Install the SDK for the fifth test, which
checks each agent's registered tools and calls them directly.

This is a single-user example. For a shared app, authorize each request
and read against a stored owner and plan revision. Save the ID and exact
input bytes before submitting. Give a changed plan a new revision. Keep
the queue private and on persistent storage. When finished, remove only
the private demo directory if you no longer need its saved result.
