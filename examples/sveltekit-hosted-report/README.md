# Check a background report in SvelteKit without a shared disk

Your report takes 45 seconds. Your web host stops requests after ten.
Give the user a link they can reopen, even if the app restarts before
they see the reply. The [page](+page.svelte) looks up the saved request
in PostgreSQL and checks the run with Primitive. It can’t start a job.

This example checks the [latency report](../own-function/src/report.ts).
Its 20 sample timings are small enough to process inline. Use a worker
for the slow version that can run on a small JSON snapshot.

**Need live orders?** [Queue the report in PostgreSQL](../sveltekit-postgres/README.md).
Your app and a Node worker you run can share the database without sharing
a disk. For native tools, use a [local worker](../own-function/sv/README.md).

**Already submitted or unsure?** [Check the original request](#read-the-reply).
Skip setup and approval. If you used the terminal to submit, [check those
records](../bring-a-job/TERMINAL.md#read-the-original-records).

## Try a lost reply

**Without a checkout**, download [sveltekit-hosted-report.zip](https://github.com/primitivesystemsdev/examples/releases/download/sveltekit-report-68c5daa4/sveltekit-hosted-report.zip)
and verify its [SHA-256](https://github.com/primitivesystemsdev/examples/releases/tag/sveltekit-report-68c5daa4).
Extract it into a new folder. Start with `START.md` for the two commands.
The ZIP includes the SvelteKit page and reader. You can try the lost
reply before setting up SvelteKit or PostgreSQL.

With a fresh examples checkout and Node 24.24+ on 24.x or 26.15.1+ on
26.x, read [the rehearsal](rehearse.mjs). From the repository root, install
the SDK with npm 11 if you have permission, then run the demo offline.

```sh
npm install --ignore-scripts --no-save --no-package-lock --no-audit --no-fund --prefix examples/bring-a-job @primitivesystemsdev/sdk@0.2.4 &&
node --no-global-search-paths examples/sveltekit-hosted-report/rehearse.mjs
```

The demo calculates the answer locally and drops the reply to one simulated
approval **after** the server has saved the run ID. It reopens a temporary
SQLite database read-only. A second account sees no report. The original
account sees `pending`, then 20 requests, p95 260 ms and two over budget.
It uses the real SDK with synthetic replies. No keys, upload or credit needed.

## Add the check page

Use a Node server running SvelteKit 3 with a session, a PostgreSQL pool and
one Primitive development project. Keep the helper files in the same
relative paths in your app. Copy only these files into unused locations.

- [read.server.mjs](read.server.mjs) and [read.server.d.mts](read.server.d.mts)
  in `examples/sveltekit-hosted-report/`
- [report.mjs](../next-hosted-report/report.mjs) in `examples/next-hosted-report/`,
  [hosted.mjs](../bring-a-job/hosted.mjs) in `examples/bring-a-job/` and
  [check-job-input.mjs](../check-job-input.mjs) in `examples/`
- [+page.server.js](+page.server.js) and [+page.svelte](+page.svelte) in
  `src/routes/reports/[id]/`. Merge [checkLatency](app.d.ts) into
  `App.Locals` in `src/app.d.ts`.

Leave the rehearsal’s dependencies behind. In a new app, run this at the app root.

```sh
npm install --ignore-scripts --save-prod --save-exact @primitivesystemsdev/sdk@0.2.4
```

[Check SDK resolution](../next-hosted-report/README.md#check-the-app-sdk-before-signing-up)
if you already have a copy.

In `src/hooks.server.ts`, point the last import at your server module.
If you have a hook, add the assignment after authentication and before
`resolve(event)`. Create the reader for each request.

```ts
import type { Handle } from '@sveltejs/kit/hooks';
import { env } from 'node:process';
import { latencyReader } from '../examples/sveltekit-hosted-report/read.server.mjs';
import { pool, authorizedOwner } from './lib/server/reports';

export const handle: Handle = async ({ event, resolve }) => {
  event.locals.checkLatency = latencyReader({
    query: (sql, values) => pool.query(sql, values),
    authorize: async (id) => {
      const owner = await authorizedOwner(event, id);
      const apiKey = env.PRIMITIVE_READ_KEY;
      return owner && apiKey ? { owner, apiKey } : null;
    }
  });
  return resolve(event);
};
```

Implement `authorizedOwner(event, id)` in your app. Recheck the live session,
membership and report permission on every call. Return the saved `owner_id`
or `null` if denied. Neither the URL nor the hidden field proves access.
The reader calls this before the database read and again before returning a result.

Use a server-only key with just `read`. The page’s pool needs only
`SELECT (owner_id, request_id, receipt, answer)` on `report_trials` on the
primary. Keep the response private and uncached at your proxy too.

## Run the report once outside the page

For a first development trial, [save a local result](../own-function/sv/README.md#start-a-new-app-with-a-report-page).
Keep the worker, original input file and request ID. Use the [shared staging
steps](../next-hosted-report/README.md#prepare-your-report-once) to compare the
exact saved answer. Stop unless `matchesSavedResult` is true. With permission
to upload and activate the code, [deploy and save the review](../next-hosted-report/README.md#deploy-and-save-the-review).
Stop after `node prepare.mjs prepare`. The shared helper has no Next.js dependency.

Where the shared steps call for an app role with UPDATE, use the **operator**
connection. Keep the page role read-only.
Only for a new request that nobody has tried to submit, check the owner, ID,
input, answer, project, version, timeout and maximum charge against the
private review. This step **can spend credit**. Require explicit approval for
that exact digest first.

Before the first approval, use [approval.sql](../tanstack-hosted-report/approval.sql) with the shared
schema in your private staging database. An administrator grants the digest
once. The trigger consumes it when the operator claims the request. The
approval task needs SELECT on the row and UPDATE on `receipt` only. Commit each statement
before it returns. Never wrap the call in a transaction.

```js
import { reportActions } from "./examples/next-hosted-report/report.mjs";

const actions = reportActions(pool.query.bind(pool), async (key, action) => {
  if (action !== "approve" || key !== id) return null;
  return authorizedRunner(key, reviewSha256);
});
const { status } = await actions.approve(id, reviewSha256);
```

Bind `id` and `reviewSha256` to the private review. Implement
`authorizedRunner` to check the current operator and unspent grant each time.
Return the stable `{ owner, apiKey }` with the project’s read-and-run key only
if both checks pass. Otherwise return `null`. Keep this code and key outside
the web app. After **any** attempt, even an error, switch to checking.

## Read the reply

Open `/reports/<request_id>` as the original user. For the local walkthrough’s
ID that would be `/reports/latency-1`. Select **Check result**. A GET only
renders the form. A check reads the original receipt, compares the verified
run output with the saved answer and returns only the three numbers on a match.

- If the report is pending, check the same link later.
- If it’s missing, confirm the account and original ID with your operator.
- If it’s prepared, uncertain or unverified, keep the row and original files.
  A claim can be in progress or the service may have accepted a run without
  returning its ID. [Reconcile the original request](../next-hosted-report/README.md#check-after-a-lost-approval-reply)
  before taking any further action. Never clear a claim or grant it again.
- On failure or a different result, inspect the original run, input and
  deployment. The page keeps the answer private.
