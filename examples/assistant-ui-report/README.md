# Reopen an assistant-ui report after the app stops

Will 350 units cover next month's orders? Simulate a double click, lose the
reply and close the app. A separate Node process can finish the
forecast. Open a fresh thread and see one answer.

This follows assistant-ui’s [external store example](https://github.com/assistant-ui/assistant-ui/tree/f4f2c971b9ea5eba4a562c48050b9e23fe20dfbe/examples/with-external-store).
The app rebuilds the messages from a saved request. The exercise uses
React server rendering and in-process Fetch requests. It needs no browser,
model, API key or running server.

## Run the check

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x, npm 11 and one private,
persistent local disk. From `examples/assistant-ui-report`, review the files
and install the pinned dependencies. Only installation needs the network.

```sh
npm ci --ignore-scripts --no-audit --no-fund &&
npm test
```

[The test](report.test.mjs) creates a temporary worker and launches a new
process for every step. It checks that two appends send one POST, a missing
queue stays missing and repeated reads leave the SQLite file unchanged.
It removes its temporary folder when finished.

## Try the restart yourself

Already attempted a save? Return to the same folder and [check the request](#check-the-request).

For a new report, save the printed path. Generate the local worker once.
Skip the separate `demo-1` walkthrough printed by setup.

```sh
pwd -P &&
node node_modules/@primitivesystemsdev/first-worker/examples/first-worker.mjs --init --forecast
```

Stay in `examples/assistant-ui-report` for every command. Review the generated
`forecast-worker/forecast.ts`, `forecast-worker/sample.json` and
`forecast-worker/first-job/job.json`. [The app](demo.mjs) reserves
`restock-1` for the original sample. Submit once and close the terminal.

```sh
node demo.mjs send
```

Expect `{"posts":1,"reply":"discarded"}`. The caller deliberately ignores
the response. Only a read can tell you whether the request was saved.

### Check the request

In a new terminal, return to the original example folder. Keep the whole
`forecast-worker` directory and the exact input bytes.

```sh
node demo.mjs check
```

If the status is `pending` and no worker is active, run the calculation
once. For `succeeded`, the answer is already in the HTML. On any error
stop and check the original folder, files and queue. Keep the attempt
marker even if the first reply was lost.

```sh
node forecast-worker/first-job/worker.mjs work-checked restock-1 --input-file forecast-worker/sample.json &&
node demo.mjs check
```

Demand exceeded stock in **623 of 10,000 simulated months**. Run
`node demo.mjs check` again. You should see the same question and answer.

## Compare the forecast before choosing a host

Keep this short calculation local if you can. If a longer forecast must
outlive the host, compare the same calculation in isolation. The app still
needs durable storage for the thread and receipt. Already tried a hosted submission?
[Check the original records](../bring-a-job/TERMINAL.md#read-the-original-records) and stop.

After `node demo.mjs check` shows success, keep **`restock-1`**.
The generated guide’s `demo-1` is a different request. With permission,
stage once from this example folder. This copies code without running
or uploading it. Skip staging if `forecast-worker/review/` exists.

```sh
node demo.mjs stage
```

Read `calculation.ts`, `measure.ts` and `measure.json` in
`forecast-worker/review/jobs/`. Only if you trust the code and approve
running it with your permissions, compare it on this machine.

```sh
node demo.mjs compare
```

Expect `matchesSavedResult: true`, `localId: "restock-1"` and the full answer.
The thread shows 623 stockouts in 10,000 months. The saved result also
includes 9,774 units of total shortfall. Stop on any mismatch or error.

Rehearse a lost reply offline from this checkout in Bash or Zsh.

```sh
(
  set -o pipefail
  unset JOBS_API_KEY
  cd forecast-worker &&
  node first-job/worker.mjs result-checked restock-1 < sample.json |
    node ../../bring-a-job/check-answer.mjs review sample.json --rehearse
)
```

Expect `simulationOnly: true`. A saved receipt reopens as `unverified`.
A lost reply reopens as `unknown`. No account or credit was used.

For the [offline build and estimate](../bring-a-job/README.md#check-your-own-stage),
use Node 24.24+ on 24.x, verified CLI 0.2.0 and permission to install the
builder. Set these paths first. Stop if either preview already exists.

```sh
bring=$(cd ../bring-a-job && pwd -P) &&
cd forecast-worker &&
scratch=$(pwd -P) &&
stage="$scratch/review"
```

Our preview estimated a $0.009 hold for one attempt. Check the current
estimate. The free CSV trial runs a preset. Running this code requires a
verified account, credit and separate approvals for upload and execution. After
the previews match, use [the terminal guide](../bring-a-job/TERMINAL.md#get-the-terminal-helper)
from `forecast-worker/`. Set `local_id=restock-1` in **Save the answer**
and keep that ID and `sample.json` for recovery.

## Use the React component

[ReportThread](report-runtime.mjs) uses `useExternalStoreRuntime` from
`@assistant-ui/core/react`. Pass `onCheck` to show **Check saved request**
when a report is `pending` or `unknown`. Omit it to hide the check button.

This client component saves once and reads only when someone clicks.

```jsx
"use client";

import { useState } from "react";
import { ReportThread } from "./report-runtime.mjs";

async function readReport(response, revision) {
  if (!response.ok) throw new Error("Report not confirmed");
  const body = await response.json();
  if (!body || body.revision !== revision) throw new Error("Wrong revision");
  if (response.status === 202 && body.status === "pending") return { status: "pending" };
  const { stockouts, trials } = body.result ?? {};
  if (response.status !== 200 || body.status !== "succeeded" || trials !== 10000 ||
      !Number.isInteger(stockouts) || stockouts < 0 || stockouts > trials) {
    throw new Error("Unexpected report");
  }
  return { status: "succeeded", result: { stockouts, trials } };
}

function ApprovedReport({ revision, attempted, csrfToken }) {
  const [report, setReport] = useState(attempted === false ? null : { status: "unknown" });
  const url = `/api/report?revision=${encodeURIComponent(revision)}`;

  async function update(options) {
    try {
      const response = await fetch(url, {
        ...options,
        credentials: "same-origin",
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(10_000),
      });
      setReport(await readReport(response, revision));
    } catch {
      setReport({ status: "unknown" });
    }
  }

  function save() {
    setReport({ status: "sending" });
    return update({ method: "POST", headers: { "X-CSRF-Token": csrfToken } });
  }

  return <ReportThread report={report === null && attempted !== false ? { status: "unknown" } : report} save={save}
    onCheck={() => update({ method: "GET" })} />;
}

export function ReportPage({ approval }) {
  const { scope, revision, attempted, csrfToken } = approval;
  if (!scope || !revision) return <p>Check the original request.</p>;
  return <ApprovedReport key={JSON.stringify([scope, revision])}
    revision={revision} attempted={attempted} csrfToken={csrfToken} />;
}
```

Use a fresh, opaque `scope` for each signed-in account and workspace.
The revision identifies one immutable approval. Keep the key on `ApprovedReport`,
which owns the state. Changing the account or revision remounts it, so a late
reply for the previous report cannot change the new one.
A timeout, login redirect, wrong revision or malformed reply shows `unknown`.
The button is disabled until `onCheck` settles, so always set a timeout.
Each read replaces the answer under the same message ID. The component never polls.

Enforce access in the app's GET route. Here `getSessionUser` and
`findOwnedReport` are your own functions. `handle` is the generated handler,
with a lookup that rechecks the same session, workspace, revision, owner and input on each read.

```js
export async function GET(request) {
  const reply = (body, status = 200) => Response.json(body, {
    status, headers: { "Cache-Control": "no-store" },
  });
  const user = await getSessionUser(request);
  if (!user) return reply({ error: "Sign in" }, 401);
  const revisions = new URL(request.url).searchParams.getAll("revision");
  if (revisions.length !== 1 || !revisions[0]) return reply({ error: "Missing revision" }, 400);
  const [revision] = revisions;
  const saved = await findOwnedReport(user.id, revision);
  if (saved?.revision !== revision) return reply({ error: "Not found" }, 404);
  const job = await handle(request);
  if (!job.ok) return reply({ error: "Not confirmed" }, 502);
  return reply({ ...await job.json(), revision }, job.status);
}
```

This route must never create a job or change an approval. Return the same
JSON shape from POST, including `revision`.

### Read first after a refresh

A refresh loses the component's memory of a click. Record the attempt on the
server before submitting the job, and refuse a second POST for that revision.
On page load, set `attempted` from that record. If the record cannot be read,
use `true`.

An attempted report opens as `unknown` with **Check saved request** and no
save button. One click sends a GET. If the read fails or finds nothing, the
report stays `unknown`. That does not permit another save. Pass
`attempted: false` only when the server confirms that no save was tried.

The demo trusts one local user. Keep the generated handler on the server.
Before serving other users, replace the fixed lookup with session and
ownership checks on every read and write. Require approval and CSRF
protection for writes. Store the owner, revision, attempt and exact input
in the app before submitting. Derive the job key there. A client-side
double-click guard only protects one mounted component.

This small simulation keeps the check fast. Use a worker for a repeatable
calculation that needs to outlive the app. Keep external side effects out
of it. A disposable filesystem can lose the queue.
