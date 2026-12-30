# Read a report while a worker stays up

A customer closes the tab after saving a request. Your app can restart,
check the same request and show the result while a separate Node process
waits for the next job. Both processes need the same private persistent
disk. If a queue already handles this, keep using it.

**Already tried a save?** Skip setup. Check the original request on the
original disk. A pending request might already be running. Never submit
another one to find out.

## Read the result in the app

Keep [saved-report.mts](saved-report.mts) beside the generated `first-job/`.
It reads a latency report shaped like [this calculation](src/report.ts).
For another calculation, change the result check and its tests together.

```ts
import { readSavedReport } from "./saved-report.mts";

const saved = await readSavedReport(loadApproved);
if (saved.state === "succeeded") {
  const { requests, p95Ms } = saved.report;
  // Render the verified count and latency for this viewer.
}
```

Write `loadApproved` in your server. Each call must check the current
session and access to this revision. Return `null` if access is denied.
Otherwise return the globally unique job `id` and the **original**
`input` as a `Uint8Array` from your store. Keep both with the approval.
Never trust a browser to supply either or rebuild the bytes from JSON.

The helper checks `readJobStatusChecked(id, input)` before passing a
succeeded receipt to `readJobResult`. It validates the answer and checks
access again before returning it. A viewer who lost access during the
read gets no report. Keep the response private and uncached.

| State | What to do |
| --- | --- |
| `pending` | Show that the job is saved. Offer a read-only refresh. |
| `succeeded` | Show the validated report. |
| `denied` | Hide the report and whether it exists. |
| `unavailable` | Withhold the answer. Check the original queue, approval and worker revision. |

## Check a task without printing the report

Copy [first-job-ready.mjs](first-job-ready.mjs) beside `first-job/`.
Use it in a trusted local terminal or task runner with access to the
queue. Only an authorized server should read a real customer’s report.
Keep the ID out of shared logs. The script takes one ID and reads the
original file from standard input. Use the ID and file from your own
request. For the first sample below they’re `latency-1` and `sample.json`.

```sh
node first-job-ready.mjs latency-1 < sample.json
```

| Exit | Output | Meaning |
| --- | --- | --- |
| 0 | `succeeded` | The matching request finished. Have the app verify the result. |
| 2 | `pending` | Saved. Leave pickup to the worker. |
| 3 | `conflict` | The input bytes or job definition differ. Stop and inspect the originals. |
| 1 | `unknown` | The check could not confirm a match. Stop here. |

Treat a missing line, unexpected code or shell error as an unknown
outcome. Handle the exit codes explicitly in scripts that use `set -e`.
The helper reads up to 256 KiB and gives the input stream ten seconds
to close. It never submits a request or runs the calculation.

## Run two new reports

Use macOS or Linux, Node 24.24+ on 24.x or 26.15.1+ on 26.x and
npm 11. These two public samples need no account. Review the files and
stop on errors. From `examples/own-function` in a checkout, copy the
example into a **new** private folder. Use Bash or Zsh.

```sh
mkdir -m 700 "$HOME/report-loop" &&
  mkdir "$HOME/report-loop/src" &&
  cp src/report.ts "$HOME/report-loop/src/" &&
  cp sample.json other-report.json first-job-ready.mjs saved-report.mts "$HOME/report-loop/" &&
  cd "$HOME/report-loop" &&
  printf '%s\n' '{"name":"report-loop","private":true,"type":"module"}' > package.json
```

Stay in `$HOME/report-loop`. If `first-job/` exists, skip initialization
and check that queue first. For a new example, install the CLI once.
npm downloads the package. Keep the lockfile. An existing project can
keep its installed CLI. This example was checked with 0.77.0 and 0.78.0.

```sh
npm install --ignore-scripts --save-exact --workspaces=false @primitivesystemsdev/first-worker@0.78.0 &&
  ./node_modules/.bin/primitive-first-worker --init --from ./src/report.ts#buildReport
```

Review `first-job/job.json`, `first-job/worker.mjs` and the code they use.
In terminal A, save once. You can close this terminal right away.

```sh
node first-job/worker.mjs request latency-1 < sample.json
```

The [task check](#check-a-task-without-printing-the-report) should now
say `pending` and exit 2. With no other worker on this queue, start this
bounded loop in terminal B from the same directory.

```sh
node first-job/worker.mjs serve --timeout-ms 120000 --max-jobs 2 --idle-timeout-ms 30000
```

After `Completed 1.`, reopen terminal A in the same directory. While the
worker is waiting, send the second request once.

```sh
node first-job/worker.mjs request latency-2 < other-report.json
```

The worker exits after two completions or 30 seconds idle. If it stopped
before the second request, [check the queue](#check-a-task-without-printing-the-report)
with `latency-2` and `other-report.json`. For a matching pending request,
make sure the first loop exited cleanly before restarting just the loop.

In terminal A, read both reports. The callback below stands in for a
signed-in server with two approved files. It’s only for these fixtures.

```sh
node --input-type=module <<'JS'
// A signed-in server would load the owner, ID and approved bytes from its store.
// Use the two public fixtures only for this local check.
import { readFile } from "node:fs/promises";
import { readSavedReport } from "./saved-report.mts";

const reports = [
  ["latency-1", "sample.json"],
  ["latency-2", "other-report.json"],
];

for (const [id, file] of reports) {
  const saved = await readSavedReport(async () => ({ id, input: await readFile(file) }));
  if (saved.state === "succeeded") {
    const { region, requests, p95Ms, overBudget } = saved.report;
    console.log(region, requests, p95Ms, overBudget);
  } else {
    console.log(saved.state);
  }
}
JS
```

Expect `São Paulo 20 260 2` and `West 3 230 1`. If a report is pending,
repeat only the read after the worker finishes.

## Keep the worker running

For ordinary use, run one foreground process on the queue host.

```sh
node first-job/worker.mjs serve --timeout-ms 120000
```

Keep this command out of the request handler. Don’t run a second loop or
manual pickup against the same queue. A stop signal lets the current
calculation finish within its deadline. On failure, [check pending
requests before restarting](../first-job.md#keep-a-worker-running).
An interrupted calculation can run again. Use a function with no external
side effects. Keep queues and their SQLite side files out of Git.
