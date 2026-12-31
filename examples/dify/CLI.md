# How many workers would have finished on time?

Two reports take 90 seconds each. The second arrives ten seconds after the
first and finishes 175 seconds after it arrives. Is the work itself too slow?

With Python 3.11+ and Bash or Zsh, [download a single file](#run-from-a-single-file)
or use the command below from a reviewed checkout.
This runs the same calculation as [the Dify workflow](README.md) using the
standard library. It needs no network, database or account.

```sh
python3 -EBS examples/dify/plan.py --timing-log 100000 2 <<'LOG'
{"arrivedAtMs":0,"startedAtMs":0,"finishedAtMs":90000}
{"arrivedAtMs":10000,"startedAtMs":95000,"finishedAtMs":185000}
LOG
```

Look for `"decision":"fits"` and `"firstOnTimeSlots":2`. Each report gets
100 seconds from its own arrival. Two workers could start both immediately.

| Numbers in the output | Longest wait | Longest time from request to finish |
| --- | ---: | ---: |
| `observed` in the original log | 85 s | 175 s |
| `plan.comparisons` with one worker | 80 s | 170 s |
| `plan.comparisons` with two workers | 0 s | 90 s |

The first worker finished at 90 seconds. The next job started at 95.
The replay assumes a free worker starts the next job immediately. Find out
why those five seconds went by before using this estimate to choose a pool.

## Try a different limit

Repeat the same command and change just the two numbers after `--timing-log`.
For a private file, use `< timings.ndjson` instead of the block starting
with `<<'LOG'`.

| Deadline in ms | Most workers to try | Decision | Exit | Next step |
| ---: | ---: | --- | ---: | --- |
| 100000 | 2 | `fits` | 0 | Test two workers under load. |
| 100000 | 1 | `add_workers` | 1 | Try a larger pool or stagger arrivals. |
| 80000 | 2 | `shorten_job` | 1 | Each job takes more than 80 seconds even without a wait. |

An invalid input or command exits with 2 and prints no plan. A valid plan
can have `null` for `firstOnTimeSlots` when every count missed a deadline.
Check the exit status before using the result in a script.

## Use your own timings

- Supply one JSON object per finished job, with just the three fields shown
  above in whole milliseconds on a shared clock. Timestamps must be between
  0 and 9,007,199,254,740,991. A job must start at or after arrival and take
  at least 1 ms. Tied arrivals keep file order. Use 1–128 jobs and up to
  64 KiB of UTF-8 text. Keep the file private.
- Use a deadline from 1 to 86,400,000 ms and a worker limit from 1 to 64.
  Each run and the span of arrivals can be at most one day.
- The plan assumes an empty queue, fixed durations and equally fast workers.
  Include a complete batch. Omitting unfinished jobs can hide a backlog.
  Test startup, retries and contention separately.

To time a function in Python, [measure a batch of calculations](../../python/measure_exports.md).
Pipe its JSON to `plan.py` with no flags. To try six reports without a log,
use `--example`. Look for three workers meeting the 60-second deadline.

## Run from a single file

Save [report-workers.pyz](https://github.com/primitivesystemsdev/examples/releases/download/report-workers-eb80d0b9/report-workers.pyz)
and [SHA256SUMS](https://github.com/primitivesystemsdev/examples/releases/download/report-workers-eb80d0b9/SHA256SUMS)
in a new private folder. Check both filenames before running the commands.
On macOS use the first command below. On Linux use `sha256sum -c SHA256SUMS`
for the check. Stop if it fails.

```sh
shasum -a 256 -c SHA256SUMS &&
  python3 -ISB report-workers.pyz --example
```

Expect `"firstOnTimeSlots":3`. To replay the 85-second wait above, run this
in the same folder.

```sh
python3 -ISB report-workers.pyz --timing-log 100000 2 <<'LOG'
{"arrivedAtMs":0,"startedAtMs":0,"finishedAtMs":90000}
{"arrivedAtMs":10000,"startedAtMs":95000,"finishedAtMs":185000}
LOG
```

For a local file replace the block starting at `<<'LOG'` with
`< timings.ndjson`. Keep the file on the machine where you collected it.
[Time a Python queue](../../python/measure_exports.md#measure-how-long-exports-wait-in-your-app)
if you don't have timings yet.

### Build it yourself

From a fresh checkout, inspect [the build](build_planner.py), [the command](plan.py)
and [the calculation](worker_planner/planner.py). Run at the repository root.

```sh
python3 -ISB examples/dify/build_planner.py &&
  python3 -ISB report-workers.pyz --example
```

The build writes a ZIP application and prints its SHA-256. It refuses to
overwrite an existing file. You can inspect it with `unzip -l report-workers.pyz`.
