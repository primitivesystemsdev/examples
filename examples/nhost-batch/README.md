# Run an import forecast from Nhost and Next.js

Can four workers finish an 8,000-row import in seven and a half minutes at least 95% of the time?

[estimate.ts](estimate.ts) runs 2,000 simulated imports using the same synthetic task durations for each pair of schedules. A slot takes its next row as soon as it’s free. The simulation assumes independent durations and no rate limits. It never reads user records or runs an import.

Try the calculation locally first. If it finishes comfortably inside your request budget, stop there. Use a separate worker when a larger simulation needs to finish after the request ends. The optional [Nhost Next.js starter](https://github.com/nhost/nhost/tree/7b020a39c92f8a40b10a50f41f0a1765c6fdf773/templates/nextjs) overlay adds two account pages. A Server Action submits one reviewed input to Primitive. The other page reopens the original request, even if the browser missed the reply. The calculation never needs database access.

## Try it offline

From the examples checkout root with Node 24.24+ on 24.x, run the following commands.

```sh
node --test examples/nhost-batch/batch.test.mjs
node --input-type=module -e '
  import { estimate } from "./examples/nhost-batch/estimate.ts"
  import sample from "./examples/nhost-batch/sample.json" with { type: "json" }
  console.time("forecast")
  console.log(estimate(sample))
  console.timeEnd("forecast")
'
```

**Four slots still miss the target.** With [the sample](sample.json), 1,618 of 2,000 simulated imports finish on time. That’s 80.9%. The timer measures how long your computer takes to run the simulation.

| Processing slots | Late imports | 95th percentile |
| --- | ---: | ---: |
| 2 | 2,000 | 912,502 ms |
| 4 | 382 | 456,794 ms |

Four slots miss the 450,000 ms cutoff at the 95th percentile by 6,794 ms. Try changing just the slowest row duration from 1,660 to 1,600 ms in a **copy** of the sample. The same draws give 80 late imports and a 95th percentile of 448,725 ms. That change would clear the target in the model. Measure your slow rows under load before committing to four slots.

The tests use a smaller batch, SQLite and simulated Nhost users and SDK responses. Two concurrent approvals get one submission. A fresh reader can check the saved result without a run key. If the SDK never gets a receipt, the record stays `unknown`. Nothing connects to a service or needs a key.

## Add the account pages to a private development copy

**Already tried an approval or unsure?** Go straight to [check the original request](#check-the-original-request). Never make a new request to recover an old one.

1. Follow the [starter setup](https://github.com/nhost/nhost/blob/7b020a39c92f8a40b10a50f41f0a1765c6fdf773/templates/nextjs/README.md). Use a test account and record its stable Nhost user ID. Both pages use the starter’s [getVerifiedUser](https://github.com/nhost/nhost/blob/7b020a39c92f8a40b10a50f41f0a1765c6fdf773/templates/nextjs/frontend/src/lib/nhost/server.ts) to ask Auth who is signed in. The proxy and session cookie alone cannot prove that.
2. Inside `frontend/`, copy `overlay/src/app/account/batch/` to `src/app/account/batch/`, including the [server adapter](overlay/src/app/account/batch/server.ts), [review page](overlay/src/app/account/batch/review/page.tsx) and [status page](overlay/src/app/account/batch/status/%5Bid%5D/page.tsx). Copy the files below with their `examples/` paths intact under `frontend/`. Keep the literal directory name `[id]`. Stop if any destination exists.

   - [examples/nhost-batch/batch.mjs](batch.mjs)
   - [examples/next-hosted-report/report.mjs](../next-hosted-report/report.mjs)
   - [examples/bring-a-job/hosted.mjs](../bring-a-job/hosted.mjs)
   - [examples/check-job-input.mjs](../check-job-input.mjs)

3. With permission to download dependencies, run `pnpm add --save-exact @primitivesystemsdev/sdk@0.2.4 pg@8.23.1 server-only@0.0.1` and `pnpm add -D --save-exact @types/pg@8.15.6` in `frontend/`. [Check which SDK the app resolves](../next-hosted-report/README.md#check-the-app-sdk-before-signing-up). Use Node 24.24+ on 24.x for the app and the local worker.
4. In private PostgreSQL storage, apply [schema.sql](../next-hosted-report/schema.sql) once. Keep `report_trials` out of the GraphQL API. Use a primary connection with a restricted search path. Give the app SELECT on the table and UPDATE on the `receipt` column only. Give the preparation operator SELECT and INSERT. Each write must commit before returning.

Check both routes with `pnpm exec tsc --noEmit` and `pnpm exec next build --webpack` in `frontend/`. Look for `/account/batch/review` and `/account/batch/status/[id]` in the dynamic routes. With approval disabled, the review page should return 404 even for the owner.

## Prepare the synthetic calculation once

With permission to download First Worker, open a new private folder outside the app and copy `estimate.ts` and the **original** `sample.json`. Run these commands only for a fresh request. Stop on any failure.

```sh
umask 077
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.67.0 --init --from './estimate.ts#estimate' &&
node first-job/worker.mjs request batch-1 < sample.json &&
node first-job/worker.mjs work-next --id batch-1 &&
node first-job/worker.mjs result-checked batch-1 < sample.json
```

Confirm the answer matches the table. If this takes close to 30 seconds or longer, stop here. In the same shell, create a new private stage.

```sh
scratch=$(mktemp -d "${TMPDIR:-/tmp}/batch-check.XXXXXXXX") &&
stage="$scratch/review" &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.67.0 --stage-job batch-1 batch-estimate "$stage" < sample.json &&
cat "$stage/jobs/"*
```

Inspect the calculation, wrapper and input schema. If you trust all three, run the comparison locally.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.67.0 --compare-job "$stage" < sample.json
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"batch-estimate"}`. Stop on any error or `hostedTrialIssue`. [Build and check the two offline previews](../first-worker-package/README.md#check-a-30-second-job-locally) in this shell, replacing `jobs/measure.ts` with `jobs/batch-estimate.ts` in both commands. Keep the input, result, comparison and previews private. The local timer can’t guarantee how long a hosted run would take.

With separate approval for uploading and activating the reviewed code, follow [Deploy and save the review](../next-hosted-report/README.md#deploy-and-save-the-review) through `prepare`. Keep the same worker directory for the terminal steps. Use the existing `$scratch`, `$stage` and `sample.json`. Set `local_id=batch-1` and `trial=''`. Never submit from the terminal. Run the guide’s `prepare.mjs` from `frontend/` with the absolute record and input paths, the Nhost ID as `TEST_OWNER_ID` and the operator connection. Create the following `server/db.mjs` for the operator script. If the file exists, adapt the script’s import to a separate new file.

```js
import { Pool } from 'pg'
const connectionString = process.env.BATCH_OPERATOR_DATABASE_URL
if (!connectionString) throw Error('Set the private operator connection')
export const pool = new Pool({ connectionString, max: 1 })
```

Keep the operator connection out of the web app. Preserve the printed `reviewSha256` with your private records. If the terminal lost only the review output before anyone attempted approval, [recover that review](../next-hosted-report/README.md#recover-a-review-before-approval).

## Approve one paid run

Configure the server privately. Keep keys and connection strings out of client bundles, logs and Git.

| Server setting | Value |
| --- | --- |
| `NHOST_BATCH_OWNER` | The same test user's ID |
| `NHOST_BATCH_ID` | `batch-1` |
| `NHOST_BATCH_DATABASE_URL` | App connection to the same primary |
| `JOBS_READ_KEY` | Read-only key for the reviewed development project |
| `NHOST_BATCH_SHA256` | Original `reviewSha256` |
| `NHOST_BATCH_ORIGIN` | Exact HTTPS app origin or `http://localhost:3000` without a trailing slash |
| `JOBS_RUN_KEY` | Separate Read and run key for that project |
| `NHOST_BATCH_APPROVE` | `yes` only for the initial approval |

Sign in as the test user. Save `/account/batch/status/batch-1` before opening `/account/batch/review`. Compare the identity, hashes, version, timeout and maximum hold against the private review. Stop if anything differs or a guaranteed price or version is required. Only approve if you agree to submit that input and spend the displayed credit.

The action checks access again before claiming the row. The SDK submits only after the database commits that claim. Once approval has been attempted, disable approval and remove the run key. Leave the first four settings available for recovery.

## Check the original request

Sign in with the original account and open `/account/batch/status/batch-1`. The page reads the stored receipt. It has no submit button. For a pending result, use **Check again** to refresh the status from the server. Only `matched` shows the saved forecast after the hosted result and evidence check out.

If the claim is `unknown`, a run may already exist. Reconcile it in Runs with the original records. A `prepared` row can also mean an approval is still in progress. Stop on either state or an unexpected result. Never delete the row, replace the request ID or approve again to recover.
