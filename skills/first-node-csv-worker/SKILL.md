---
name: first-node-csv-worker
description: Add a first Node.js background worker for a slow report. Verify a saved CSV after a lost reply. Try TypeScript, VS Code or an HTTP 202 route.
---

# Run a Node.js calculation or CSV export after a restart

1. **Restored a queue?** Stop app and workers. Found `-journal`, `-wal` or `-shm` without `requests.sqlite` or `first-export.sqlite`? Run nothing. Keep files together. Find the original or a consistent backup. [Check restored exports](#check-the-monthly-csv) before pickup.
2. **Saved or unsure?** Never resubmit. PostgreSQL? Run `node demo.mjs confirm` in the original `postgres-worker/server/` on the same DB. HTTP? Use `POST /reports/requests/confirm` with the same body and user. [Other jobs](#recover-a-saved-job). Stop on missing or mismatched jobs.
3. **First job?** Keep a queue that meets the deadline. Fix slow queries. Stay inline if work fits and can stop safely.

Use private disk and synthetic input. CSV saves need local hard links on macOS/Linux. Ask before downloads, writes or runs. Stop on errors. Never overwrite. Bash/Zsh, npm 11 for `npx`, patched Node 24.24+ (24.x) or 26.15.1+ (26.x). Keep 0.6.x on Node 24. CLI upgrades leave workers unchanged.

`sharedPrivateDisk` requires a shared private writable persistent disk.
```sh
printf '%s' '{"existingQueueMeetsDeadline":false,"mayRunInRequest":false,"mayRunInBrowser":false,"sharedPrivateDisk":true,"calculation":"other","jobSize":"unknown","data":"unknown"}' | npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --where
```
Expect `local_worker`, or `database_queue` without a shared disk. Explain `path` and offer `nextCheck`. Save owner and approved input once before HTTP 202.

**Pick one.**
- `database_queue` or live orders → [PostgreSQL](https://github.com/primitivesystemsdev/examples/blob/a5c707171dc189ed91200d9091129af3f9a1a26d/skills/first-postgres-worker/SKILL.md) if the app and worker share a primary.
- Local CSV → [retry](#try-a-csv-retry-before-changing-the-project), then [set up](#create-the-worker-only-when-requested).
- Local TypeScript → [confirm after exit](#start-with-an-editable-typescript-example).
- Own function, persistent disk → [test](#use-an-existing-typescript-or-javascript-function) before a [route](#return-202-from-your-own-server).
- Nuxt 4, one persistent disk → [save a CSV](https://github.com/primitivesystemsdev/examples/tree/74208ece25f3e0a95ba1d68f6d0461596365be5c/examples/first-worker-package/nuxt). Authorize in app. Schedule a separate worker.
- Serverless, all input ready → [test approval](#approve-a-forecast-and-check-it-later) or [compare locally](#forecast-stock-for-a-serverless-app).
- [VS Code without npm](#run-a-first-typescript-worker-in-vs-code).

## Recover a saved job

Keep disk, folder, queue, ID and exact input. Restored? See step 1.
- Invoice [CLI](#confirm-a-missed-invoice-reply) or [HTTP](#recover-a-lost-http-reply). `report-worker/` → [confirm first](#recover-or-change-the-function).
- [Function CLI](#did-the-request-save) or [its CSV file](#check-a-text-file), including `forecast-worker/`. Generated `route.mjs`? [GET only](#check-a-job-or-a-lost-http-reply).
- VS Code → [invoice](#run-a-first-typescript-worker-in-vs-code) or use `primitive-report-confirm` for reports.
- [Monthly CSV](#check-the-monthly-csv) → `first-export/`. Never repeat `work-next`.
- Express November → GET only in Bruno. Keep the folder and verify the port.
- Forecast chat → [read in original demo](https://github.com/primitivesystemsdev/examples/blob/a9f74891b678b3fef2d5238c74130ab7887b603f/examples/agent-job/editor/README.md). Never repeat setup.
- Hosted → ask before reading status. Missing receipt? Unresolved.
- Container replacement → [check jobs first](#check-for-saved-jobs-first).

## Try a CSV retry before changing the project

[Review CLI and worker](https://github.com/primitivesystemsdev/examples/tree/74208ece25f3e0a95ba1d68f6d0461596365be5c/examples). With approval retry a synthetic save in temporary SQLite. npm may cache the CLI.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --json
```
Or from that checkout, `node examples/first-worker.mjs --json`. Expect exit 0, `schemaVersion: 1`, `csvsEqual: true`, exits `[42, 0]` twice and 100,000 rows each. Same ID leaves one record, changed ID two. Stop on mismatch.

## Decide how many jobs must overlap

Ask to download the CLI and replay six reports.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --size 60000 4 --demo
```
Expect `"firstOnTimeSlots":3`. For a 60s deadline, two slots take up to 62s, three 45s. Slots cannot fix `lateEvenWithoutWaiting`. [Replay your timings](https://github.com/primitivesystemsdev/examples/blob/74208ece25f3e0a95ba1d68f6d0461596365be5c/docs/how-many-background-workers.md#use-your-own-timings) and load-test with headroom. One worker per SQLite queue. Concurrency needs exclusive claims.

## Approve a forecast and check it later

For bounded offline jobs, [test approval and status](https://github.com/primitivesystemsdev/typescript-sdk/blob/7e56a8b20ae819c300c5425b9a6d51eed4f985be/examples/forecast/routes.md#run-it-offline) via `sh examples/check-routes.sh` in a reviewed SDK checkout (macOS/Linux, Node 24.24+ on 24.x). Two approvals start one simulated job. The 360s hold includes both startups. Require auth and durable storage. Ask separately for reads, deployment and paid runs.

## Forecast stock for a serverless app

Private local folder only. Record `pwd -P`. Stop if `forecast-worker/` exists. Serverless disk can lose jobs.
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

Ask to stage locally. Stop if `forecast-worker/review/` exists. Read-only `confirm`, no upload.
```sh
(cd ./forecast-worker &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --stage-job demo-1 measure review < sample.json) &&
cat forecast-worker/review/jobs/*
```
Review all three files. Ask to compare from the parent with your privileges (30s limit).

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --compare-job forecast-worker/review < forecast-worker/sample.json
```

Require `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. Keep each new `review/` private and outside Git. Stage beside `first-job/` with completed ID and exact bytes. For `first-job-v2/`, [select it](#recover-or-change-the-function).
- Use the default worker with one pure named export in a standalone `.ts` or `.mts` file. [Check first](#use-an-existing-typescript-or-javascript-function). Top-level list? [Compare the invoice](#compare-the-invoice-offline).
- Check [field and list limits](https://github.com/primitivesystemsdev/examples/blob/74208ece25f3e0a95ba1d68f6d0461596365be5c/examples/bring-a-job/README.md#check-the-input-and-result). Local 256 KiB each way. Hosted UTF-8 JSON allows 64 KiB per staged result, 256 KiB per request including `input` and any `items` wrapper.

One match covers one sample. Tighten and test parser and schema. [Estimate the hold](https://github.com/primitivesystemsdev/examples/blob/74208ece25f3e0a95ba1d68f6d0461596365be5c/examples/first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app). Estimates expire and set no cap. Get separate deployment and spending approvals. Submit once. Check existing runs. New keys can cost money.

## Run a first TypeScript worker in VS Code

**Saved or unsure?** Reopen the original `invoice-worker/` with exact `sample.json` bytes including newline. Use `primitive-confirm` (3) or `node first-job/worker.mjs confirm editor-demo --input-file sample.json` there. Never save to check.

On macOS/Linux put Node on the editor’s `PATH`. Check `gh extension list`. If missing, [review](https://github.com/primitivesystemsdev/gh-first-worker/tree/13c222c701b9e6cfad5c9fc6094ea18b9a953a09) and request installation.
```sh
gh extension install primitivesystemsdev/gh-first-worker --pin v1.19.0
```

Verify `13c222c7`. Ask before upgrades or writes. Run once in an empty private folder.
```sh
gh first-worker invoice --vscode
```

Open `invoice-worker/`. Review `report.mts`, `first-job/job.json`, `sample.json` and all five `primitive-` tasks. Use **Tasks: Run Task** manually. No `serve` or automation. Use `editor-demo`, never `demo-1`.
1. Ask to run `primitive-preview`. No save. Expect `{"count":3,"total":250}`.
2. With separate approval `primitive-save` queues exact `sample.json` bytes once. Expect `pending`. Close VS Code and reopen this folder.
3. Read-only `primitive-confirm` must show `editor-demo` and `pending` for pickup. On `succeeded` skip to 5. Stop on error or `conflict` (exit 0).
4. `primitive-run-saved` has no timeout. Run with approval and no active pickup. Expect `succeeded`.
5. `primitive-read-saved` should print `{"count":3,"total":250}`.

## Start with an editable TypeScript example

Start in a new private folder without `invoice-worker/`.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --init --example &&
pwd -P
```

Stay in the printed parent. Keep ID and path. Review `invoice-worker/{report.mts,first-job/job.json,sample.json}`. [Test HTTP](#return-http-202) or leave pickup stopped for CLI. Ask to run code.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --check-input < invoice-worker/sample.json
```

```sh
node invoice-worker/first-job/worker.mjs check-module &&
node invoice-worker/first-job/worker.mjs preview < invoice-worker/sample.json
```

Require `ok: true`, `loaded` and `{"count":3,"total":250}`. With approval save once. Expect `{"id":"demo-1","status":"pending"}`, then close the terminal.

```sh
node invoice-worker/first-job/worker.mjs request demo-1 < invoice-worker/sample.json
```

### Confirm a missed invoice reply

Verify original disk and parent (`pwd -P`) or stop. Queues can share ID and bytes. Confirm exact input including whitespace. Run alone (0.11.0+).

```sh
node invoice-worker/first-job/worker.mjs confirm demo-1 < invoice-worker/sample.json
```

Stop on error, missing or wrong ID, or `conflict` (exit 0). Never resubmit or regenerate. Continue only if `invoice-worker/first-job/README.md` shows `work-checked` (0.20.0+). Otherwise follow the original guide.
- `succeeded` — Run only the last line.
- `pending` — With approval and no active pickup, run once. For a [20-minute deadline](#did-the-request-save), add `--timeout-ms 1200000` before the first `<` (0.21.0+, macOS or Linux). Stop if unsupported.

```sh
node invoice-worker/first-job/worker.mjs work-checked demo-1 < invoice-worker/sample.json &&
node invoice-worker/first-job/worker.mjs result-checked demo-1 < invoice-worker/sample.json
```

Both lines recheck bytes and job definition. After timeout, failure or lost reply, confirm again. Expect `{"count":3,"total":250}`.

### Compare the invoice offline

After `demo-1` succeeds keep worker, queue and `sample.json` including newline. Never repeat setup or save. From saved parent stop if `invoice-worker/review/` exists. Ask to download CLI and write there. Read-only `confirm`, no upload.

```sh
(cd ./invoice-worker &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --stage-job demo-1 measure review < sample.json) &&
cat invoice-worker/review/jobs/*
```

Stop on error. Review all three files. Match `calculation.ts` to reviewed `report.mts`. Require `measure.json` to allow only an `items` array of 1–1,000 numbers and `measure.ts` to check it and pass `input.items`. In `comparison.json` verify `"inputEnvelope":"items"` and `inputSha256` against saved `sample.json`. Ask separately to run with your privileges (30s limit).

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --compare-job invoice-worker/review < invoice-worker/sample.json
```

Require `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. Stop on error. Keep `review/` private and outside Git.

### Return HTTP 202

Review `invoice-worker/`, especially `route.mjs`, `route.test.mjs`, imports and `first-job/job.json`. With approval test from the parent before edits. Expect two passes, exit 0, no server.

```sh
node --test invoice-worker/route.test.mjs
```

See `invoice-worker/route.md`. Import `handleInvoiceRequest` from `./invoice-worker/route.mjs`. Supply the unread Web Request and a stable unique owner string from server auth. Register confirm. Authenticate and rate-limit both POSTs and GET.
1. With approval, `POST /invoices` as `application/json` with `{"id":"november","cents":[50,75,125]}`. Require `202` and `/invoices/november` in both `Location` and `statusUrl`.
2. Get approval for all pending jobs. From the parent in another terminal on the same host (macOS/Linux), run `node invoice-worker/first-job/worker.mjs serve`. Never use `november` as a CLI ID.
3. Only after confirmed save, `GET /invoices/november` as that owner. Expect `202` pending, then `200` with `result` of `{"count":3,"total":250}`. Stop with Ctrl-C.

### Recover a lost HTTP reply

Lost reply or `503 save_unknown`? Keep the mount. On 0.12.0+, read via `POST /invoices/requests/confirm` with original owner and JSON.
- Require `200` with `pending` or `succeeded`. Match `Location` and `statusUrl` to the expected path, e.g. `/invoices/november`, before a GET as that owner. For `pending`, use a running `serve` or start one only with approval for all pending work.
- Either POST returns `409 id_conflict` for changed amounts, order or job definition. Stop. No polling or retry.
- `503 status_unknown` can mean a missing job, another owner or a failed read. Recheck later. Never poll on an unconfirmed save.

Older handlers may return `404` even for saved work. Keep old URLs on their original files and queue. Retry `POST /invoices` only with approval, identical owner, ID and ordered amounts. It may start a job.

## Use an existing TypeScript or JavaScript function

Pure named ESM export, async OK. Use file extensions, no aliases, `.mts` in CommonJS. JSON ≤256 KiB each way. Record `pwd -P`, worker directory, disk, ID and exact input together.

Existing worker? Skip setup. Keep the queue, dependencies and generated files. Check `job.json`. [Changed entry](#recover-or-change-the-function)? Use a new label.

Check standalone `.ts` or `.mts` before staging (optional locally). Pick one CLI. Use forward slashes.
```sh
gh first-worker check './src/report.mts#buildReport'
```
Or:
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --check-entry './src/report.mts#buildReport'
```
Static only. Stop on failure. Isolate imports or stay local. Check callability, paths, dynamic imports, `require()` and side effects separately.

Local setup also accepts `.mjs` and Node-loadable imports. With approval run once in the app package. Keep routes unmounted. Use [gh v1.19.0](#run-a-first-typescript-worker-in-vs-code) `gh first-worker init './src/report.mts#buildReport'` or:
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --init --from './src/report.mts#buildReport'
```

## Check the input and preview the result

Match path, export and SHA-256 in `first-job/job.json`. Only the entry is pinned. Check synthetic `sample.json` with known answer. Require `ok: true` and verify fields.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --check-input < sample.json
```

Ask to run reviewed code and imports with your privileges. Avoid secrets, network and side effects. Logs may leak data. Preview has no timeout or receipt. On 0.15.0+ require exit 0 and `{"status":"loaded"}` before saving.

```sh
node first-job/worker.mjs check-module
```

Imports only. Later imports can fail. Before 0.15.0 [check manually](https://github.com/primitivesystemsdev/examples/blob/74208ece25f3e0a95ba1d68f6d0461596365be5c/examples/first-job.md#check-the-module-before-saving-a-request). Expect exit 0 without `loaded`. Alias failure? Finish pending work, then fix imports. Changed entry? [New worker](#recover-or-change-the-function).
```sh
node first-job/worker.mjs preview < sample.json
```
Stop on mismatch with the known answer.

## Finish after the caller exits

New CLI trial only. Never combine CLI and HTTP submission. After a matching preview ask to save once. Keep exact bytes and a nonsensitive ID matching `^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$`.
```sh
node first-job/worker.mjs request demo-1 < sample.json
```
After `pending` or a lost reply, confirm in a new terminal here.

### Did the request save?

Verify original mount and worker first. Two queues can confirm the same ID and bytes. Stop if unsure. Substitute folder, ID and input throughout. [Invoices](#confirm-a-missed-invoice-reply) differ. Before 0.11.0 use the verified receipt. Otherwise run alone.
```sh
node first-job/worker.mjs confirm demo-1 < sample.json
```

- Stop on error, missing or wrong ID, or `conflict` (exit 0). Never chain `confirm` with `&&`, resubmit or rerun setup.
- `succeeded` — Read only the result or [check its CSV](#check-a-text-file). Skip pickup.
- `pending` — Check code and dependencies. If another pickup may be active, wait and confirm again. Otherwise run once with approval.

**0.20.0+** — Deadlines require macOS/Linux and `--timeout-ms` for `work-checked` in `first-job/README.md` (0.21.0+). Stop if unsupported. Omit for unlimited pickup.

```sh
node first-job/worker.mjs work-checked demo-1 --timeout-ms 1200000 < sample.json &&
node first-job/worker.mjs result-checked demo-1 < sample.json
```

20 minutes including startup, 1h maximum. No logging, subprocesses or environment access. Confirm again after errors, timeout or lost reply.

**0.11.0–0.19.x only** — Require a matching `confirm`. These steps ignore the file and have no deadline.

```sh
node first-job/worker.mjs work-next --id demo-1 &&
node first-job/worker.mjs result demo-1
```

Require `demo-1` success matching preview. Add a [route](#return-202-from-your-own-server) or [compare locally](#compare-a-staged-copy-offline) before hosting.

### Check a text file

String result? Use the **same** worker throughout. From the original app root [confirm](#did-the-request-save) `succeeded`. For `first-job-v2/` run `node first-job-v2/worker.mjs confirm demo-1 < sample.json`. For `first-job/` change the directory in each command and omit `--name v2`.

**Save attempted?** [Check](https://github.com/primitivesystemsdev/examples/blob/74208ece25f3e0a95ba1d68f6d0461596365be5c/examples/first-job.md#save-a-text-result-as-a-file) exact input and original file read-only (0.47.0+).
```sh
node first-job-v2/save-text.mjs --check demo-1 sample.json slow.csv
```
Or with gh v1.19.0 (also for an unchanged 0.46.0 worker):
```sh
gh first-worker check-text demo-1 sample.json slow.csv --name v2
```
Require `verified`. Matching bytes cannot identify a queue. Stop on failure. Never resave or change encoding or line endings.

**First save only** (0.46.0+). Ask to write a new filename without paths. Expect `saved`, then check above.
```sh
node first-job-v2/save-text.mjs demo-1 sample.json slow.csv
```
File SHA-256 covers UTF-8. Job SHA-256 covers JSON with quotes and escapes. Avoid redirection. Inspect as text.

### Count saved work when you return

0.9.0+ counts the original queue without starting work.

```sh
node first-job/worker.mjs summary
```

Pending includes running and failed attempts. Counts cannot identify jobs or active workers. Treat errors as unknown. Through 0.8.1 use `node first-job/worker.mjs status demo-1` with the saved ID.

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

Match receipt and value. Fix arguments on `not_started`. Stop on `conflict` or `unknown`. Check for missing ID or read failure.

### Keep a worker running across app restarts

macOS/Linux. One worker per private queue, no manual pickup, subprocesses, environment access or logs from the function. For HTTP approve all pending jobs and skip CLI submission. Synthetic trial? Require `{"ids":[],"more":false}` from `node first-job/worker.mjs pending`. Ask before starting.
```sh
node first-job/worker.mjs serve --timeout-ms 120000
```

Synthetic only. Wait for `Ready`. Submit once in another terminal here. Close on success.

```sh
node first-job/worker.mjs request demo-2 < sample.json
```

Allow 10s for polling. After `Completed 1.` reopen here and verify the ID.

```sh
node first-job/worker.mjs status demo-2 &&
node first-job/worker.mjs result demo-2
```

Require `succeeded` and matching value. Ctrl-C should print `Stopped after 1 completed.` Ctrl-C and SIGTERM stop new pickups. Active calls keep their deadline including startup (2 minutes here, 30s default). Maximum one hour.

### Recover or change the function

Errors exit 1. Check pending IDs and receipts. Stop the loop before manual `work-checked` with exact bytes. Fix before restart.

Agree on access and dispatch before server edits. Lost `report-worker/` reply? Keep its queue. As original owner `POST /reports/:id/confirm` with original bytes. Only on 200 GET `/reports/:id/result` as that owner. Expect 202 pending or 200 with result.

Finish pending jobs unchanged. Entry edits block new IDs on 0.4.0+. Use an unused label, e.g. `--init --from ./report.mts#buildReport --name v2` in `invoice-worker/`. For `--separate-state` use a fresh volume. Inspect `first-job-v2/job.json` and [check imports](#check-the-input-and-preview-the-result). Keep old IDs in their original queue.

**Stage `first-job-v2/`.** Omitting `--name v2` selects `first-job/`. Beside the named worker use the completed ID and exact input. Preserve both queues and mounts. Require a fresh folder and write approval. No upload.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --stage-job demo-1 measure review-v2 --name v2 < sample.json &&
cat review-v2/jobs/*
```

Require `first-job-v2/`. Review all three files. Match `calculation.ts` to the named entry. Ask to run with your privileges (30s).
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --compare-job review-v2 < sample.json
```

Require `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. Stop on errors. Keep `review-v2/` private and out of Git. Ask separately before upload.

## Return 202 from your own server

Require server authorization. Skip CLI submission. Never resend `demo-1` over HTTP. Possibly saved? [Use GET](#check-a-job-or-a-lost-http-reply). Use one host with private persistent disk. Serverless storage can vanish after 202. New containers need `--separate-state` and a [verified volume](#create-and-verify-a-new-queue). Preserve pre-0.22.0 queues without this handler. Save this deny-all stub as `job-route.mjs` or `.mts` beside `first-job/`.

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

- Store owner, validated JSON bytes and globally unique key (e.g. `randomUUID()`) per approved revision. Reuse on repeat approval. Changes need new approval and key.
- `lookup` returns saved bytes as `Uint8Array`. Ignore caller IDs, keys and bytes. Authenticate the same owner every time, including final `"read"` before disclosure. Preserve data and body. See `first-job/route.d.mts`.
- Pass full POST and GET Fetch Requests to `handleJob`. Return its Response. Include headers and body when converting Node requests. `req.user` won’t transfer. Set deadlines and rate limits. Never bundle `first-job/`.
- Run separately. With approval for all pending work, [serve](#keep-a-worker-running-across-app-restarts) with a deadline above measured runtime.

### Check a job or a lost HTTP reply

Save with one empty POST. After a lost reply or POST 503, GET the same revision as that owner. GET never saves or runs work. Never POST to check. A POST body gives 400, unsupported methods 405.
- `202 pending` — Saved. Worker may be offline. Repeat GET only until deadline.
- `200 succeeded` — Verify only authorized fields in `result`.
- `404 not_found` — Denied. Reveals no status. Revocation preserves work.
- `409 conflict` — Changed input or job. Stop. Never replace the key.
- `503 unknown` — Missing job, failed callback or changed approval. On GET stop and [verify key and bytes](#check-a-saved-result-from-nodejs) on the original disk.

### Try a request before wiring up the app

With approval [try the forecast](https://github.com/primitivesystemsdev/examples/blob/74208ece25f3e0a95ba1d68f6d0461596365be5c/examples/first-worker-package/README.md#return-202-for-your-own-function) in a fresh folder with a synthetic account. Save once, reopen and read (202). After checked pickup require 200 and 623 stockouts in 10,000 trials. Switch accounts mid-request. No old result should appear. Refresh only reads.

## Keep the queue when a container is replaced

Replacing a container can lose SQLite. Ask before Docker, downloads or Compose edits. Never delete volumes or run `docker compose down -v`. Rendered config may expose secrets.

### Check for saved jobs first

Saved jobs or unsure? Keep the container. Check `first-job/job.json`. Run `summary` there. On 0.8.1 or earlier use `pending` and `status` with saved IDs.
- **Default queue** (no `state`). Pause submissions, drain and read results in place. Keep container, mount, files and worker for old IDs. Never copy SQLite, edit `job.json` or mount over `first-job/` to convert.
- **Separate** (`"state": "separate"`). Skip setup and preparation. Use the table.
- **No jobs**. Start fresh. Never replay old IDs.

### Create and verify a new queue

New function or invoice workers support `--separate-state`. CSV has its own database.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --init --example --separate-state &&
(cd ./invoice-worker && pwd -P)
```

Build in the printed invoice folder. For functions use `--init --from ./src/report.ts#buildReport --separate-state`. For another worker insert `--name v2` before the last flag. Use `first-job-v2` throughout and a new volume. [Check imports](#check-the-input-and-preview-the-result) inside the worker container before saving.
1. Review code and `job.json`. Exclude `**/*.sqlite*` from builds.
2. On one host mount the same private local volume at `first-job/state/` in both containers. Both need write access there and read access to code. Isolate volumes per worker and environment.
3. Verify both volumes match and both `/proc/self/mountinfo` files list the absolute `state` path as a mount point. Renaming a Compose project can select an empty volume. Workers cannot detect missing mounts.
4. In the worker container run `node first-job/worker.mjs summary`.

| Output | Action |
| --- | --- |
| Counts and `status` finds a known ID | Saved. Never prepare. |
| Counts but known ID or expected work missing | Stop. Restore original volume. |
| `No prepared queue in state/` | New, wrong or missing volume. Prepare only if step 3 passed and no jobs were ever saved. Otherwise restore the original. |
| `belongs to another job definition` or `Queue name changed` | Restore original volume, code and worker name. |
| `The entry file changed` from `work-next` | Restore reviewed code even if `summary` passes. |
| Other error | Stop. Never prepare or delete files. |

Verified new queue only. Run once manually, never during builds, startup or restart.

```sh
node first-job/worker.mjs prepare-state
```

Require `{"status":"prepared"}`. Queue already exists? Use the table.

### Test one replacement

Use only the new invoice queue with all workers stopped. With permission to save, run this in the app container and require `pending`.

```sh
node first-job/worker.mjs request demo-1 < sample.json
```

Developer replaces only the worker container. Keep code, volume and project name. Skip preparation. Check inside the replacement.

```sh
node first-job/worker.mjs summary &&
node first-job/worker.mjs confirm demo-1 < sample.json
```

Require pickup approval, one pending job and `{"id":"demo-1","status":"pending"}`. Conflict exits 0. On mismatch stop and inspect mount.

```sh
node first-job/worker.mjs work-checked demo-1 < sample.json &&
node first-job/worker.mjs result-checked demo-1 < sample.json
```

Require `succeeded` and `{"count":3,"total":250}`. On failure stop and use the table. Never prepare to recover.

## Create the worker only when requested

With approval start outside workspaces in an empty private folder. Keep partial files.
```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --init &&
cd ./first-export &&
node --test worker.test.mjs &&
node worker.mjs request november 2026-11
```
Expect `pending`. Lost reply? Check below.

### Check the monthly CSV

In the original folder run `node worker.mjs status november`. Match ID and month (`2026-11`) or stop. Older workers can miss partial restores. Also check read-only. Use your ID and month throughout.
```sh
node --input-type=module <<'JS'
import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync("first-export.sqlite", { readOnly: true });
console.log(db.prepare(`SELECT count(rows)+count(bytes)+count(sha256)+count(csv) AS fields
  FROM exports WHERE id=? GROUP BY id`).get("november"));
JS
```
- `fields: 4` and `succeeded` → check the file (demo: 100,000 rows, 2,377,880 bytes).
- `fields: 0`, `pending` and idle → ask to run `node worker.mjs work november` and recheck.
- Otherwise stop. Keep all files. Repeat both reads on the original or a consistent backup.

**Save attempted?** Use the original file. Require `verified` (matches saved bytes, 0.39.0+) or stop.
```sh
node save-csv.mjs --check november 2026-11 november.csv
```
**First save?** Ask before writing a new file. Run `node save-csv.mjs november 2026-11 november.csv` and check above.

Change `buildExport` in `first-export/worker.mjs`. Keep one line per row after the header, conditional saves and immutable inputs per ID. Old IDs return old files. Test concurrent pickup, lost replies and conflicts. Web apps need durable dispatch and owner checks on submit, status and download. Handle side effects separately.

## Optional TypeScript comparison

If work outlives the host, compare `jobs/csv-export.ts` on Node 24.24+ within 24.x. With approval run `npm install --workspaces=false --ignore-scripts --save-exact @primitivesystemsdev/sdk@0.2.2` in the fresh starter, then `node --test verify-job.mjs`. It checks CSV streaming, manifest and cancellation offline. Hosted input is a month. No DB or external API access. Ask separately for deployment, credentials and spending.
