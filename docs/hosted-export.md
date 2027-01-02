# Verify a hosted CSV after a worker crash

A worker saves 200 rows and crashes before it acknowledges the write. The retry should find that write and skip it. How do you know you got one copy?

- **Missing a reply or unsure what ran?** [Check the browser request](#keep-the-csv-or-recover-a-lost-reply) or [read the terminal or API evidence](#recover-a-command-line-or-api-request). Never launch again to recover a file or receipt.
- **Kept the result?** Use the [CSV](#check-all-200-rows-and-stage-your-own-calculation-offline) or [complete CLI receipt](#use-the-fixed-totals-without-a-csv) to try a TypeScript calculation locally. [Browser evidence](#check-a-browser-download-after-expiry) has its own check.
- **Prefer Python and FastAPI?** With the default 200-row CSV or no CSV yet, [check your saved trial or start one locally](../python/own_calculation/README.md#try-the-200-row-csv-in-python-and-fastapi) without Node.
- **Starting fresh?** Simulate a crash [locally](#export-200-rows-offline) or choose one approved hosted job by [browser](#run-one-hosted-export-in-your-browser) or [CLI](#start-a-new-hosted-trial). The preset uses synthetic data and needs no account or key.
- **Have your own report?** Skip the preset. [Check your function](#check-your-report-without-a-hosted-job) or [try up to 20 totals](#try-your-own-totals-offline).

## Check all 200 rows and stage your own calculation offline

**Already started a local job?** Keep the original folder, worker version, disk and input. [Check the saved request](#resume-a-saved-calculation) before any setup. For a missing hosted reply, [check the original attempt](#keep-the-csv-or-recover-a-lost-reply).

For a new calculation, choose the files you have.

- **Browser download.** [Inspect any saved evidence](#check-a-browser-download-after-expiry) separately. Use the default 200-row CSV alone. For other row counts, stay with the inspector.
- **npm or [Python](../python/README.md#verify-a-free-hosted-export-from-python) export.** Even on First Worker 0.33.0, require exit 0 and `Saved the verified CSV in the current directory.` before opening the CSV. Include the full JSON from that launch’s stdout as `receipt.json` if you kept it. [Only a receipt?](#use-the-fixed-totals-without-a-csv)
- **Local sample.** Use the CSV alone after a confirmed save.

Local summaries and browser `evidence.json` or `trial.json` aren’t CLI receipts.

With permission to write, copy just those files to a new private `calculation/` folder outside your app. Open Bash or Zsh there on macOS or Linux. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. Keep the path from `pwd -P`.

**Choose one command.** Stop on failure or an interrupted redirect. Leave partial files alone and [check where you stopped](#make-the-files-in-the-terminal). With download approval, npm 11 can fetch First Worker 0.93.0. Add `--offline` after `npx` for cache only, or [use a reviewed checkout](#without-npm). The checks run locally and send no job. Use the actual filename in quotes, such as `"report (1).csv"`.

**CSV alone**

```sh
(set -C && npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.93.0 --sample-totals "report.csv" > sample.json)
```

**CSV and complete receipt**

```sh
(set -C && npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.93.0 --sample-totals "report.csv" receipt.json > sample.json)
```

Require exit 0 and `200 sample rows match, 1593 bytes,` followed by `no receipt checked.` or `receipt fields match.` respectively. The checker compares every byte and, if supplied, the receipt fields including SHA-256. A match can’t authenticate the receipt, identify the run, count writes or prove deletion. A fixture is a simulation. [Try the TypeScript calculation](#how-many-totals-exceed-1000).

## Use the fixed totals without a CSV

Use the complete JSON from a successful npm or Python sample. Require exit 0. If you used `--save-csv`, also require the save confirmation and [check the CSV itself](#check-all-200-rows-and-stage-your-own-calculation-offline) if you still have it. If the reply is lost or cleanup uncertain, [stop and check that launch](#recover-a-command-line-or-api-request). Never run another trial to recover output.

With write approval, save the full stdout JSON as a new `receipt.json` in an empty private `calculation/` folder outside the app. The client doesn’t save it for you. The [excerpt](#start-a-new-hosted-trial) omits required fields.

From that folder, use Bash or Zsh on macOS or Linux, Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Get permission to download 0.93.0 or add `--offline` after `npx` for cache only. [A reviewed checkout works too](#without-npm). Stop if the redirect [fails or gets interrupted](#make-the-files-in-the-terminal).

```sh
(set -C && npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.93.0 --sample-from-receipt receipt.json > sample.json)
```

Require exit 0 and `Synthetic totals only, receipt fields match. No CSV checked.` A fixture is labeled separately. Every matching receipt yields the same 200 synthetic values. The checker compares fields against the fixed sample, including its size and SHA-256. It can’t verify a download, restore a file or authenticate a run. [Try the calculation](#how-many-totals-exceed-1000).

### Without npm

For either check or the temporary worker, replace the entire `npx … @primitivesystemsdev/first-worker@0.93.0` prefix with `node "/absolute/path/to/checkout/examples/first-worker.mjs"` from a reviewed 0.93.0 checkout. Leave `set -C`, the flags, files and redirect in place. This works offline. Review [the CLI](../examples/first-worker.mjs), [sample checker](../examples/sample-totals.mjs), [input parser](../examples/check-job-input.mjs) and [worker code](../examples/try-function.mjs).

The older [14 KB ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/sample-totals-f9f7a805) requires a CSV, with an optional receipt. Verify the archive’s SHA-256 (`e84ada866bb63a5dc89f732224569002ea2867abcfb0c2497dd6ea1a38797c46`) before unpacking into an empty directory. Review both scripts and follow its README. If you kept the array in `totals`, save it once in that shell with `(set -C && printf '%s\n' "${totals:?Check the CSV first}" > sample.json)` after a successful check. In a new shell repeat just the local check if needed. The ZIP doesn’t include First Worker.

Or [check your CSV in the browser](https://primitivesystemsdev.github.io/examples/retry/#sample) and download `sample.json` and `report.mts` together. **Use synthetic totals** generates the same input without checking a download. Its `sample-200.csv` is a local file. Keep it separate from hosted evidence.

### How many totals exceed 1,000?

**Returning to the terminal?** Reopen the original private `calculation/` folder and verify `pwd -P` and the disk. If `first-job/` exists or a save may have started, [check the original request](#resume-a-saved-calculation). Skip setup. If you downloaded both files from the [browser example](https://primitivesystemsdev.github.io/examples/retry/#sample), [use those two files](#use-the-two-files) directly.

#### Make the files in the terminal

A successful check saves the 200 numbers from 10 to 2,000 in `sample.json`. Keep it unchanged across shells. `set -C` protects existing files. A failed or interrupted redirect can leave empty or partial output. **If success is uncertain**, leave the file alone. If you haven’t started a worker, repeat only the local input check in a new private folder with the original confirmed files.

Save this as a new `report.mts` beside `sample.json`. For your own calculation, change the body before setup. Keep it pure and self-contained.

```ts
export function summarize(totals: number[]) {
  const large = totals.filter(n => n > 1000);
  return { count: large.length, total: large.reduce((sum, n) => sum + n, 0) };
}
```

#### Use the two files

Review both files. With permission to run the code locally, try it in a temporary worker. It runs with your permissions and discards its queue. Use Bash or Zsh on macOS or Linux, Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. If npm lacks the package, remove `--offline` only with download approval. The same [offline checkout substitution](#without-npm) works here.

```sh
npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.93.0 --try-function './report.mts#summarize' --run-trusted < sample.json
```

Expect `"mode":"temporary"` and `"result":{"count":100,"total":150500}`. Keep a sum this small inline. No upload, account or persistent queue is needed.

**Want a slower report to survive a restart?** Only for a new job with approval and private persistent storage, [save a request](../examples/first-worker-package/README.md#keep-a-result-from-your-own-function) with `./report.mts#summarize` and this same array. [Stage and compare the saved answer locally](../examples/first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app) before considering hosting. Staging adds the `items` wrapper. Keep the original array and newline for comparison.

#### Resume a saved calculation

If you already tried saving `demo-1` here, run this read-only check in the original folder. For a different ID such as `report-1`, substitute it throughout.

```sh
node first-job/worker.mjs confirm demo-1 < sample.json
```

Stop on errors, missing or wrong ID, unknown status or `conflict` even at exit 0. Never repeat setup or submission to check. For `pending` only, with no active worker and approval to run the reviewed code, finish that request.

```sh
node first-job/worker.mjs work-checked demo-1 < sample.json
```

After any lost reply, check again with `confirm`. For `succeeded`, read the saved result.

```sh
node first-job/worker.mjs result-checked demo-1 < sample.json
```

Expect `{"count":100,"total":150500}` for the sample. If staging may have started, keep the original review directory. For `demo-1` staged as `measure` in `review/`, use your original CLI’s `--check-stage demo-1 measure review < sample.json` if supported. Stop on a mismatch or uncertainty. Review all three job files before approving any local comparison.

## Run one hosted export in your browser

**Already tried it or unsure?** [Check the original request](#keep-the-csv-or-recover-a-lost-reply). If you saved both files, [check them locally](#check-a-browser-download-after-expiry).

For a new job, open [Try](https://primitivesystems.dev/try) with first-party cookies enabled. Under **Private trial / Remote**, leave **Synthetic rows** at 200. With approval to use one shared trial slot, choose **Run worker crash** once. Keep the tab open and note the run ID privately. The separate **Browser fixture** can show `one_confirmed` before you start a job.

When your run succeeds, [save both files](#save-both-files). If the reply goes missing, check the same request below. If the trial is full, stop submitting jobs. [Finish the calculation with local rows](#what-if-the-free-trial-returns-http-429).

## Keep the CSV or recover a lost reply

**In the browser**, return to [Try](https://primitivesystems.dev/try) in the original tab. If you closed it, reopen Try in the same browser profile before expiry. First-party cookies may still identify your trial. A new tab may lack the original request key.

- Choose **Check trial again** if shown, **Refresh** for an open trial or **Reload** beside a read error. These controls only check existing work.
- Follow the matching run. If several appear, use **Inspect run** to select the original run ID. If no check is available or you can’t identify your run, stop. An empty page doesn’t prove the request failed.

**Run worker crash** starts a new job. Even **Retry same request** can start a job if the first request never arrived. Use it only with the original row count while the request is valid and you still have approval to start that job.

### Save both files

Wait for `succeeded` on your ID, exits 42 then 0 and `one_confirmed`. Before expiry or deletion, choose **Verify & download** and **Export evidence**. **Bytes match digest** means the browser checked the response. Check your downloads for both `report.csv` and `evidence.json`. To keep all runs, use **Export trial** for `trial.json` and download each CSV separately. Keep the originals private. [Compare them after expiry](#check-a-browser-download-after-expiry).

### Recover a command-line or API request

**Already launched the npm or Python sample?** Stop if the reply is missing or cleanup is uncertain. A new launch can start a second job. The receipt can’t reopen the CSV after cleanup.

1. Let the original process finish cleanup if it’s still running.
2. Keep the entire JSON receipt. For a [successful receipt-only launch](#use-the-fixed-totals-without-a-csv) you can still try the calculation locally.
3. Check the exit status and stderr from that launch. Only [open the CSV after a confirmed save](#check-all-200-rows-and-stage-your-own-calculation-offline). A file with the right name could belong to another process. If confirmation is missing, leave the file alone and report what’s still unknown.

**Did cleanup hit HTTP 429?** Keep the whole error from stderr. If you see HTTP 503 first, a request failed before cleanup hit the limit. If it verified all 200 rows first, the client had the CSV in memory. Neither outcome confirms a saved file.

First Worker 0.67.0 and 0.93.0, the [Python download](../python/README.md#compare-two-csv-retries-with-python) and the [source client](../examples/hosted-export.mjs) report the last check even when there was no progress display.

| What the client printed | What you know |
| --- | --- |
| The client sent no job request | The client tried to open a trial. It stopped before submitting a job. |
| The first receipt is unconfirmed | The service may have accepted the job. |
| could not confirm the replay | The first submission returned a receipt. |
| Both receipts named the same run | The replay matched. Verification stopped before all checks passed. |
| verified one write and all 200 rows before cleanup | The client checked the CSV in memory. Cleanup remains unconfirmed. The client withheld the result. |

The source client may also say **The run reported success** before it can confirm the write count. **Evidence confirmed one write** means the write check passed but CSV verification stopped. In either case, keep stderr and leave any existing file alone.

Older clients may print less detail. If a check is missing, leave it unconfirmed. Never run the sample again to recover a reply.

**In your own API client**, keep the original trial token in memory and send it only to `https://primitivesystems.dev`. Use the run ID from the 202 receipt with `GET /v1/runs/{id}`. If the receipt went missing, use the trial ID with `GET /v1/trials/{id}` and check `runs`. Stop if you lost the token, access expired or the run is ambiguous.

## Check a browser download after expiry

1. Check the original `runId` in your saved JSON. The [local retry inspector](https://primitivesystems.dev/tools/retry-inspector) starts with a built-in example. Use **Open JSON** to load `evidence.json`. If you used **Export trial**, open `trial.json` and select your **Trial run**. The picker shows the last eight characters of each run ID. Stop if you can’t identify yours.
2. Look for **One confirmed write**, complete coverage and no conflict warning. The trace should show **Committed** then **Skipped** for the same record. [What can the ledger prove?](retry-trace.md#can-i-check-a-saved-trial-after-it-expires)
3. Under **Check a saved file**, select the record and use **Choose saved file** to open the original CSV. **File matches** means the size and SHA-256 agree with the saved record. Two runs with the same row count can produce identical bytes. A match can’t authenticate the JSON or tell you which run made the file.

**Only have the CSV?** [Check all 200 default rows locally](#check-all-200-rows-and-stage-your-own-calculation-offline). A matching file alone tells you nothing about the run or write count.

**Only have the JSON?** You can still inspect the ledger. It can’t restore a missing CSV. Don’t launch again to check.

## Try the export without cloning the repo

**Already tried the export?** [Check that attempt first](#recover-a-command-line-or-api-request). Stop submitting on [HTTP 429](#what-if-the-free-trial-returns-http-429). For a completed run use the [saved CSV](#check-all-200-rows-and-stage-your-own-calculation-offline) or [full receipt](#use-the-fixed-totals-without-a-csv).

**Trying your own report?** The CLI’s free sample uses 200 synthetic rows.
It can’t run your code or pick up the local November export. [Check your
function locally](#check-your-report-without-a-hosted-job) and skip the trial.

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x with npm 11. Start in an empty private folder.

### Export 200 rows offline

With permission to install, run this command. Add `--offline` just after `npx` to use only npm’s cache.
To keep the CSV, get permission to write a new file first. On macOS or Linux with local hard links,
append `--save-csv local-200.csv`. Use a different name from your hosted download.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.93.0 --local-sample
```

The first worker saves the CSV and exits with 42. The retry exits with 0.
Check for exit code 0 from the CLI, `"hosted":false`, `"writes":1` and `"bytes":1593`.
If you saved the file, require `Saved the verified offline CSV in the current directory.` before [checking the rows](#check-all-200-rows-and-stage-your-own-calculation-offline). The last line is `200,2000`.
This proves a local SQLite retry. It can’t establish whether the hosted service received a request.

[Compare two retry policies in your browser](https://primitivesystemsdev.github.io/examples/retry/) or [use Python](../python/README.md#compare-two-csv-retries-with-python). Changing the ID can leave a second write.

### Start a new hosted trial

If you’ve already tried or are unsure, [check the original request](#recover-a-command-line-or-api-request). For a new launch, get download permission and **the owner’s explicit approval** for one real job on shared capacity. If you want the CSV, get approval to save a file too. The next command starts the job without a confirmation prompt. `--yes` only accepts npm's install prompt. Without approval, stop here and report the local result.

Review [the command](../examples/first-worker.mjs) and [the client](../examples/hosted-export.mjs). The client opens a trial with `{}` and submits `{"input":{"rows":200}}` under a random request key. It sends that submission twice on purpose to check that both receipts name the same run. The hosted worker creates the CSV. The sample sends no project files, project credentials or local export. The client rejects redirects.

Choose one client. Turn off automatic retries in your script, CI or agent. Approval covers one launch.

**Want the CSV?** Append `--save-csv report.csv` to the command below. Otherwise you get only the receipt. You can’t download the CSV after cleanup.

Saving requires macOS or Linux with local hard links. Use a new `.csv` filename without a path, up to 128 characters. Start with an ASCII letter or digit and use only ASCII letters, digits, `.`, `-` and `_`. Version 0.93.0 checks the name and tests a hard link before opening the trial. With 0.33.0 the first link attempt comes after cleanup.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.93.0 --run-free-sample
```

**`No request was sent.`** The CLI stopped before contacting Primitive on this attempt. For a save error, check the filename and folder. [Any earlier attempt still needs its own check](#keep-the-csv-or-recover-a-lost-reply).

Keep the terminal open and let cleanup finish. The client can pause for up to 100 intervals of five seconds while polling, plus time for network requests. Each request has a 15-second limit. Progress appears only when stderr is a terminal. The final JSON goes to stdout.

Historical checks took [86](#verify-the-retry-with-the-published-cli), [107](#observed-on-december-18-2026) and [165 seconds](#repeat-check-on-december-19-2026-utc) to verify the file. These were earlier clients.

Keep the **full JSON**. This excerpt lists required fields only. `"backend":"fixture"` means a simulation even if they all match. Without `--save-csv`, also require exit 0.

```json
{
  "rows": 200,
  "attempts": [42, 0],
  "replayMatched": true,
  "writes": 1,
  "bytes": 1593,
  "costMicroUsd": 0,
  "deletionRequested": true,
  "tokenRevoked": true
}
```

On success, the client matched every CSV byte, saw an anonymous download refused and got a 401 with the revoked token. The worker exit codes in `attempts`, the write count and the zero cost are the service's own report. Physical deletion happens later.

The output also includes the file's SHA-256, the anonymous HTTP status and timings. It leaves out the CSV, the token and the trial, run and file IDs.

**No `--save-csv`?** [Keep the complete receipt and try the same 200 synthetic totals offline](#use-the-fixed-totals-without-a-csv). Don’t run another export.

**If you chose to save**, the CLI verifies the exact 1,593 bytes, requests deletion and confirms token revocation first. It then prints the hosted receipt as JSON and tries to save the file. The JSON doesn’t confirm the save. Look for exit code 0 and this line on stderr.

```text
Saved the verified CSV in the current directory.
```

[Check all 200 rows and try a TypeScript calculation](#check-all-200-rows-and-stage-your-own-calculation-offline).

If the save goes wrong, keep what you have and don’t launch again.

- **A successful hosted receipt with a save error** means the service completed its check but the CLI couldn’t save the file. If another file took the name at the last moment, the CLI leaves that file unchanged.
- **Broken stdout** can lose the JSON and still leave a saved CSV. Even with the save message, leave the file alone if the exit code was nonzero.
- **An abrupt interruption** may leave a `.save-csv-*.tmp` file. Don’t treat it as a verified CSV.

**Missing JSON?** Stop and [read the final error](#recover-a-command-line-or-api-request). `No request was sent.` means the CLI stopped locally. `The client sent no job request.` means it tried to open a trial but stopped before the job. If the first receipt is missing, the job may have started.

- **HTTP 429** means a request or capacity limit. Follow [the 429 steps](#what-if-the-free-trial-returns-http-429).
- **A timeout or lost reply** leaves the outcome unknown. The service may have accepted the job. Leave the request alone.
- **A killed process** may lose the token before requesting deletion. The CLI never stores the token. The CSV also stays in memory unless you chose to save it.

On failure, check stderr. If a trial started and the client could not confirm token revocation, report cleanup as unconfirmed. Unclaimed access expires within one hour.

For alternatives, [Python 3.11+](../python/README.md#verify-a-free-hosted-export-from-python) offers `--check-local` for SQLite. `node examples/hosted-export.mjs` alone prints [source instructions](../examples/hosted-export.mjs) offline. The source client lacks `--save-csv`. Use **one** client only. Each hosted launch opens its own trial.

## Try your own totals offline

The 200-row checker accepts only the fixed sample. For a separate local job,
take **1–20 approved rows** from your own export. Keep the full dataset in
your app. This example adds invoice amounts in cents. Use a sum this small
to check the handoff, then keep it inline in a real app.

**Already tried saving `totals-1`?** Reopen the original folder on the
same disk and skip to `confirm` below. Never repeat setup to recover a reply.

Start in an empty private folder on persistent disk with Bash or Zsh,
Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Stop on any error.
If npm needs the package, remove `--offline` only with download permission,
before bringing in any rows. No command here contacts Primitive.

```sh
npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.93.0 --init --example
```

Skip the printed `demo-1` steps. Review `invoice-worker/report.mts` and
`invoice-worker/first-job/job.json`. Leave `sample.json` untouched.
Beside `invoice-worker/`, save a new `mini.csv` like this. Use unique
positive numeric IDs and whole nonnegative cents, up to nine digits each.
Use plain unquoted fields with no padding.

```csv
id,total
7,50
12,90
16,90
```

Convert once. Only the amounts in row order go into `amounts.json` and the
worker. `confirm` checks those bytes and the job definition. It cannot
verify IDs or establish that your original export was complete.

```sh
node --input-type=module <<'JS'
import { lstatSync, readFileSync, writeFileSync } from "node:fs";
const file = lstatSync("mini.csv");
if (!file.isFile() || file.size > 1024) throw Error("Use a small regular file.");
const lines = readFileSync("mini.csv", "utf8").split(/\r?\n/);
if (lines.at(-1) === "") lines.pop();
if (lines.shift() !== "id,total" || !lines.length || lines.length > 20)
  throw Error("Expected id,total and 1–20 rows.");
const seen = new Set();
const amounts = lines.map(line => {
  const row = /^([1-9][0-9]{0,8}),(0|[1-9][0-9]{0,8})$/.exec(line);
  if (!row || seen.has(row[1])) throw Error("Check the format and unique IDs.");
  seen.add(row[1]);
  return Number(row[2]);
});
writeFileSync("amounts.json", JSON.stringify(amounts) + "\n", { flag: "wx", mode: 0o600 });
JS
```

With approval to run this code locally, preview without saving. Check the count and total against the selected rows.
The example gives `{"count":3,"total":230}`.

```sh
node invoice-worker/first-job/worker.mjs preview --input-file amounts.json
```

With approval to save that request locally, run once.

```sh
node invoice-worker/first-job/worker.mjs request totals-1 --input-file amounts.json
```

Keep this folder and the exact `amounts.json`. After any lost local reply, check
the original request from here without saving again.

```sh
node invoice-worker/first-job/worker.mjs confirm totals-1 --input-file amounts.json
```

Stop on `conflict` even at exit 0, or any unknown status. For `pending` with
no active worker and approval to run it, finish only this request.

```sh
node invoice-worker/first-job/worker.mjs work-checked totals-1 --input-file amounts.json
```

For `succeeded`, read the saved result and compare it with the preview.

```sh
node invoice-worker/first-job/worker.mjs result-checked totals-1 --input-file amounts.json
```

## Check your report without a hosted job

Already saved a request? Check the original [November export](../examples/first-export/README.md#lost-a-reply)
or [function request](../examples/first-worker-package/README.md#did-my-request-save).
Keep the original folder, ID and input. A new test can’t recover either one.

For a new calculation, run this from your app package with Node 24.24+ on
24.x or 26.15.1+ on 26.x and npm 11. Substitute your relative file and
export name. Put a small synthetic JSON input for that function in `sample.json`.
If npm doesn’t have First Worker 0.93.0 cached, remove `--offline` only
with permission to download it.

```sh
npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.93.0 --try-function './src/report.ts#buildReport' < sample.json
```

Expect `"mode":"review"`, the file digest and input size. This checks the path
and JSON without importing the app, creating a queue or sending a job.
It doesn’t verify the named export. Review the function and its imports before
running code. Keep an existing worker if it meets the deadline.

**Need to keep the file?** A [temporary worker](../examples/first-worker-package/README.md#try-your-function-before-choosing-a-queue)
discards its queue. On one machine with private persistent storage, get approval to
[save and finish `report-1`](../examples/first-worker-package/README.md#create-the-worker)
with synthetic input. Keep the JSON result within 256 KiB. For a CSV string on macOS or Linux,
[save the text and verify it](../examples/first-worker-package/README.md#save-a-text-result-as-a-file)
after success. Redirecting `result-checked` would save JSON quotes and escapes.

**Considering hosting?** For a self-contained TypeScript calculation, [compare the saved answer locally](../examples/first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app).
The hosted comparison requires [non-null inline JSON up to 64 KiB](../examples/bring-a-job/README.md#input-and-result-limits).
Keep live database reads and large files in your app. Hosting your code requires
workspace credit. [Check the estimate](../examples/bring-a-job/README.md#connect-the-app)
and get separate approvals to upload code and spend credit.

## What the client checks

1. `POST /v1/trials` creates a trial. Verify the charge is zero and the trial has capacity. Keep its ID separate from the run ID. Send the token only as a Bearer credential to the same HTTPS origin.
2. Save a fresh `Idempotency-Key` before sending `{"input":{"rows":200}}` to `POST /v1/jobs/worker-crash/runs`. Keep the run ID from the 202 receipt. The client deliberately repeats the request with the same trial, key and body to verify replay. Once you have an ID, recovery only needs reads.
3. A 202 means accepted. Poll `GET /v1/runs/{id}` until the run finishes. Verify the result only if `status` is `succeeded`. The progress percentage may still be zero.
4. Read `GET /v1/runs/{id}/evidence`. The worker commits and exits 42. The retry reuses the same write record and exits 0. Require one confirmed write, complete coverage and no missing evidence.
5. Fetch `/v1/artifacts/{id}/download` with the artifact ID. Check that an anonymous request is denied. Verify the private response against its byte count and SHA-256. Compare the entire fixed CSV, including the heading, IDs 1 through 200 in order, each total equal to ten times its ID and a final LF. For your own data, [check against a trusted source](csv-completeness.md).
6. `DELETE /v1/trials/{id}` requests cleanup using the trial ID. A 401 on a subsequent read confirms the token has stopped working. Physical deletion is asynchronous.

If admission is closed or the run fails, stop. Do not retry with new keys or loop through new trials. Existing access expires within one hour. Use [the service status page](https://primitivesystems.dev/status) and the [API reference](https://primitivesystems.dev/openapi.json).

## What if the free trial returns HTTP 429?

A 429 can mean a request limit or shared capacity. A trial can have runs remaining even when the service returns `Daily reserve exhausted.` on submission. The [trial contract](https://primitivesystems.dev/openapi.json) documents the daily limit. Remaining shared capacity can change between requests.

Stop submitting jobs. With a usable trial token, the client requests deletion. If that request succeeds, it checks for revocation. If cleanup failed, report it as unconfirmed. Do not open another trial, change the key or buy credits to get around a limit.

Need the 200 rows to finish your calculation? Open the [local export](https://primitivesystemsdev.github.io/examples/retry/#sample), select **Use synthetic totals**, then **Download local CSV**. The page builds `sample-200.csv` on your device. Keep it separate from any hosted download. Matching rows can’t confirm a hosted write.

Using Python? [Save the same 200 rows offline](../python/README.md#save-the-200-rows-offline) with the checked script and SQLite. No checkout required.

[Run the export locally with npm](#export-200-rows-offline) or [simulate a 429 in a checkout](#check-the-client-offline). Report results separately. A local write can’t resolve a failed hosted status or cleanup check.

## Observed on December 18, 2026

In this public trial, replay returned the same run ID and creation time. The worker exited 42, then 0. The service reported one write and $0. All 200 rows matched, with 1,593 bytes and SHA-256 `276d2b32265d750026b009ccb6ae35e79b2d5d275381799a22b6e488c1182179`. Anonymous download returned 401. The client requested deletion and confirmed token revocation.

The client waited 106.604 seconds through verification. The service reported 36 ms queued and 210 ms executing. The client clock also includes replay, provisioning, polling, retry and download checks. Use it to judge how long someone waited.

## Repeat check on December 19, 2026 UTC

The [same client](https://github.com/primitivesystemsdev/examples/blob/953181090600393f4a9693dc66026fa6ebf7ae80/examples/hosted-export.mjs) started at 00:00:16 UTC. The replay, exits, single write, CSV, access, charge and cleanup checks matched December 18. Verification took 164.729 seconds, with 67 ms queued and 210 ms executing. The [100,000-row starter](../saas-starter/README.md) uses a simulation.

## Verify the retry with the published CLI

At 00:39 UTC on December 24, 2026, [First Worker 0.8.1](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.8.1) on Node 24.24.0 returned the same run on replay. Exits 42 and 0 left one CSV matching December 18. The service reported $0. Anonymous access returned 401. The client requested deletion and confirmed revocation. Verification took 85.981 seconds, including 107 ms queued and 191 ms executing.

[Try an NGINX 504 before the caller gets a receipt](../examples/invoice-http/gateway-timeout.md#try-a-real-nginx-timeout) locally.

## From a Python retry to one hosted export

On December 25, 2026 at 06:32 UTC the [Python client](https://github.com/primitivesystemsdev/examples/blob/76c6b30d1f4e8ce6494d4a943fd79871ecd3b465/python/free_export.py) on Python 3.14.5 wrote once locally with the same ID and twice with a new one. [Try both checks](../python/README.md#compare-two-csv-retries-with-python).

Hosted replay returned the same run. Exits 42 and 0 left one confirmed write. All 200 rows, 1,593 bytes and SHA-256 matched the local file and December 18. The charge was $0. Anonymous access returned 401. The client requested deletion and verified revocation. Verification took 81.044 seconds, with 164 ms queued and 217 ms executing. Timings vary on shared capacity.

## Check the client offline

[Offline tests](../examples/hosted-export.test.mjs) cover the success path, capacity limits, error redaction, a nonzero price, two receipts that disagree, incomplete write evidence, a terminal failure, accidental public access, corrupt bytes and failed revocation. Run `node --test examples/hosted-export.test.mjs` or `python3 -B python/test_free_export.py` from a reviewed checkout. Continuous integration uses these fixtures and never consumes a trial slot.

[How to use a real Next.js app](../nextjs/README.md) · [Limits, pricing and payments](field-guide.md)
