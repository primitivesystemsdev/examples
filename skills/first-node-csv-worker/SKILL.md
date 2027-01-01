---
name: first-node-csv-worker
description: Add a Node.js background worker for a slow report. Build a CSV export worker or recover a CSV after a lost reply. Includes TypeScript imports, HTTP 202 and VS Code.
---

# Run a Node.js job after a restart

1. **Restored?** Stop app and workers. `-journal`, `-wal` or `-shm` without `requests.sqlite` or `first-export.sqlite`? Run nothing. Keep files together. Find the original or a consistent backup. [Check exports](#check-the-monthly-csv) before pickup.
2. **Saved or unsure?** Never resubmit. PostgreSQL monthly CLI demo only → `node demo.mjs confirm` in the original `postgres-worker/server/` (same DB). Reports app → `POST /reports/requests/confirm` (same user, body and any `/api` prefix). [Other jobs](#recover-a-saved-job).
3. **New?** Reuse a queue if it fits. Fix slow queries. Stay inline if safe and fast.

Private disk, synthetic input. CSV saves need local hard links (macOS/Linux). Ask before downloads, writes, upgrades or runs. Stop on errors, missing data or mismatches. Never overwrite. Bash/Zsh, npm 11, patched Node 24.24+ (24.x) or 26.15.1+ (26.x). Node 24 for 0.6.x. CLI upgrades keep workers.

## Try an app function before choosing a queue

Trusted pure export only. No aliases or framework APIs. Adapt path and export. Quote Next.js `(reports)` and `[id]`.

`app/(reports)/[id]/sum.mts`
```ts
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
```
`app/(reports)/[id]/report.mts`
```ts
import { sum } from './sum.mts'
export const buildReport = (cents: number[]) => ({ total: sum(cents) })
```

In the app package get explicit approval to install and run. Piped JSON can skip npm’s prompt. Stop if unavailable.
```sh
printf '%s' '[50,75,125]' | npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.69.0 --try-function './app/(reports)/[id]/report.mts#buildReport'
```
Expect `review`, `inputBytes: 11`. Checks path and JSON only. No code loading, type or export checks, or queue. Only the entry is hashed. Read it and every import. Recheck after edits. No secrets, logs, network or side effects. Get separate approval to run as you, write temp files and print results.
```sh
printf '%s' '[50,75,125]' | npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.69.0 --try-function './app/(reports)/[id]/report.mts#buildReport' --run-trusted --timing --timeout-ms 120000
```
Expect `temporary`, `try-1` pending → succeeded, `{"total":250}`, 0 pending and 1 completed. `calculationMs` includes waits, excludes startup, parsing and saving. One run shows neither CPU use nor typical latency. Entry, input, output ≤256 KiB each. No durable receipt. Keep `.first-worker-try-*` out of Git and builds. Ask before cleanup. Stop unless setup requested.

## Choose a queue

`sharedPrivateDisk` requires a shared private writable persistent disk.
```sh
printf '%s' '{"existingQueueMeetsDeadline":false,"mayRunInRequest":false,"mayRunInBrowser":false,"sharedPrivateDisk":true,"calculation":"other","jobSize":"unknown","data":"unknown"}' | npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --where
```
Shared disk → `local_worker`, else `database_queue`. Explain `path`, offer `nextCheck`. Save owner and approved input once before 202.

- `database_queue` or live orders → [PostgreSQL](https://github.com/primitivesystemsdev/examples/blob/72c59e320719ce063c047ab6add305fd5f3c4b35/skills/first-postgres-worker/SKILL.md). Next.js monthly? [Plan and fit](https://github.com/primitivesystemsdev/examples/blob/622cf6ce66734eadaa80f57eabc036e1dc14bde5/examples/first-worker-package/README.md#add-a-background-worker-to-nextjs) via `--plan-next-report`. Stop on refusal.
- CSV → [retry](#try-a-csv-retry-before-changing-the-project), then [set up](#create-the-worker-only-when-requested).
- [Start fresh in TypeScript](#start-with-an-editable-typescript-example).
- Function → [set up](#use-an-existing-typescript-or-javascript-function) on persistent disk, then add a [route](#return-202-from-your-own-server).
- [Nuxt 4 CSV](https://github.com/primitivesystemsdev/examples/tree/74208ece25f3e0a95ba1d68f6d0461596365be5c/examples/first-worker-package/nuxt) needs persistent disk, app authorization and separate pickup.
- Serverless sample → [test approval](#approve-a-forecast-and-check-it-later) or [compare locally](#forecast-stock-for-a-serverless-app).
- [VS Code without npm](#run-a-first-typescript-worker-in-vs-code).

## Recover a saved job

Keep disk, folder, queue, ID and exact input. Restored? See step 1.
- Invoice [CLI](#confirm-a-missed-invoice-reply) or [HTTP](#recover-a-lost-http-reply). `report-worker/` → [confirm](#recover-or-change-the-function).
- [Function](#did-the-request-save) or [CSV file](#check-a-text-file), including `forecast-worker/`. `route.mjs`? [GET only](#check-a-job-or-a-lost-http-reply).
- VS Code → [invoice](#run-a-first-typescript-worker-in-vs-code) or `primitive-report-confirm` for reports.
- [Monthly CSV](#check-the-monthly-csv) → `first-export/`. Never repeat `work-next`.
- Express November → Bruno GET only. Keep folder. Check port.
- Forecast chat → [read in place](https://github.com/primitivesystemsdev/examples/blob/a9f74891b678b3fef2d5238c74130ab7887b603f/examples/agent-job/editor/README.md). Never repeat setup.
- Hosted → ask before reading status. Missing receipt? Unresolved.
- Container → [check jobs first](#check-for-saved-jobs-first).

## Try a CSV retry before changing the project

[Review CLI and worker](https://github.com/primitivesystemsdev/examples/tree/74208ece25f3e0a95ba1d68f6d0461596365be5c/examples). Ask to retry a synthetic save in temporary SQLite. npm may cache the CLI.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --json
```
Or in that checkout `node examples/first-worker.mjs --json`. Require exit 0, `schemaVersion: 1`, `csvsEqual: true`, exits `[42, 0]` twice, 100,000 rows each. One record per ID.

## Decide how many jobs must overlap

Ask to download and replay six reports.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --size 60000 4 --demo
```
Expect `"firstOnTimeSlots":3` (60s deadline, two slots ≤62s, three ≤45s). More won’t fix `lateEvenWithoutWaiting`. [Replay timings](https://github.com/primitivesystemsdev/examples/blob/74208ece25f3e0a95ba1d68f6d0461596365be5c/docs/how-many-background-workers.md#use-your-own-timings) and load-test with headroom. One worker per SQLite queue. Concurrency needs exclusive claims.

## Approve a forecast and check it later

In the reviewed [SDK](https://github.com/primitivesystemsdev/typescript-sdk/blob/7e56a8b20ae819c300c5425b9a6d51eed4f985be/examples/forecast/routes.md#run-it-offline) run `sh examples/check-routes.sh` (macOS/Linux, Node 24.24+ on 24.x). Two approvals, one simulated job. Both startups count toward the 360s hold. Require auth and durable storage. Ask separately for reads, deployment and paid runs.

## Forecast stock for a serverless app

Record `pwd -P` in a private local folder. Stop if `forecast-worker/` exists. Serverless disk can vanish.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --init --forecast &&
cat forecast-worker/forecast.ts forecast-worker/sample.json forecast-worker/package.json forecast-worker/first-job/job.json
```
Review files. Ask before saving and running `forecast.ts`.
```sh
node forecast-worker/first-job/worker.mjs request demo-1 < forecast-worker/sample.json &&
node forecast-worker/first-job/worker.mjs work-next --id demo-1 &&
node forecast-worker/first-job/worker.mjs result demo-1
```
Expect `{"trials":10000,"stockouts":623,"totalShortfall":9774}`. Lost reply? [Confirm](#did-the-request-save) **inside** the original `forecast-worker/`.

### Compare a staged copy offline

Use the original `first-job/` parent. Stock sample only? `cd forecast-worker`. [Named worker?](#recover-or-change-the-function)

One pure named export in a single `.ts` or `.mts`. Skip staging if it imports helpers like `sum.mts`. Completed ID, exact input. Ask to stage privately outside Git. No upload. Default 30s. For 90s add `--timeout-seconds 120` before each `<` and use 120s for previews.
```sh
scratch=$(mktemp -d "${TMPDIR:-/tmp}/report.XXXXXXXX") &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --stage-job demo-1 measure "$scratch/review" < sample.json &&
cat "$scratch/review/jobs/"*
```
Review all three files. Match `calculation.ts` to source. Ask to run with your privileges in this shell.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --compare-job "${scratch:?}/review" < sample.json
```
Require `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. [Lists](#compare-the-invoice-offline) use `items`.
- [Limits](https://github.com/primitivesystemsdev/examples/blob/74208ece25f3e0a95ba1d68f6d0461596365be5c/examples/bring-a-job/README.md#check-the-input-and-result) include `input` and `items` wrappers. UTF-8 JSON ≤64 KiB out, ≤256 KiB in.

One sample only. Tighten and test parser and schema. [Hold estimates](https://github.com/primitivesystemsdev/examples/blob/74208ece25f3e0a95ba1d68f6d0461596365be5c/examples/first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app) expire and set no cap. Get separate deployment and spending approvals. Check existing runs. Submit once. New keys can cost money.

## Run a first TypeScript worker in VS Code

**Saved or unsure?** Reopen original `invoice-worker/` with exact `sample.json` including newline. Use `primitive-confirm` (3) or `node first-job/worker.mjs confirm editor-demo --input-file sample.json`. Never save to check.

macOS/Linux, Node on editor `PATH`. Check `gh extension list`. If missing, [review](https://github.com/primitivesystemsdev/gh-first-worker/tree/13c222c701b9e6cfad5c9fc6094ea18b9a953a09) and ask to install.
```sh
gh extension install primitivesystemsdev/gh-first-worker --pin v1.19.0
```
Verify `13c222c7`. Ask to upgrade or write. Run once in an empty private folder.
```sh
gh first-worker invoice --vscode
```
Open `invoice-worker/`. Review `report.mts`, `first-job/job.json`, `sample.json` and all five `primitive-` tasks. Use **Tasks: Run Task** manually. No `serve` or automation. Only `editor-demo`.
1. Ask to run `primitive-preview`. No save. Expect `{"count":3,"total":250}`.
2. Ask separately to `primitive-save` exact `sample.json` bytes once. Expect `pending`. Restart VS Code here.
3. Read-only `primitive-confirm` must show `editor-demo` pending for pickup. If `succeeded` skip to 5. Stop on error or `conflict` (exit 0).
4. With approval and no active pickup run `primitive-run-saved` (no timeout). Expect `succeeded`.
5. `primitive-read-saved` must match preview.

## Start with an editable TypeScript example

New private folder without `invoice-worker/`.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --init --example &&
pwd -P
```
Stay in the printed parent. Keep ID and path. Review `invoice-worker/{report.mts,first-job/job.json,sample.json}`. [Test HTTP](#return-http-202) or leave pickup stopped. Ask to run code.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --check-input < invoice-worker/sample.json
```

```sh
node invoice-worker/first-job/worker.mjs check-module &&
node invoice-worker/first-job/worker.mjs preview < invoice-worker/sample.json
```
Require `ok: true`, `loaded` and `{"count":3,"total":250}`. Ask to save once. After `demo-1` returns `pending`, close the terminal.
```sh
node invoice-worker/first-job/worker.mjs request demo-1 < invoice-worker/sample.json
```

### Confirm a missed invoice reply

Verify original disk and parent (`pwd -P`) or stop. Queues can share ID and bytes. Confirm exact input. Run alone (0.11.0+).
```sh
node invoice-worker/first-job/worker.mjs confirm demo-1 < invoice-worker/sample.json
```
Stop on error, missing or wrong ID, or `conflict` (exit 0). Never resubmit or regenerate. Require `work-checked` in `invoice-worker/first-job/README.md` (0.20.0+) or follow its guide.
- `succeeded` — Run only the last line.
- `pending` — With approval and no active pickup run once. For [20 minutes](#did-the-request-save) add `--timeout-ms 1200000` before the first `<` (0.21.0+, macOS/Linux). Stop if unsupported.
```sh
node invoice-worker/first-job/worker.mjs work-checked demo-1 < invoice-worker/sample.json &&
node invoice-worker/first-job/worker.mjs result-checked demo-1 < invoice-worker/sample.json
```
Both recheck bytes and job. Reconfirm after timeout, failure or lost reply. Expect `{"count":3,"total":250}`.

### Compare the invoice offline

Keep completed `demo-1`, worker, queue and exact `sample.json`. Never repeat setup or save. From parent require new `invoice-worker/review/`. Ask to download CLI and write. Read-only `confirm`, no upload.
```sh
(cd ./invoice-worker &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --stage-job demo-1 measure review < sample.json) &&
cat invoice-worker/review/jobs/*
```
Review all three files. Match `calculation.ts` to reviewed `report.mts`. Require only `items` (1–1,000 numbers) in `measure.json`. Check `measure.ts` validates and passes `input.items`. Verify `"inputEnvelope":"items"` and `inputSha256` against saved `sample.json` in `comparison.json`. Ask separately to run with your privileges (30s).
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --compare-job invoice-worker/review < invoice-worker/sample.json
```
Require `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. Keep `review/` private outside Git.

### Return HTTP 202

Review `invoice-worker/` (route, test, imports, `first-job/job.json`). With approval test from parent before edits. Two passes, exit 0, no server.
```sh
node --test invoice-worker/route.test.mjs
```
See `invoice-worker/route.md`. From the parent, use `import { handleInvoiceRequest } from "./invoice-worker/route.mjs"`. Pass the unread Web Request and a stable unique owner string from server auth. Include confirm. Authenticate and rate-limit both POSTs and GET.
1. With approval `POST /invoices` as `application/json` with `{"id":"november","cents":[50,75,125]}`. Require `202`, `/invoices/november` in `Location` and `statusUrl`.
2. Ask to run `node invoice-worker/first-job/worker.mjs serve` for all pending jobs in another terminal here (same macOS/Linux host). Never use `november` for CLI.
3. After confirmed save only, `GET /invoices/november` as owner. Require `202` while pending, then `200` and `{"count":3,"total":250}`. Ctrl-C stops pickup.

### Recover a lost HTTP reply

Lost reply or `503 save_unknown`? Keep mount. On 0.12.0+ read via `POST /invoices/requests/confirm` with original owner and JSON.
- Require `200` with `pending` or `succeeded`. Verify `Location` and `statusUrl` (here `/invoices/november`) before GET as that owner. If pending, use active `serve` or ask to start one for all pending work.
- Either POST can return `409 id_conflict` (amounts, order or job changed). Stop. No polling or retry.
- `503 status_unknown` can mean missing, wrong owner or read failure. Recheck later. Never poll on an unconfirmed save.

Older handlers may return `404` for saved work. Keep old URLs, files and queue together. Retry `POST /invoices` only with approval, identical owner, ID and ordered amounts. It may start a job.

## Use an existing TypeScript or JavaScript function

Pure named ESM export, async OK. Use extensions, no aliases, `.mts` in CommonJS. JSON ≤256 KiB each way. Keep `pwd -P`, worker path, disk, ID and exact input together.

Existing worker? Skip setup. Keep queue, dependencies and files. Check `job.json`. [Changed entry](#recover-or-change-the-function)? New label.

Before staging standalone `.ts` or `.mts`, pick one static check. Skip both for runtime imports. For route groups use npm or gh first-worker v1.32.0.
```sh
gh first-worker check './src/report.mts#buildReport'
```
Or use npm.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.69.0 --check-entry './src/report.mts#buildReport'
```
Stop staging on failure. Rejected imports may work locally. Check callability, paths, dynamic imports, `require()` and side effects separately.

Local setup accepts `.mjs` and imports. Ask first. Run once in the app package, routes unmounted. Or with [v1.32.0](https://github.com/primitivesystemsdev/gh-first-worker/tree/170630af81ddf013b7f997466b8fdc9ee281421c), run `gh first-worker init './app/(reports)/[id]/report.mts#buildReport'`.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.69.0 --init --from './app/(reports)/[id]/report.mts#buildReport'
```

## Check the input and preview the result

Verify path, export and SHA-256 in `first-job/job.json`. Only the entry is pinned. For synthetic `sample.json` require `ok: true` and check fields.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.69.0 --check-input < sample.json
```
Ask to run reviewed code and imports with your privileges. No secrets, logs, network or side effects. Preview lacks timeout and receipt. On 0.15.0+ require exit 0 and `{"status":"loaded"}` before saving.
```sh
node first-job/worker.mjs check-module
```
Later imports can fail. Before 0.15.0 [check manually](https://github.com/primitivesystemsdev/examples/blob/74208ece25f3e0a95ba1d68f6d0461596365be5c/examples/first-job.md#check-the-module-before-saving-a-request). Expect exit 0 without `loaded`. Finish pending jobs before fixing aliases. Changed entry? [New worker](#recover-or-change-the-function).
```sh
node first-job/worker.mjs preview < sample.json
```
Require the known result.

## Finish after the caller exits

New CLI job only. Never also submit by HTTP. After matching preview ask to save once. Keep exact bytes and nonsensitive ID `^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$`.
```sh
node first-job/worker.mjs request demo-1 < sample.json
```
Pending or lost reply? Confirm in a new terminal here.

### Did the request save?

Verify original mount and worker or stop. Queues can share ID and bytes. Substitute folder, ID and input throughout. [Invoices](#confirm-a-missed-invoice-reply) differ. Before 0.11.0 use the verified receipt. Otherwise run alone.
```sh
node first-job/worker.mjs confirm demo-1 < sample.json
```
- Stop on error, missing or wrong ID, or `conflict` (exit 0). Never chain `confirm` with `&&`, resubmit or rerun setup.
- `succeeded` — Read result or [check CSV](#check-a-text-file) only. Skip pickup.
- `pending` — Review code and dependencies. If pickup may be active wait and reconfirm. Otherwise run once with approval.

**0.20.0+** — For deadlines require macOS/Linux and `--timeout-ms` on `work-checked` in `first-job/README.md` (0.21.0+) or stop. Omit for unlimited pickup.
```sh
node first-job/worker.mjs work-checked demo-1 --timeout-ms 1200000 < sample.json &&
node first-job/worker.mjs result-checked demo-1 < sample.json
```
20 minutes including startup, 1h max. No logs, subprocesses or environment access. Reconfirm after errors, timeout or lost reply.

**0.11.0–0.19.x only** — Require matching `confirm`. File ignored, no deadline.
```sh
node first-job/worker.mjs work-next --id demo-1 &&
node first-job/worker.mjs result demo-1
```
Match `demo-1` to preview. Add a [route](#return-202-from-your-own-server) or [compare](#compare-a-staged-copy-offline) a self-contained entry.

### Check a text file

[Confirm](#did-the-request-save) `succeeded` in the original app and worker. Run `node first-job-v2/worker.mjs confirm demo-1 < sample.json` for v2. For `first-job/` replace the folder throughout and omit `--name v2`.

**Save attempted?** [Check](https://github.com/primitivesystemsdev/examples/blob/74208ece25f3e0a95ba1d68f6d0461596365be5c/examples/first-job.md#save-a-text-result-as-a-file) exact input and original file read-only (0.47.0+).
```sh
node first-job-v2/save-text.mjs --check demo-1 sample.json slow.csv
```
Or use gh v1.19.0 (also for unchanged 0.46.0 workers).
```sh
gh first-worker check-text demo-1 sample.json slow.csv --name v2
```
Require `verified` or stop. Matching bytes cannot identify a queue. Never resave or change encoding or line endings.

**First save only** (0.46.0+). Ask to write a new bare filename. Expect `saved`, then verify.
```sh
node first-job-v2/save-text.mjs demo-1 sample.json slow.csv
```
SHA-256 covers UTF-8 (file) or escaped, quoted JSON (job). Avoid redirection. Inspect as text.

### Count saved work when you return

0.9.0+ reads original queue counts without pickup.
```sh
node first-job/worker.mjs summary
```
Pending includes running and failed attempts. Counts cannot identify jobs or active workers. Errors mean unknown. Through 0.8.1 use `node first-job/worker.mjs status demo-1` with saved ID.

### Check a saved result from Node.js

Read in the original project on 0.11.0+.
```sh
node --input-type=module <<'JS'
import { readFile } from "node:fs/promises";
import { readJobStatusChecked, readJobResult } from "./first-job/client.mjs";

const status = await readJobStatusChecked("demo-1", await readFile("sample.json"));
if (!status.ok) throw Error(status.outcome);
if (status.receipt.status !== "succeeded") throw Error("Still pending");
const result = await readJobResult(status.receipt);
if (!result.ok) throw Error(result.outcome);
console.log(JSON.stringify({ receipt: status.receipt, value: result.value }));
JS
```
Match receipt and value. Fix `not_started` arguments. Stop on `conflict` or `unknown`. Check missing IDs or read failures.

### Keep a worker running across app restarts

macOS/Linux. One worker per private queue. No manual pickup, subprocesses, environment access or function logs. HTTP? Approve all pending work and skip CLI saves. For a trial require `{"ids":[],"more":false}` from `node first-job/worker.mjs pending`. Ask to start.
```sh
node first-job/worker.mjs serve --timeout-ms 120000
```
Synthetic only. At `Ready`, submit once in another terminal here. Close on success.
```sh
node first-job/worker.mjs request demo-2 < sample.json
```
Allow 10s to poll. After `Completed 1.` reopen here. Verify the ID.
```sh
node first-job/worker.mjs status demo-2 &&
node first-job/worker.mjs result demo-2
```
Require `succeeded` and matching value. Ctrl-C prints `Stopped after 1 completed.` Ctrl-C and SIGTERM stop new pickups. Active deadlines include startup (2 minutes here, 30s default, 1h max).

### Recover or change the function

On exit 1 check pending IDs and receipts. Stop the loop before manual `work-checked` with exact bytes. Fix before restart.

Agree on access and dispatch before server edits. Lost `report-worker/` reply? Keep queue. As original owner `POST /reports/:id/confirm` with original bytes. Only on 200 GET `/reports/:id/result` as that owner (202 pending or 200 result).

Finish pending work unchanged. Entry edits block new IDs on 0.4.0+. Use a fresh label, e.g. `--init --from ./report.mts#buildReport --name v2` in `invoice-worker/`. Fresh volume for `--separate-state`. Inspect `first-job-v2/job.json` and [imports](#check-the-input-and-preview-the-result). Keep old IDs on original queue.

**Stage `first-job-v2/`.** Self-contained entries only. Omitting `--name v2` selects `first-job/`. Use the named worker’s parent, completed ID and exact input. Keep both queues and mounts. Ask to write a fresh folder. No upload.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --stage-job demo-1 measure review-v2 --name v2 < sample.json &&
cat review-v2/jobs/*
```
Require `first-job-v2/`. Review three files. Match `calculation.ts` to named entry. Ask to run with your privileges (30s).
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --compare-job review-v2 < sample.json
```
Require `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. Keep `review-v2/` private outside Git. Ask separately before upload.

## Return 202 from your own server

Require server authorization. Skip CLI saves. Never resend `demo-1` over HTTP. Unsure? [GET only](#check-a-job-or-a-lost-http-reply). Use one host with private persistent disk. Serverless can lose jobs. New containers need `--separate-state` and a [verified volume](#create-and-verify-a-new-queue). Keep pre-0.22.0 queues unchanged. Save this deny-all `job-route.mjs` or `.mts` beside `first-job/`.

```js
import { createJobHandler } from "./first-job/route.mjs";
export const handleJob = createJobHandler({
  // Check the session, owner and revision. For "save", also check approval and CSRF.
  // Return the stored { key, input }, or null to refuse.
  lookup: async (request, action) => null,
  // Check the value and return only the fields readers may see. Throw to refuse.
  selectResult: async (value) => { throw new Error("Not connected"); },
});
```
- Store owner, validated JSON bytes and unique key (`randomUUID()`) per approved revision. Reuse on repeat approval. Changes need new approval and key.
- `lookup` returns saved bytes as `Uint8Array`. Ignore caller IDs, keys and bytes. Authenticate owner every time including final `"read"`. Preserve body and data. See `first-job/route.d.mts`.
- Pass full POST/GET Fetch Requests to `handleJob`. Return its Response. Convert Node headers and body (`req.user` won’t transfer). Set deadlines and rate limits. Never bundle `first-job/`.
- Ask to [serve](#keep-a-worker-running-across-app-restarts) all pending jobs separately. Set deadline above measured runtime.

### Check a job or a lost HTTP reply

Save once by empty POST. Lost reply or POST 503? GET that revision as owner. GET never saves or runs. Never POST to check. POST body gives 400, unsupported methods 405.
- `202 pending` — Saved, possibly offline. GET only until deadline.
- `200 succeeded` — Check only authorized fields in `result`.
- `404 not_found` — Denied. No status. Revocation preserves work.
- `409 conflict` — Changed input or job. Stop. Never replace the key.
- `503 unknown` — Missing job, callback failure or changed approval. On GET stop and [verify key and bytes](#check-a-saved-result-from-nodejs) on original disk.

### Try a request before wiring up the app

Ask to [try the forecast](https://github.com/primitivesystemsdev/examples/blob/74208ece25f3e0a95ba1d68f6d0461596365be5c/examples/first-worker-package/README.md#return-202-for-your-own-function) in a fresh folder with a synthetic account. Save once, reopen, read (202). After checked pickup expect 200 and 623 stockouts in 10,000 trials. Switch accounts mid-request. Hide old results. Refresh only reads.

## Keep the queue when a container is replaced

Containers can lose SQLite. Ask before Docker, downloads or Compose edits. Never delete volumes or run `docker compose down -v`. Rendered config may leak secrets.

### Check for saved jobs first

Saved or unsure? Keep container. Check `first-job/job.json`. Run `summary` there (through 0.8.1 use `pending` and `status` with saved IDs).
- **Default** (no `state`). Pause saves, drain and read in place. Keep container, mount, files and worker for old IDs. Never copy SQLite, edit `job.json` or mount over `first-job/` to convert.
- `"state": "separate"` — Skip setup and preparation. Use the table.
- **No jobs**. Start fresh. Never replay old IDs.

### Create and verify a new queue

New function and invoice workers support `--separate-state`. CSV has its own DB.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --init --example --separate-state &&
(cd ./invoice-worker && pwd -P)
```
Build in the printed folder. Functions use `--init --from ./src/report.ts#buildReport --separate-state`. For another worker add `--name v2` before the last flag. Use `first-job-v2` throughout and a new volume. [Check imports](#check-the-input-and-preview-the-result) in the worker container before saving.
1. Review code and `job.json`. Exclude `**/*.sqlite*` from builds.
2. On one host mount the same private volume at `first-job/state/` in both containers. Both read code and write state. Isolate volumes per worker and environment.
3. Verify matching volumes and the absolute `state` mount in both `/proc/self/mountinfo` files. Compose renames can select empty volumes. Workers cannot detect missing mounts.
4. In the worker container run `node first-job/worker.mjs summary`.

| Output | Action |
| --- | --- |
| Counts, `status` finds known ID | Saved. Never prepare. |
| Counts, missing known ID or work | Stop. Restore original volume. |
| `No prepared queue in state/` | Prepare only if step 3 passed and no jobs were ever saved. Else restore original volume. |
| `belongs to another job definition` or `Queue name changed` | Restore original volume, code and worker name. |
| `The entry file changed` on `work-next` | Restore reviewed code even if `summary` passes. |
| Other error | Stop. Never prepare or delete files. |

Verified new queue only. Run once manually, never on build, startup or restart.
```sh
node first-job/worker.mjs prepare-state
```
Require `{"status":"prepared"}`. Existing queue? Use table.

### Test one replacement

New invoice queue, workers stopped. With approval save in the app container. Require `pending`.
```sh
node first-job/worker.mjs request demo-1 < sample.json
```
Have the developer replace only the worker container. Keep code, volume and project name. Skip preparation. Check inside.
```sh
node first-job/worker.mjs summary &&
node first-job/worker.mjs confirm demo-1 < sample.json
```
Require pickup approval, one pending job and `{"id":"demo-1","status":"pending"}`. Conflict exits 0. On mismatch stop and check mount.
```sh
node first-job/worker.mjs work-checked demo-1 < sample.json &&
node first-job/worker.mjs result-checked demo-1 < sample.json
```
Require `succeeded` and `{"count":3,"total":250}` or stop and check table. Never prepare to recover.

## Create the worker only when requested

Saved, restored or unsure? [Check first](#check-the-monthly-csv). Skip setup. Never resubmit.

New? Ask to use an empty private folder outside workspaces.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.91.0 --init &&
cd ./first-export &&
node --test worker.test.mjs &&
node worker.mjs request november 2026-11
```

### Check the monthly CSV

Stop app and workers. Keep files together. Use the original disk, `first-export/`, ID and month. Uncertain restore? Stop. Find a consistent backup. Lost results can look pending.

Ask to download and check.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.91.0 --check-csv november 2026-11
```
Require exit 0 with `{"status":"pending"}` or `{"status":"succeeded"}`. Match status, ID and month in `node worker.mjs status november` or stop.

No `work-checked` in `node worker.mjs --help`? Missing `save-csv.mjs` or its `--check`? [Use older steps instead](https://github.com/primitivesystemsdev/examples/blob/5ca2f28a0d7e288153de7266b41136d20d22560d/docs/first-worker.md#save-a-csv-from-an-older-starter).

Pending and idle? Ask to run `node worker.mjs work-checked november 2026-11` once. Repeat both checks even after a lost reply.

Succeeded? Expect 100,000 demo rows, 2,377,880 bytes. For a new file ask to run `node save-csv.mjs november 2026-11 november.csv`. After any attempt require `verified` on the original file or stop.
```sh
node save-csv.mjs --check november 2026-11 november.csv
```

Edit `buildExport` in `first-export/worker.mjs`. One line per row after header, conditional saves, fixed input per ID. Old IDs return saved files. Test pickup races, lost replies and conflicts. Web apps need durable dispatch and owner checks on submit, status and download. Separate side effects.

## Optional TypeScript comparison

Compare `jobs/csv-export.ts` (Node 24.24+, 24.x). In the new starter ask to run `npm install --workspaces=false --ignore-scripts --save-exact @primitivesystemsdev/sdk@0.2.2`, then `node --test verify-job.mjs` offline for streaming, manifest and cancellation. Hosted input is a month. No DB or external API. Ask separately for deployment, credentials and spending.
