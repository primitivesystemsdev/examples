# Will the second report finish on time?

Two reports arrive ten seconds apart. Each takes 90 seconds. Can one worker
finish each within 100 seconds of its arrival? Replay [these synthetic timings](timings.ndjson)
to decide whether to try a second worker or shorten the job. The replay runs
locally, submits no reports to Primitive and uses no Primitive credits.

## Check the numbers first

From the root of a trusted checkout, use Node 24.24.0 and npm 11 in a POSIX
shell. Review the CLI before installing it in a temporary directory.

```sh
prefix=$(mktemp -d) &&
npm install --prefix "$prefix" --ignore-scripts --no-audit --no-fund @primitivesystemsdev/first-worker@0.81.2 &&
export PATH="$prefix/node_modules/.bin:$PATH" &&
primitive-first-worker --size 100000 2 --timing-log < examples/kestra/timings.ndjson
```

Look for `"firstOnTimeSlots":2`. The second report waited 85 seconds and took
175 seconds in total. The replay starts it as soon as a worker is free.
The longest modeled time is 170 seconds with one worker and 90 with two.

## Run the check in Kestra

Use a private Kestra 2.0 instance with [Node Commands](https://kestra.io/plugins/plugin-script-node/io.kestra.plugin.scripts.node.commands)
(tested with plugin 2.0.0). The [Process runner](https://kestra.io/docs/task-runners/types/process-task-runner)
executes commands directly on the worker host. Use a trusted worker where
`node` and `primitive-first-worker` are on its PATH. The export above applies
only to that shell and processes started from it. Install the CLI on the worker itself if you use another machine.

1. Create a flow in the UI. Paste [the runtime YAML](worker-deadline-replay-gate.yaml)
   into the editor. Choose an unused ID in your own namespace before saving.
   Leave `after_timing_capture` disabled.
2. Select **Execute**. For the `timings` FILE input, upload `timings.ndjson`
   from this folder. Keep the defaults for the first run.
3. Inspect `compare` and the execution state. Repeat with the same file
   and the limits below to see both failure modes.

| `deadline_ms` | `max_slots` | Expected result |
| ---: | ---: | --- |
| 100000 | 2 | SUCCESS. Read `minimum_workers` (2) and download `capacity_report`. |
| 100000 | 1 | FAILED at `queue_too_long`. Stagger arrivals or test more slots. |
| 80000 | 2 | FAILED at `run_too_long`. Shorten or split the work first. |

On failure, inspect `replay.json` on the `replay` task if it completed.
Invalid input stops there. Gate downstream work on **SUCCESS** only.
The flow never changes your pool. Its optional trigger expects a successful
upstream flow with a `timings` FILE output. Set that source before enabling it.

We checked the three outcomes above with the Kestra 2.0.18 command line and
the published CLI. Read the execution state. The test command exited with
code 0 even when a task failed. The web editor and the optional upstream
trigger were outside that check.

## Measure six local exports instead

From the same checkout and shell, run one worker on synthetic CSVs and
save the checked timings in a fresh folder. Upload the printed file with
`deadline_ms=200` and `max_slots=4`. Results depend on your machine.

```sh
dir=$(mktemp -d) &&
node worker-pilot/measure-exports.mjs --timing-log > "$dir/timings.ndjson" &&
printf '%s\n' "$dir/timings.ndjson"
```

Kestra stores uploads. For your own log, keep only the three timing fields
in the sample, one completed attempt per line, relative to one clock in
whole milliseconds. Omit IDs, payloads and credentials. Limit the file to
10,000 rows and 2 MiB. If you already have Node jobs, [record one busy window](../../worker-pilot/measure-exports.md#record-your-own-queue). [Measure under load](../../worker-pilot/measure-exports.md)
before resizing. The replay assumes equal-speed workers and unchanged run times.
