# Replay a queue in your browser

A report takes 15 seconds to run. The customer waits 62 seconds for the result.
[Try three slots in the live example](https://primitivesystemsdev.github.io/examples/) to see where the other 47 seconds went.

## Build a copy you can take offline

From the root of this checkout with Node 24.24+ on 24.x or 26.15.1+ on 26.x,
run these commands in Bash or Zsh.

```sh
preview=$(mktemp -d "$HOME/queue-guide.XXXXXXXX") &&
node worker-pilot/guide/build.mjs > "$preview/index.html" &&
printf '%s\n' "$preview/index.html"
```

Open the printed file in your browser with JavaScript enabled. It includes
the [FIFO calculation](../replay.mjs), the [six demo jobs](../scenarios.mjs),
the controls and the styles. The charts run on your machine. The source
and guide links open GitHub if you follow them.

## Compare a timing log with the replay

Expand **Use your own timings**, paste the three example lines and select
**Replay timings**. At two slots
the maximum wait is 200 ms, just as it was in the log. Change to one slot
and replay. The predicted wait grows to 1,000 ms. The observed wait stays
at 200 ms.

For a real example, [time six local exports](../measure-exports.md#replay-a-measured-timing-log).
Paste only the three numeric timestamps for each completed attempt. Use the
same clock throughout. The log can be in completion order. Arrivals tied to
the same millisecond keep their line order. The chart, plan and schedule
leave out the original timestamps. They can still reveal patterns of demand.

## Save all rows

Select **Save the full schedule as CSV** under the chart, then check
the button shows the right number of jobs. The resulting
`worker-schedule.csv` includes each arrival, start, finish and deadline
in milliseconds. A `queue_delay` means the job would have fit without
the wait. A `run_too_long` means even an empty queue couldn't help.

The file keeps every row, including those the chart omits. Keep it
private. Editing your timings hides the results until you replay them.
Resetting the example lets you download the six sample jobs again.
[Try the same calculation in your terminal](../README.md#when-does-each-export-start).

## Find the delay

At two slots and a 60 second deadline, job 6 starts 47 seconds after its
request. The striped part of each bar shows time spent waiting. The solid
part shows time spent running. The dashed line marks the deadline for each
request. The jobs arrive at different times, so the bars have different
starting clocks.

Choose **Try 3 slots**. Job 6 now waits 20 seconds and runs for 15.
Every report finishes within 45 seconds of its request. Change the
deadline to 40 seconds. Job 1 takes 45 seconds to run, so even six slots
cannot get all the results back on time.

## Replay your own arrivals

Open **Use your own timings** and enter one arrival and run duration per
line in milliseconds. Follow [the CLI input format](../../docs/how-many-background-workers.md#use-your-own-timings).
Omit any identifying information. Use **Replay timings** to apply a change.
The table shows up to ten rows, including a slowest result. The calculation
uses every row.

You can compare up to 64 slots. Each slot runs one job at a time. The
replay assumes that run times stay the same when you add slots. In a real
app, test that assumption before changing your worker count.

## Plan the work with a coding agent

After a valid replay of your own timings, open **Plan your first worker with
a coding agent**. The plan includes job and late counts, slots, the deadline
and whether a slot count meets it. It leaves out your timings and job numbers.
Counts and settings can still be sensitive. Select the text, review it in a
local editor and redact it before sharing. The page never copies or sends it.

Test the built page from the repository root.

```sh
node --test worker-pilot/guide/viewer.test.mjs
```
