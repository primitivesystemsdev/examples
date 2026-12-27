# Send a slow Next.js report to Primitive from a Server Action

Your report takes 45 seconds. The action waits for a receipt and returns while the report runs. A second action can check the same request after a refresh. Use an existing PostgreSQL database for one receipt row. Primitive runs the job, so you don’t have to keep a worker process alive.

This is one **paid development comparison** of a deterministic TypeScript function against its saved local answer. Use a small synthetic snapshot with no network, secrets or database access inside the job. If it needs live rows, try the [PostgreSQL worker](../next-postgres/README.md).

## Rehearse a lost reply

From a clean examples checkout with Node 24.24+ on 24.x, first review the [test](report.test.mjs). With permission to download SDK 0.2.3, run

```sh
npm install --prefix examples/bring-a-job --workspaces=false --ignore-scripts --no-save --package-lock=false @primitivesystemsdev/sdk@0.2.3 &&
node --test examples/next-hosted-report/report.test.mjs
```

The test runs a real [latency report](../own-function/src/report.ts), stages it and compares the answer locally. It uses SQLite for the receipt, fake sessions and an in-process HTTP stub for the SDK. Two approvals send one submission. Ignore the action reply and a new instance can still read the result. No Next.js server, account or hosted run is involved.

## Prepare your report once

**Already tried to submit anywhere?** Check that original request. Each new preparation gets a new key and could cost you twice.

1. [Run your function locally](../first-worker-package/README.md#run-a-function-from-your-app) with `sample.json` and ID `report-1`. [Stage and compare](../first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds) as `measure` with 120 seconds and one attempt. Require a match. Use non-null inline JSON up to 64 KiB, without an artifact reference.
2. Copy [report.mjs](report.mjs), [hosted.mjs](../bring-a-job/hosted.mjs) and [check-job-input.mjs](../check-job-input.mjs) into your app with the same `examples/` paths. Copy only the files, without `node_modules`.

### Check the app SDK before signing up

Your app needs **`@primitivesystemsdev/sdk@0.2.3`** in production. The rehearsal installs its own copy. The signed CLI release includes a different package, `@primitivesystems/sdk`. The npm SDK 0.2.0 lacks `runs.snapshot`, which the helper needs to verify the result. If you need to install 0.2.3, run this from the app root with permission.

```sh
npm install --ignore-scripts --save-prod --save-exact @primitivesystemsdev/sdk@0.2.3
```

From the app root, check that the helper can read a run snapshot. This stays offline and needs no key. Stop unless you see `Ready to check receipts`. A nested install can override the app dependency.

```sh
(
  cd examples/bring-a-job &&
  node --input-type=module -e '
    import { Jobs } from "@primitivesystemsdev/sdk";
    const jobs = new Jobs({ baseUrl: "https://primitivesystems.dev" });
    if (typeof jobs.runs.snapshot !== "function") throw Error("Check the app SDK version");
    console.log("Ready to check receipts");
  '
)
```

### Deploy and save the review

New to Primitive? [Sign up](https://primitivesystems.dev/signup), verify your email and [create a project](https://primitivesystems.dev/docs). Choose **development**. Check workspace credit and code deployment access before uploading.

Follow the [development walkthrough](../bring-a-job/TERMINAL.md#start-with-the-local-match) through saving the answer, checking the exact project and, **only with upload and activation approval**, deploying. Stop before “Review one run”. Keep the original shell, files and deployment receipt. Never run the terminal submission alongside this app.

Apply [schema.sql](schema.sql) once in a private staging database. Use your existing `pg` pool on the primary. Give both roles SELECT on `report_trials`, the operator INSERT and the app UPDATE on the `receipt` column only. Commit each statement before returning. Never wrap an action in a transaction.

Save this as `prepare.mjs` at the app root. Adapt the pool import. Run it once as the trusted operator. In that shell, set `TEST_OWNER_ID` to the stable internal owner ID of one authorized test account. Keep `local_id` set to the original request ID. This stores the exact input, local answer and review in your database without calling Primitive.

```js
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pool } from "./server/db.mjs";
import { prepareReport } from "./examples/next-hosted-report/report.mjs";

const [dir, input, owner, id] = process.argv.slice(2);
const read = name => JSON.parse(readFileSync(join(dir, name + ".json")));
try {
  const review = await prepareReport(pool.query.bind(pool), {
    owner, id, workspaceId: process.env.JOBS_WORKSPACE_ID, projectId: process.env.JOBS_PROJECT_ID,
    originalBytes: readFileSync(input), savedResult: read("result"),
    comparison: read("comparison"), preview: read("preview"), deployed: read("deployed"),
  });
  console.log(review);
} finally {
  await pool.end();
}
```

```sh
node prepare.mjs "${records:?}" "${app:?}/sample.json" "${TEST_OWNER_ID:?}" "${local_id:?}"
```

Keep the review private. Verify the owner and request ID you passed in, both hashes, project, version, bundle and reservation. At the saved rate the maximum credit estimate is 18,000 micro-USD (1.8 US cents). The active version and price can change after checks. Stop if you need a hard guarantee.

## Wire the two actions

Use the Node.js runtime. In `app/actions.js`, adapt the imports and implement `authorizeReport(id, action)` on your server. Check the current session, membership and permission for this request every time. Restrict approval to the test operator. Return `null` on denial or `{ owner, apiKey }` from server records. Under **Key permissions** in the same development project, choose **Read and run** for the `approve` key and **Read only** for the `check` key. Keep the keys, records, database and helper out of client code and logs.

```js
"use server";

import { pool } from "../server/db.mjs";
import { authorizeReport } from "../server/access.mjs";
import { reportActions } from "../examples/next-hosted-report/report.mjs";

const actions = reportActions(pool.query.bind(pool), authorizeReport);

export async function approve(id, reviewSha256) {
  return actions.approve(id, reviewSha256);
}

export async function check(id) {
  return actions.check(id);
}
```

Show the reviewed terms to the operator. Only on an explicit **spend credit** click, call `approve(id, reviewSha256)` with that exact digest. Whether you see `accepted`, `check`, `blocked`, a timeout or no reply, call only `check(id)` afterward. Keep the page private and uncached.

- `pending` means check again later. Only `matched` returns the saved answer, after comparing the hosted result and checking evidence.
- `unknown` means the app claimed the request but lacks a confirmed receipt. Keep the row, reconcile in Runs and never resend or infer a match from timing.
- `missing`, `prepared` or `unverified` means check access and the original records. Read again if appropriate. Stop on `failed` or `different`.

If a run was accepted with an older SDK, keep the row. [Check the app SDK](#check-the-app-sdk-before-signing-up), rebuild and restart the app with 0.2.3, then call only `check(id)` with the original ID.

Never delete a claim to retry. This example tests one known input. It doesn’t establish that other inputs will finish within two minutes.
