# How many workers can finish my reports on time?

Two reports arrive together and a third arrives 10 seconds later.
With a 100-second deadline per report, two workers are just enough.
A deadline one second shorter takes three workers.

`compare-trace.mjs` calls the local Worker Planner MCP tool over stdio.
It replays timings without running jobs, starting a queue or using a model.

## Try a new deadline for two customers

Have the final summary from [the two-customer example](../first-worker-package/README.md#can-two-customers-run-this-report-at-once)?
Keep the exact stdout of `--size 100000 2 --trial-arrivals 0,0` in a private
file outside the checkout. To save it on the first run in Bash or Zsh,
set `pair=$(mktemp)` first. Stop if that fails. In the example, change
the closing `)` to `) > "$pair"`. Stop on any error. That example runs
your trusted function twice. The replay below never runs it again.

Use the same shell. If you already saved the summary, set `pair` to its
absolute path. Keep the file private. It reveals both rounded calculation
times. Never use the raw `--try-function` output here or paste it into chat.

From the root of the examples checkout with Node 24.24+ on 24.x or
26.15.1+ on 26.x, run this offline. No install or build is needed.

```sh
node examples/worker-planner/replay-pair.mjs --ask 3< "$pair"
```

The `3<` reads the summary separately so you can type new deadlines in
milliseconds. Press Enter on a blank line to finish. For 70 and 30 ms
of work, try 100, 99 and 69. One worker fits at 100, two are needed at
99 and the first report alone misses 69.

Could one worker meet 99 if the second report arrived later? This
checkout-only option finds the smallest gap between the two arrivals.

```sh
node examples/worker-planner/replay-pair.mjs --spacing 99 < "$pair"
```

For the same rounded pair, 70 then 30 ms, the minimum gap is 1 ms. With no
gap, the second report is 1 ms late. Each deadline counts from that report's
own modeled arrival. If either report alone exceeds the deadline, no gap helps.
Use the gap when setting a schedule. For a customer request, the deadline
starts when they ask. Time spent waiting to enter the queue counts too.

To open the comparison in an MCP Apps host, print the arguments for
`compare_worker_counts`. Use a new deadline or omit `99` for the original.

```sh
node examples/worker-planner/replay-pair.mjs --mcp 99 < "$pair"
```

Share the printed arguments only if the host may see the timings. Use
the chart slider to compare one worker with two. For a local text answer
only, omit `--mcp`.

With both arrivals at zero, the second report waits for exactly the first
report's run time on one worker. Subtract that wait from the last finish
to get the other duration. The command checks both against the complete
summary, including its final newline. Other arrivals and inconsistent summaries
are rejected. The calls ran sequentially. This models simultaneous requests
and excludes startup, saving, retries and contention.

## Try the three reports

Start at the root of a trusted checkout of [the examples repository](https://github.com/primitivesystemsdev/examples).
Use Bash or Zsh, npm 11 and Node 24.24.0 or newer on 24.x, or 26.15.1 or newer on 26.x.
The install needs network access unless npm already has the locked packages.
Keep the development dependencies because they include the MCP client.

```sh
cd examples/worker-planner &&
  npm ci --include=dev --ignore-scripts --workspaces=false &&
  npm run build
```

Stay in that directory. The first argument is the deadline in milliseconds
from **each arrival** to completion. The second is the most workers to try.

```sh
printf '0,90000\n0,70000\n10000,40000\n' | node compare-trace.mjs 100000 3
```

```text
Smallest worker count that meets 100000 ms is 2.
With 2, 0 of 3 late. Longest wait 60000 ms, longest total 100000 ms.
With 1, 2 of 3 late. Longest wait 150000 ms, longest total 190000 ms.
Estimate only. Excludes startup, retries and contention.
```

The third report arrives at 10 seconds. It waits until the second worker
frees up at 70 seconds, then runs for 40. Its total is 100 seconds, right
on the deadline. Try changing just the first argument.

| Deadline in ms | Result with up to three workers | Why |
| --- | --- | --- |
| `100000` | 2 workers | The third report has no time to spare. |
| `99000` | 3 workers | With two, the third report finishes one second late. |
| `89000` | No count works | The first report alone runs for 90 seconds. Shorten it or raise the deadline. |

## Compare a busy window

Use one `arrivalMs,runMs` pair per line in arrival order. Measure arrival
from the start of the window. Count only actual work in the second column.
Including time spent waiting would count it twice. Keep every attempt and
follow unfinished jobs to completion before replaying.

If one process observes both events, [capture timings with `createWindow()`](../../docs/how-many-background-workers.md#capture-arrivals-before-they-queue).
Save the exact output of `batch.csv()` in a private file outside the checkout.
Replace the path below and run from `examples/worker-planner`.

```sh
node compare-trace.mjs 100000 3 < "/path/to/trace.csv"
```

- Use 1 to 128 rows, up to 256 KiB of UTF-8. Omit headers, spaces, quotes,
  leading zeros and blank lines. Equal arrivals are allowed.
- Use whole milliseconds. Arrivals can be 0 to 86400000. Run times and
  deadlines can be 1 to 86400000. Try 1 to 64 workers.
- Longer traces are rejected. Capture a shorter busy window instead of
  dropping rows. Redirect a finished file so input closes within 10 seconds.

The replay assumes one queue and equal-speed workers. Startup, retries and
competition for CPU or database capacity can change the result. Try another
busy window and leave room for delays.

## Privacy and checks

The client sends timings to the local server and prints aggregate results
or short diagnostics. Aggregates can reveal individual timings, especially
for one job. Pasting a trace into a chat shares the rows with that chat.

If the planner gives no valid result, make sure you built this checkout
with the commands above. The client allows five seconds for initialization
and five for the tool reply. Test the built server and client with

```sh
node --test compare-trace.test.mjs
```
