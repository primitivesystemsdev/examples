# How many background workers do I need?

Six report requests arrive within ten seconds. The longest takes 45 seconds to run, and each is due 60 seconds after its request. One worker finishes five of them late. Two workers still miss one deadline by two seconds. Three meet them all, and a fourth does not improve the slowest result.

| Report | Arrives | Runs for |
| --- | --- | --- |
| A | 0 s | 45 s |
| B | 0 s | 30 s |
| C | 0 s | 18 s |
| D | 5 s | 12 s |
| E | 10 s | 10 s |
| F | 10 s | 15 s |

Not sure you need a queue at all? [Start with one report](https://primitivesystemsdev.github.io/examples/where/#report) and change the answers to match your app. The replay below only compares how many jobs to run at once.

[Try two or three slots in a browser](https://primitivesystemsdev.github.io/examples/) or [build an offline copy](../worker-pilot/guide/README.md). Both use the same FIFO calculation as the CLI.

To compare these workers inside a chat, [run the local MCP App](../examples/worker-planner/README.md). Try the example with a deadline of 44,000 ms. Report A runs for 45 seconds even when it starts immediately. A larger pool alone can’t fix that. Shorten or split that job, or change its deadline.

**Two reports in Hermes?** [Compare a 90-second report with a 45-second one](../examples/hermes/report_slots/README.md). With a 100-second deadline, one worker can finish both on time if the second request arrives at least 35 seconds later. The command uses the numbers you supply. [Time the pair together](#how-long-do-two-real-runs-take) to see whether the estimate holds.

**Have a Python export?** [Measure two CSVs and a total](../python/measure_exports.md) with the standard library. Change the functions to see whether a second worker helps. [Use the same timings in Dify](../examples/dify/README.md).

## Follow report F

A slot runs one export at a time. Reports start in arrival order, with ties in input order.

With two slots, A and B start at 0. C starts at 30, D at 45 and E at 48. F starts at 57 and ends at 72, which is 62 seconds after it arrived. With three slots, F starts at 30 and ends at 45, a total of 35 seconds.

| Slots | Late | Slowest total |
| --- | --- | --- |
| 1 | 5 | 120 s |
| 2 | 1 | 62 s |
| 3 | 0 | 45 s |
| 4 | 0 | 45 s |

Totals include waiting and running.

## Run the demo

**Python 3.11+.** [Download the single-file planner and check its checksum](../examples/dify/CLI.md#run-from-a-single-file). Run `python3 -ISB report-workers.pyz --example` for the six reports above. Look for `"firstOnTimeSlots":3`. You can also [record the wait inside a Python app](../python/measure_exports.md#measure-how-long-exports-wait-in-your-app).

### Node.js

The two demos answer different questions. `where` checks where one 90-second report can finish after the tab closes. `size` replays the six shorter reports above. It tries one to four slots with a 60-second deadline for each report.

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. Pick one option.

**GitHub CLI extension.** On macOS or Linux, check `gh extension list` for `primitivesystemsdev/gh-first-worker`. With [v1.9.0](https://github.com/primitivesystemsdev/gh-first-worker/blob/dc652674bf6190f712325d67b52545b72b95eea7/README.md#install) (`dc652674`) or later, run both commands.

```sh
gh first-worker where --demo
gh first-worker size 60000 4 --demo
```

Already have an older version? Keep it. You can run `size` from v1.3.0 (`9624a51b`) onward. Use npm for any command you’re missing.

**npm.** With npm 11 and Bash or Zsh, these commands download a zero-dependency CLI, which then uses no network.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.32.0 --where --demo
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.32.0 --size 60000 4 --demo
```

For `size`, three slots meet all six deadlines. For `where`, expect `"path":"local_worker"`. For report A, try [your own seven answers](../examples/first-worker-package/README.md#where-should-a-90-second-report-run). If your request allows 45 seconds plus overhead and the job may stop with the request, set `mayRunInRequest` to `true`. The path becomes `inline`.

If your queue already meets the deadline, set `existingQueueMeetsDeadline` to `true` and keep it. If it misses, replay your timings before replacing it. More slots may be enough.

## Try a real export

[Measure six 100,000-row exports](../worker-pilot/measure-exports.md) on your machine. In ten trials the replay always predicted two slots would fit a 200 ms deadline. The split across two real queues missed it in eight trials.

## Use your own timings

**Already have timing logs?** [Replay completed attempts](#start-from-completed-attempt-logs) and compare the actual wait with each worker count.

**Have a report function but no queue?** [Time two calls and model simultaneous arrivals](../examples/first-worker-package/README.md#can-two-customers-run-this-report-at-once). With synthetic data, you can estimate whether a second slot would help before you set up a worker. Start with your original timings if you already ran the trials. If the model suggests a second slot, [measure two real runs](#how-long-do-two-real-runs-take).

**Does the report produce CSV?** With v1.29.0 of the GitHub CLI extension, follow the [checked CSV example](https://github.com/primitivesystemsdev/gh-first-worker/tree/7a8e6e03a868336248d0cf25fb8c687095bad634#time-the-same-csv-twice). It checks the CSV inside each timed function, so a wrong row stops sizing.

**Can the second report arrive later?** One worker may be enough. [Save the final summary](../examples/worker-planner/TRACE.md#try-a-new-deadline-for-two-customers) from `--size DEADLINE 2 --trial-arrivals 0,0` and leave it unmodified. Raw trials and `measure-pair.mjs` output won't work here. In the same shell, run this from the root of the examples checkout. It finds the minimum gap for one worker with a 100-second deadline per report, without running your function again.

```sh
node examples/worker-planner/replay-pair.mjs --spacing 100000 < "$pair"
```

Say the first report runs for 90 seconds and the second for 45. The minimum gap is 35 seconds. The second report then waits 55 seconds, runs for 45 and finishes exactly on its deadline. If either report runs longer than 100 seconds, no gap helps.

If you schedule both reports, you can set that gap yourself. Holding back a customer's request doesn't help, because their deadline starts when they ask. If two customers ask together, one worker still finishes the second report 35 seconds late, so compare a second worker. For a steady stream of reports, replay a longer trace. Allow extra time for startup, saving, retries and contention.

**Need the report after the terminal closes?** If you already sent a request, [check the original ID and file](../examples/first-worker-package/README.md#did-my-request-save). The two timing trials discard their queues. To keep a result, you'll run the calculation once more.

Use the same app, npm cache and synthetic `sample.json` as the timing trials. Keep the app and queue on private, persistent disk. If `first-job/` is absent, run this from the app folder with permission to create it. Keep the quotes around your entry point.

```sh
npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --init --from './src/report.ts#buildReport'
```

On `ENOTCACHED`, don’t rerun the timing trials. Check that `first-job/` is still absent. Only with permission to download First Worker 0.79.0, repeat the setup command without `--offline`.

On success, skip `demo-1` and [continue from the module check](../examples/first-worker-package/README.md#check-the-module-and-save-one-report). Save `report-1` once and close the terminal. If you lose the reply from `request` or `work-checked`, use `confirm` with the same ID and file. For `succeeded`, read the saved answer with `result-checked`. For `pending`, only start work after confirming no worker is active and you have approval. Stop on any other outcome.

This saves one report. The sizing command starts no workers.

**Have a longer trace?** Save a local `timings.csv` with two numbers per line. Keep private data out of shell history.

Each row is arrival, then run time without queue wait, in whole milliseconds. Measure arrivals from one common zero and keep them in order. Leave out headers, IDs, quotes, blank lines and leading zeros. Arrivals can be 0 to 86400000, and runs and the deadline 1 to 86400000. Use LF or CRLF. The limits are 10,000 rows, 256 KiB and 64 slots.

**Local MCP server.** If you want to use Worker Planner without sharing rows in chat, [pipe up to 128 rows to its local client](../examples/worker-planner/TRACE.md). For a longer trace, use the extension or npm below.

**GitHub CLI extension.** With v1.3.0 or later installed, run this in the folder that holds the file. Skip the npm steps.

```sh
gh first-worker size 60000 4 < timings.csv
```

**npm.** Without the extension, install the CLI in a fresh directory outside your app. These commands create one under your home folder. Stop if any step fails.

```sh
size_dir=$(mktemp -d "$HOME/queue-replay.XXXXXXXX") &&
cd "$size_dir" &&
printf '%s\n' '{"private":true}' > package.json &&
npm install --ignore-scripts --no-save --no-audit --no-fund --workspaces=false @primitivesystemsdev/first-worker@0.32.0
```

Check the install with the demo data on stdin. Expect the same JSON as the demo.

```sh
printf '%s\n' \
  '0,45000' \
  '0,30000' \
  '0,18000' \
  '5000,12000' \
  '10000,10000' \
  '10000,15000' |
  ./node_modules/.bin/primitive-first-worker --size 60000 4
```

From this directory, run `./node_modules/.bin/primitive-first-worker --size 60000 4 < "/path/to/timings.csv"` with the path to your file. Either CLI reads the file locally and prints aggregate timings.

For either option, record a real busy window. Account for every attempt, including failures and unfinished jobs. An unfinished job's elapsed time is only a minimum, so follow every arrival through to completion. If some times are missing, a replay of the remaining jobs can be too optimistic.

### Start from completed-attempt logs

If your logs hold three timestamps per attempt, you can replay them with one worker and with two. This synthetic log came from two workers. Its lines are in completion order, so the first arrival is last. Each result is due 45 seconds after it arrives.

For a single summary, [use the CLI](../examples/first-worker-package/README.md#compare-logged-wait-with-a-replay) with `--size 45000 2 --timing-log`. It reads only the timing rows on stdin. To get a file you can replay at different deadlines, run these commands from the checkout root in Bash or Zsh. They write the CSV in a new private folder.

```sh
attempts=$(mktemp -d "$HOME/attempts.XXXXXXXX") &&
node worker-pilot/from-log.mjs > "$attempts/timings.csv" <<'ATTEMPTS' &&
{"arrivedAtMs":1700000005000,"startedAtMs":1700000005000,"finishedAtMs":1700000017000}
{"arrivedAtMs":1700000010000,"startedAtMs":1700000017000,"finishedAtMs":1700000025000}
{"arrivedAtMs":1700000000000,"startedAtMs":1700000000000,"finishedAtMs":1700000040000}
ATTEMPTS
node worker-pilot/schedule.mjs 45000 1 < "$attempts/timings.csv" &&
node worker-pilot/schedule.mjs 45000 2 < "$attempts/timings.csv"
```

`from-log.mjs` sorts by arrival, keeps ties in input order and counts arrivals from the earliest one. Run time is finish minus start, so queue wait stays out of it. `timings.csv` holds these pairs.

```csv
0,40000
5000,12000
10000,8000
```

The observed attempt count, `maxWaitMs` and `lastFinishMs` go to stderr. Here the longest observed wait is 7,000 ms. The two schedules then model each worker count.

| Arrives | Runs for | One worker, wait + run | Two workers, wait + run |
| --- | --- | --- | --- |
| 0 s | 40 s | 0 + 40 = 40 s | 0 + 40 = 40 s |
| 5 s | 12 s | 35 + 12 = **47 s, late** | 0 + 12 = 12 s |
| 10 s | 8 s | 42 + 8 = **50 s, late** | 7 + 8 = 15 s |

One worker misses two deadlines. Two meet all three, so start with two for this window and [time a real pair](#how-long-do-two-real-runs-take).

To see this as a chart, paste the same JSON lines under **Use your own timings** in an [offline copy](../worker-pilot/guide/README.md). Set the deadline to 45 seconds and compare one slot with two. It shows the observed worst wait and total alongside the modeled values, all calculated locally. You can also paste the CSV pairs into the [browser version](https://primitivesystemsdev.github.io/examples/).

For your own log, put one JSON object on each line with exactly those three fields. Use nonnegative whole milliseconds from one clock. Arrival can't be after start, and start must be before finish. Leave out IDs, extra fields and blank lines. The limits are 10,000 rows, 2 MiB of UTF-8, one day per run and one day between the first and last arrivals.

Save `arrivedAtMs` with the job when you enqueue it. Set `startedAtMs` just before the work and `finishedAtMs` in a `finally` block, so failures are timed too. Give each retry its own line, with its arrival set to when it was ready to run again.

A log of completed attempts leaves out jobs still waiting, still running or lost in a crash. Neither tool can detect those gaps. Compare the row count with the attempts you expected, because missing work can make one worker look sufficient.

### Capture arrivals before they queue

If a single Node process sees both the incoming requests and the start of each task, [record just the timing pairs](../worker-pilot/observe.mjs). From the checkout root, this example holds two jobs until both have arrived.

```js
import { createWindow } from "./worker-pilot/observe.mjs";
import { setTimeout as delay } from "node:timers/promises";

const batch = createWindow();
const a = batch.arrive();
await delay(5);
const b = batch.arrive();
await a.run(() => delay(30));
await b.run(() => delay(20));
process.stdout.write(batch.csv());
```

Call `arrive()` once per incoming request. Wrap only the actual work in `run()`. Job B waits for A here. Counting that wait inside B’s run time would charge it twice in a replay.

The helper keeps elapsed times in memory. It rounds arrivals down and run times up to whole milliseconds, with a minimum run time of 1 ms. A failed task still contributes its run time and passes its error back to the caller. `csv()` refuses an unfinished window. For workers running in other processes, collect equivalent timings from the queue and worker logs.

### How long do two real runs take?

Suppose the model says two slots will meet the deadline. Starting two processes, importing your code and saving two answers also take time. [Measure the pair on your machine](../worker-pilot/measure-pair.mjs) before you choose a worker count.

Review [the forecast](../examples/bring-a-job/forecast.ts) and [its synthetic input](../examples/bring-a-job/forecast-sample.json). From the root of this checkout in Bash or Zsh, run the following only if you trust the code to run twice. It runs with your permissions.

```sh
node worker-pilot/measure-pair.mjs './examples/bring-a-job/forecast.ts#forecast' --run-trusted 100 < examples/bring-a-job/forecast-sample.json
```

One local run on Node 24.24.0 printed this.

```json
{"deadlineMs":100,"elapsedMs":388,"resultsAgree":true,"bothMetDeadline":false,"modeledTwoSlotMisses":0}
```

Both calculations fit within 100 ms on their own. The pair took 388 ms from the first launch until both processes closed. They got the same JSON answer, including key order. Your times will vary. The helper starts both trials without waiting for the first to finish. It can't tell whether the calculations overlapped or whether a warm production worker would be faster.

For your own report, [review one call first](../examples/first-worker-package/README.md#try-your-function-before-choosing-a-queue). From your app package, use the full path to the helper. Use a pure function and a small synthetic sample. Both trials can read files and use the network. They discard their temporary queues. Never use a saved request, a payment or a message as the test.

```sh
node "/path/to/examples/worker-pilot/measure-pair.mjs" './src/report.ts#buildReport' --run-trusted 100000 < sample.json
```

Choose a deadline from 1 to 120000 ms. Crossing it doesn’t stop a trial. Each pickup has a separate 120-second timeout. If a trial fails, check the app for leftover private `.first-worker-try-*` folders. If the answers differ, check the inputs, imports and any state the two processes share.

Already saved the final `--size` summary for two arrivals at zero? [Try other deadlines offline](../examples/worker-planner/TRACE.md#try-a-new-deadline-for-two-customers) without running your code again. That comparison uses calculation time alone.

### How often did the pair miss?

Keep one JSON line from each successful `measure-pair.mjs` run. Use the same trusted function, input, machine and deadline each time. This sample replays two local measurements without running the report.

```sh
node worker-pilot/check-pairs.mjs <<'PAIRS'
{"deadlineMs":100,"elapsedMs":395,"resultsAgree":true,"bothMetDeadline":false,"modeledTwoSlotMisses":0}
{"deadlineMs":100,"elapsedMs":407,"resultsAgree":true,"bothMetDeadline":false,"modeledTwoSlotMisses":0}
PAIRS
```

Both pairs missed the 100 ms deadline. The slowest took 407 ms. `missedWithZeroModeledLate: 2` means both missed even though the calculation times alone predicted no misses. Check startup and shared resources before adding workers.

For your own measurements, run `node worker-pilot/check-pairs.mjs < runs.ndjson` from the examples root. Supply 2 to 1,000 unedited rows, up to 256 KiB total. The check rejects mixed deadlines. It can't tell which code or input you ran. It counts only the rows you kept, so report failed trials separately.

## Read the JSON

- `firstOnTimeSlots` is the lowest tested count that meets every deadline, or `null`. The demo gives 3.
- `lateEvenWithoutWaiting` counts runs longer than the deadline. [More slots cannot fix those](#before-you-add-workers).
- `comparisons` has one summary per slot count, including `maxTotalMs`. The p95 uses nearest rank, so below 20 rows it equals the maximum. A p95 below the target can still hide a late job in a larger sample. Check `late` as well.

## Before you add workers

On two slots, report F waits 47 seconds and runs for 15. The run fits in 60 seconds, so cutting the wait can fix it. A 75-second report would be late even if it started at once. Shorten or split that job, or change its deadline.

You can check both cases with [a small script](../examples/worker-deadlines.mjs) from the checkout root. Each group is jobs x seconds each @ seconds until due.

```sh
node examples/worker-deadlines.mjs 1x75@60
node examples/worker-deadlines.mjs 1x45@60 1x30@60
```

| Jobs | `decision` | `slotLowerBound` |
| --- | --- | --- |
| One 75-second report | `shorten-or-split-a-job` | `null` |
| Reports A and B | `one-slot-misses` | 2 |

The script assumes every job is ready now and startup takes no time. Test the lower bound under load before you plan around it.

The replay assumes an empty queue, instant startup, no automatic retries, independent slots and constant run times. Real exports share a database, CPU and memory, so extra workers can slow every run. Cold starts add time too. Treat the answer as a count to test under load, then measure again.

The [first worker tutorial](first-worker.md) covers a single SQLite worker. Do not point a second worker at that queue unless each job is claimed exclusively, or both may run the same export.

For a lower bound based on your deadline, see the [worker pilot](../worker-pilot/README.md).
