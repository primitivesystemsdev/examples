# Save a report in SolidStart and finish it in a worker

A customer requests a report and closes the tab. Your SolidStart route saves the request and returns HTTP 202. A separate Node process runs the report. The customer can sign in again and read the result, even after the app restarts.

**Already tried to save?** [Check the original report](#save-then-check) in the same app before setting up a worker or sending another POST.

**Check your disk first.** The app and worker must share one machine and one private, persistent disk. The queue is a SQLite file in `first-job/`, so keep that folder across restarts and deploys. If your host is stateless, discards local files or spreads requests across machines, don't use this route. [Compare options without a shared disk](../../first-worker-package/README.md#where-should-a-90-second-report-run).

## Add the files

Use the default `src/` layout for `@solidjs/start` 2.2.6, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x.

Use a private development copy with sign-in and synthetic data. A dev server can serve files from your project root. Bind it to loopback and keep real reports out of this trial. Copy [report.ts](../src/report.ts) to `src/report.ts`. Put [sample.json](../sample.json), [report-route.mjs](../report-route.mjs) and [approved-report.mjs](approved-report.mjs) in the app root. Keep the worker and its data out of version control. Stop if `first-job/` already exists. With approval for the package download and setup, run this once from the app root.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.88.0 --init --from './src/report.ts#buildReport'
```

Check that `first-job/job.json` selects `./src/report.ts#buildReport`. Review the code before running `node first-job/worker.mjs check-module`. It runs top-level code. Skip the generated sample request. Your route saves the approved report.

## Connect your approval

Write one lookup using your app's session, CSRF check and database. The three helper functions below stand for your own code.

```ts
// src/server/approved-reports.ts
import type { APIEvent } from "@solidjs/start/server";
import { findApproval, readSession, validCsrf } from "./your-app";

export async function lookupApproval({ request, params }: APIEvent, action: "save" | "read") {
  const user = await readSession(request);
  if (!user) return null;
  if (action === "save" && !(await validCsrf(request, user))) return null;

  const row = await findApproval({ ownerId: user.id, reportId: params.id });
  return row && { reportId: row.reportId, key: row.workerKey, input: row.input };
}
```

- Take the owner from the session. Ignore any owner in the URL, headers or body.
- Return `reportId` from the stored row. The adapter refuses the request unless it matches `params.id`. Use IDs made of letters, digits and hyphens.
- Save one random `workerKey` per owner and approved revision in your database. A UUID works. Reuse it after restarts. Give each new revision a new key.
- Keep the exact approved JSON bytes with that key. Return them as a `Uint8Array` on each lookup. Keep URLs and secrets out of the input.
- Read current data on every call, with no per-request cache. A finished report triggers a second check before the result is returned.

## Export the route

```ts
// src/routes/api/reports/[id].ts
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { APIEvent } from "@solidjs/start/server";
import { lookupApproval } from "~/server/approved-reports";

// Load at runtime so the build doesn't bundle the client away from first-job/.
const adapter = pathToFileURL(resolve("approved-report.mjs")).href;

async function handle(event: APIEvent) {
  const { createApprovedReport } = await import(/* @vite-ignore */ adapter);
  return createApprovedReport(lookupApproval)(event);
}

export const GET = handle;
export const POST = handle;
```

Start the Node server from the app root in development and production. SolidStart [dispatches GET and POST](https://github.com/solidjs/solid-start/blob/9e54d84596a162f477fb20baec17ee63dec6fad7/packages/start/src/server/handler.ts#L45-L57) to your route, which loads the adapter from the working directory. Deploying only the build output misses that file. Keep both root `.mjs` files, the original `src/report.ts` and the entire private `first-job/` alongside the build. Preserve the SQLite database and sidecars in place. Never put them under `public/`.

The adapter tests use plain events. Check the actual route in development and in a private build with a separate synthetic approval in each. Use the exact bytes of `sample.json` and a fresh worker key.

## Save, then check

If you may have sent the request, call `checkReport(reportId)` with the original report ID in the same session. It only sends GET. Use `saveReport` once for a new approval. If the reply is lost, it checks once and stops. Both requests reject redirects so a login redirect cannot replay a POST or look like a finished report. If GET also fails, keep the original ID and check again once the app is reachable.

```js
function checkReport(reportId) {
  return fetch(`/api/reports/${encodeURIComponent(reportId)}`, { cache: "no-store", redirect: "error" });
}

async function saveReport(reportId, csrfToken) {
  const url = `/api/reports/${encodeURIComponent(reportId)}`;
  try {
    const response = await fetch(url, { method: "POST", redirect: "error", headers: { "x-csrf-token": csrfToken } });
    if (response.status < 500) return response;
  } catch {
    // The save may have worked, so don't send it again.
  }
  return checkReport(reportId);
}
```

| GET reply | Meaning |
| --- | --- |
| `202` | Saved and waiting for the worker |
| `200` | Finished, with the result |
| `404` | Access refused or approval withdrawn |
| `409` | The key was saved with different input |
| `503` | Unknown. The POST may still arrive, so don't resend. Check the original disk |

## Finish the sample after an app restart

After the sample returns 202, stop the app and start it again from the same root. Call `checkReport` with the same account and report ID. Expect 202 again if no worker ran. If you get 200, the answer is ready. Stop on any other status.

The route never starts the worker. In the original app root, replace `YOUR_WORKER_KEY` in both commands with the key from the approved revision. Use `sample.json` only if its bytes match the approved input exactly.

```sh
node first-job/worker.mjs confirm 'YOUR_WORKER_KEY' < sample.json
```

Stop on errors or `conflict`, even with exit code 0. For `succeeded`, go straight to GET. Only for a matching `pending` job, with approval and no active run, run once (omit the timeout outside macOS and Linux).

```sh
node first-job/worker.mjs work-checked 'YOUR_WORKER_KEY' --timeout-ms 120000 < sample.json
```

Call `checkReport` again as the same user. Expect 200 with 20 requests, a p95 of 260 ms and 2 over budget. If the worker reply went missing, repeat `confirm` with the same key and bytes. A pending job may still be running.

## Run the test

From the repository root, run this command.

```sh
node --test examples/own-function/solidstart/approved-report.test.mjs
```

It runs a real worker in a temporary folder. Two users save reports with the same name. The test drops one reply, checks that even a trailing space changes the approved input and runs each job with its original bytes. It uses plain events, so it doesn't exercise the SolidStart build or router.
