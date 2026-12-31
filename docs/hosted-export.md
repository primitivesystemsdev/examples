# Verify a hosted CSV after a worker crash

**Did you already try to start an export?** Keep the original request. [Check a browser run](#keep-the-csv-or-recover-a-lost-reply) or [recover a CLI or API run](#recover-a-command-line-or-api-request). Starting again can create another job.

The worker saves 200 rows, then crashes before it can acknowledge the write. Does the retry leave a second copy?

1. **Try it locally.** [Export the rows with Node](#export-200-rows-offline), [use Python](../python/README.md#compare-two-csv-retries-with-python) or [compare two retry policies in your browser](https://primitivesystemsdev.github.io/examples/retry/). A stable request ID leaves one write. Changing the ID can leave two.
2. **Check one hosted retry.** With approval, run the free sample [in your browser](#run-one-hosted-export-in-your-browser) or [from the command line](#start-a-new-hosted-trial). Look for exits 42 and 0 and one confirmed write. The sample always uses synthetic data. No signup or project key required.
3. **Try a different calculation.** Count totals over 1,000 on your machine. Use [the saved CSV](#check-all-200-rows-and-stage-your-own-calculation-offline) or [regenerate the fixed totals from your CLI receipt](#use-the-fixed-totals-without-a-csv).

**Already have a report?** Skip the trial. [Check your function locally](../examples/first-worker-package/README.md#try-your-function-before-choosing-a-queue) or [try up to 20 totals offline](#try-your-own-totals-offline). If your TypeScript calculation runs on its own with a small input and a result within 64 KiB, [compare the answer locally](#check-your-report-without-a-hosted-job) before paying for a Primitive run. Keep live database reads and large files in your app.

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

**With the [Python client](../python/README.md#verify-a-free-hosted-export-from-python) or npm command**, decide before launch whether to [save the CSV](#try-the-export-without-cloning-the-repo). Once cleanup runs, a receipt can’t reopen the hosted file.

Already launched the sample? If the reply is missing, cleanup is incomplete or you’re unsure what happened, stop. Another launch can start a second job.

1. Let the original process finish cleanup if it’s still running.
2. Keep any JSON receipt. It tells you whether the hosted check passed.
3. Check the exit status and stderr from that launch. Only [open the CSV after a confirmed save](#try-the-export-without-cloning-the-repo). A file with the right name could belong to another process. If confirmation is missing, leave the file alone and report what’s still unknown.

**Did cleanup hit HTTP 429?** Keep the whole error from stderr. If you see HTTP 503 first, a request failed before cleanup hit the limit. If it verified all 200 rows first, the client had the CSV in memory. Neither outcome confirms a saved file.

First Worker 0.67.0, the [Python download](../python/README.md#compare-two-csv-retries-with-python) and the [source client](../examples/hosted-export.mjs) report the last check even when there was no progress display.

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

**Only have the CSV?** For the default 200 rows on macOS or Linux with `shasum`, run `shasum -a 256 "report.csv"` in the download folder, using the actual filename. Expect `276d2b32265d750026b009ccb6ae35e79b2d5d275381799a22b6e488c1182179`. This checks the sample bytes alone. [Check the same file in your browser and download a TypeScript report with its input](https://primitivesystemsdev.github.io/examples/retry/#sample).

**Only have the JSON?** You can still inspect the ledger. It can’t restore a missing CSV. Don’t launch again to check.

## Try the export without cloning the repo

**Already tried the export?** [Check that attempt first](#keep-the-csv-or-recover-a-lost-reply). For an HTTP 429, stop submitting. [Make a separate local copy of the same 200 rows](#export-200-rows-offline) if you still need them.

**Trying your own report?** The CLI’s free sample uses 200 synthetic rows.
It can’t run your code or pick up the local November export. [Check your
function locally](#check-your-report-without-a-hosted-job) and skip the trial.

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x with npm 11. Start in an empty private folder.

### Export 200 rows offline

With permission to install, run this command. Add `--offline` just after `npx` to use only npm’s cache.
To keep the CSV, get permission to write a new file first. On macOS or Linux with local hard links,
append `--save-csv local-200.csv`. Use a different name from your hosted download.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.82.1 --local-sample
```

The first worker saves the CSV and exits with 42. The retry exits with 0.
Check for exit code 0 from the CLI, `"hosted":false`, `"writes":1` and `"bytes":1593`.
If you saved the file, check for the save confirmation too. The last line is `200,2000`.
This proves a local SQLite retry. It can’t establish whether the hosted service received a request.

**Want both retry policies?** Skip this if you just ran it. npm can download [first-worker 0.82.1](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.82.1). To use only the cache, add `--offline` after `npx`. `ENOTCACHED` means npm needs a download. This check never contacts Primitive.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.1 --json
```

Expect exit code 0 and `"exercise":"first-worker"`. The `same` case has one record and `changed` has two. This verifies only the local retry.

### Start a new hosted trial

**Get the owner's explicit approval** for one real job on shared capacity. If you want the CSV, get approval to save a file too. The next command starts the job without a confirmation prompt. `--yes` only accepts npm's install prompt. Without approval, stop here and report the local result.

Review [the command](../examples/first-worker.mjs) and [the client](../examples/hosted-export.mjs). The client opens a trial with `{}` and submits `{"input":{"rows":200}}` under a random request key. It sends that submission twice on purpose to check that both receipts name the same run. The hosted worker creates the CSV. The sample sends no project files, project credentials or local export. The client rejects redirects.

Choose one client. Turn off automatic retries in your script, CI or agent. Approval covers one launch.

**Want the CSV?** Append `--save-csv report.csv` to the command below. Otherwise you get only the receipt. You can’t download the CSV after cleanup.

Saving requires macOS or Linux with local hard links. Use a new `.csv` filename without a path, up to 128 characters. Start with an ASCII letter or digit and use only ASCII letters, digits, `.`, `-` and `_`. Version 0.82.1 checks the name and tests a hard link before opening the trial. With 0.33.0 the first link attempt comes after cleanup.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.1 --run-free-sample
```

**`No request was sent.`** The CLI stopped before contacting Primitive on this attempt. For a save error, check the filename and folder. [Any earlier attempt still needs its own check](#keep-the-csv-or-recover-a-lost-reply).

Keep the terminal open and let cleanup finish. The client can pause for up to 100 intervals of five seconds while polling, plus time for network requests. Each request has a 15-second limit. Progress appears only when stderr is a terminal. The final JSON goes to stdout.

Three earlier checks took [about 86](#verify-the-retry-with-the-published-cli), [107](#observed-on-december-18-2026) and [165 seconds](#repeat-check-on-december-19-2026-utc) to verify the file. The published CLI run among them used [0.8.1](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.8.1). These timings don’t cover 0.82.1.

If the JSON includes `"backend": "fixture"`, report a simulation only. A fixture can also return all the fields below.

A hosted success needs these fields in the JSON. Without `--save-csv`, it also needs exit code 0.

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

Open the file locally.

```sh
head -n 2 report.csv
```

The first two lines are `id,total` and `1,10`. [Check all 200 synthetic rows and stage your own calculation offline](#check-all-200-rows-and-stage-your-own-calculation-offline).

If the save goes wrong, keep what you have and don’t launch again.

- **A successful hosted receipt with a save error** means the service completed its check but the CLI couldn’t save the file. If another file took the name at the last moment, the CLI leaves that file unchanged.
- **Broken stdout** can lose the JSON and still leave a saved CSV. Even with the save message, leave the file alone if the exit code was nonzero.
- **An abrupt interruption** may leave a `.save-csv-*.tmp` file. Don’t treat it as a verified CSV.

**Missing JSON?** Stop and [read the final error](#recover-a-command-line-or-api-request). `No request was sent.` means the CLI stopped locally. `The client sent no job request.` means it tried to open a trial but stopped before the job. If the first receipt is missing, the job may have started.

- **HTTP 429** means a request or capacity limit. Follow [the 429 steps](#what-if-the-free-trial-returns-http-429).
- **A timeout or lost reply** leaves the outcome unknown. The service may have accepted the job. Leave the request alone.
- **A killed process** may lose the token before requesting deletion. The CLI never stores the token. The CSV also stays in memory unless you chose to save it.

On failure, check stderr. If a trial started and the client could not confirm token revocation, report cleanup as unconfirmed. Unclaimed access expires within one hour.

If you prefer [Python 3.11+](../python/README.md#verify-a-free-hosted-export-from-python), the standard library client can run the same hosted exercise. With `--check-local` it checks only the SQLite writes on your machine. From a checkout, `node examples/hosted-export.mjs` prints the [source client’s](../examples/hosted-export.mjs) instructions without contacting the service. The source client doesn’t accept `--save-csv`. A hosted launch from either client starts its own trial, so use one only in place of the npm command.

For repeated tests use `node --test examples/hosted-export.test.mjs` or `python3 -B python/test_free_export.py` from the repo root. Both simulate the service offline.

## Use the fixed totals without a CSV

The npm and Python clients print a receipt but don’t save it. If the command exited 0 without `--save-csv`, save **the complete JSON from that launch’s stdout** as a new `receipt.json` in a private folder before closing the terminal. The excerpt above omits required fields. If you lost the reply or cleanup is uncertain, [stop and check the original attempt](#recover-a-command-line-or-api-request). Don’t launch again. If you have a confirmed CSV, [check the file itself](#check-all-200-rows-and-stage-your-own-calculation-offline).

Use Bash or Zsh on macOS or Linux with Node 24.24+ on 24.x or 26.15.1+ on 26.x. Review [sample-totals.mjs](../examples/sample-totals.mjs) and [check-job-input.mjs](../examples/check-job-input.mjs). Use the checkout’s `examples/` folder or save both scripts side by side. The older `sample-totals-f9f7a805` ZIP requires a CSV.

From the folder with your saved `receipt.json`, set `examples` to the absolute path of the folder with both scripts. This check runs offline.

```sh
examples="/absolute/path/to/checkout/examples"
totals=$(node "$examples/sample-totals.mjs" --sample-from-receipt receipt.json)
```

Expect exit 0 and `Synthetic totals only, receipt fields match. No CSV checked.` on stderr. A fixture is labeled separately. Stop on error.

The script generates the same 200 totals for every matching receipt and checks the fixed sample’s byte count and SHA-256 against the JSON. It can’t authenticate the receipt, identify your run or restore a file. [Count the totals over 1,000](#how-many-totals-exceed-1000) in this shell. If you restart before saving `sample.json`, repeat only the local check above.

## Check all 200 rows and stage your own calculation offline

**Browser download?** [Check the saved evidence](#check-a-browser-download-after-expiry) first if you have it. For the default 200 rows, [turn the CSV into `sample.json` and `report.mts` in your browser](https://primitivesystemsdev.github.io/examples/retry/#sample). The page checks every byte locally. Run the Node command it shows, then [try it on a local worker](#how-many-totals-exceed-1000).

To check a browser download in the terminal instead, use the CSV alone. Omit `receipt.json` from either command below. The browser’s `evidence.json` and `trial.json` use a different format. Replace `report.csv` throughout with the actual filename in quotes, for example `"report (1).csv"`. For other row counts, stick with the inspector.

**First-worker (including 0.33.0) or the [Python client](../python/README.md#verify-a-free-hosted-export-from-python)?** Only open the CSV if that launch exited 0 and printed `Saved the verified CSV in the current directory.` If you kept the JSON from stdout, save it beside the CSV as `receipt.json` in your private folder. Skip the receipt if you lost it. Never launch another job to recreate it.

Use Bash or Zsh on macOS or Linux and Node 24.24+ on 24.x or 26.15.1+ on 26.x. The [14 KB ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/sample-totals-f9f7a805) contains [sample-totals.mjs](https://github.com/primitivesystemsdev/examples/blob/f9f7a8051447f2009099c687ba75c93fd939e269/examples/sample-totals.mjs) and [check-job-input.mjs](https://github.com/primitivesystemsdev/examples/blob/f9f7a8051447f2009099c687ba75c93fd939e269/examples/check-job-input.mjs) side by side. Read both, then choose one way to run them. If you only kept the confirmed CSV, omit `receipt.json`. Stop on any error.

**Without a checkout**, open a terminal in the private folder that holds the confirmed `report.csv`. You need `curl`, `shasum` and `unzip`. This block downloads one ZIP from GitHub into a new `check/` folder and unpacks it only if the checksum matches.

```sh
test -f report.csv && mkdir -m 700 check && (
  cd ./check &&
  curl -qfsSL --proto '=https' --proto-redir '=https' -o sample-totals.zip https://github.com/primitivesystemsdev/examples/releases/download/sample-totals-f9f7a805/sample-totals.zip &&
  printf '%s  %s\n' 'e84ada866bb63a5dc89f732224569002ea2867abcfb0c2497dd6ea1a38797c46' sample-totals.zip | shasum -a 256 -c - &&
  unzip -n sample-totals.zip
)
```

Expect `sample-totals.zip: OK` before the list of unpacked files. The download sends no CSV, receipt or job.

If `check/` already exists, the block stops and leaves it unchanged. Reuse that folder only if you saw the `OK` line and `unzip` finished without an error. After any failure, run nothing from `check/`. Copy `report.csv` and any receipt to a new private folder and start this step there.

Stay in the folder with `report.csv` and run the check. The ZIP’s README uses the same command.

```sh
totals=$(node check/sample-totals/sample-totals.mjs report.csv receipt.json)
```

**With a reviewed checkout**, this whole section can run offline. Start in the same private folder and set `examples` to the absolute path of the checkout’s `examples/` folder.

```sh
examples=/absolute/path/to/checkout/examples
totals=$(node "$examples/sample-totals.mjs" report.csv receipt.json)
```

Expect `200 sample rows match, 1593 bytes, receipt fields match.` on stderr. Without a receipt, the line ends with `no receipt checked.` The shell keeps the JSON array from stdout in `totals` until you close the terminal. To get it back in a new one, return to the private folder and repeat your check command. It only reads the files. The checker labels test fixtures separately. It compares every byte with the fixed sample and checks the receipt fields, including the CSV’s SHA-256. All runs produce identical bytes. A match can’t establish which run made them or prove deletion.

### How many totals exceed 1,000?

The next commands create the completed local request that staging needs. Use the 200 sample totals as input. Keep a calculation this small inline in a real app.

**Downloaded `sample.json` and `report.mts`?** Start in the private `calculation/` folder with both files. Use Bash or Zsh on macOS or Linux with Node 24.24+ on 24.x or 26.15.1+ on 26.x. Define `run_totals_worker` below, then [use the two files](#use-the-two-files) without recreating them. With a checkout, set `examples` to the absolute path of its `examples/` folder first.

If you checked the CSV or receipt in the terminal, stay in the shell and folder with `totals` set. Choose one block to define `run_totals_worker`, a short name for the setup commands below. Nothing is installed globally.

**Without a checkout**, npm 11 can download 0.82.1 without asking. Later calls may contact npm again. Your code and input stay on your machine. To use only the cache, add `--offline` after `npx`.

```sh
run_totals_worker() {
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.1 "$@"
}
```

**With a checkout**, call the local file. This uses no npm or network. You can also set `cli` to the absolute path of `examples/first-worker.mjs` in an installed copy of `@primitivesystemsdev/first-worker@0.82.1`.

```sh
cli="$examples/first-worker.mjs"
run_totals_worker() {
  node "$cli" "$@"
}
```

Keep `--run-free-sample` out of these local commands. For an existing calculation, keep the original generated worker and CLI version.

**In a new terminal**, define `run_totals_worker` again. For a checkout, set `examples` first. Then `cd` to the absolute path of `calculation/` and continue from the step you reached. You no longer need `totals` once `sample.json` holds the array.

#### Make the files in the terminal

Already have both downloads? [Use the two files](#use-the-two-files).

If you already tried saving a local request, reopen the original `calculation/` directory and check the path and disk. Skip to `confirm` below. For a new one, stay in the same shell on private, persistent local disk.

```sh
: "${totals:?Run the 200-row check in this shell first}" &&
mkdir -m 700 calculation && cd ./calculation &&
printf '%s\n' "$totals" > sample.json && pwd -P
```

Keep the printed path for a new terminal. If `calculation/` already exists, `mkdir` stops and leaves it unchanged. Check what it holds before you continue there.

Save this as `report.mts` in `calculation/`. To try your own logic, replace the body with a pure calculation before setup. Keep it in one file with no imports.

```ts
export function summarize(totals: number[]) {
  const large = totals.filter(n => n > 1000);
  return { count: large.length, total: large.reduce((sum, n) => sum + n, 0) };
}
```

#### Use the two files

Already tried saving a request? In the original folder, skip to `confirm` below.

For a new calculation, check the sample before creating a queue. This reads
stdin without loading your function or contacting Primitive.

```sh
run_totals_worker --check-stage-input < sample.json
```

Expect `"ok":true` and `"inputEnvelope":"items"` for the 200 totals.
Keep the array as it is. Staging adds the wrapper. If a row differs in type,
the error points to its position, counting from 1. Check the source data
before changing the input. This check covers only the input.

Create the worker once on private, persistent local disk.

```sh
run_totals_worker --init --from './report.mts#summarize'
```

Review `first-job/job.json` and your code. It runs with your permissions. Check the module and save once.

```sh
node first-job/worker.mjs check-module &&
node first-job/worker.mjs request demo-1 < sample.json
```

Missed the reply? Run `node first-job/worker.mjs confirm demo-1 < sample.json`. Stop on `conflict` even with exit code 0, or on an unknown status. For `pending` with no other worker running, run the first command. After `succeeded`, read the result with the second.

```sh
node first-job/worker.mjs work-checked demo-1 < sample.json
```

```sh
node first-job/worker.mjs result-checked demo-1 < sample.json
```

Expect `{"count":100,"total":150500}` for this example. Stage the calculation using the unchanged input. To stage again later, replace `review` with an unused name in each command.

```sh
run_totals_worker --stage-job demo-1 measure review < sample.json &&
cat review/jobs/*
```

**Read all three files.** The staged job expects the array under `items`. If you trust the code, compare using the original array, including its newline.

```sh
run_totals_worker --compare-job review < sample.json
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. This [comparison](../examples/bring-a-job/README.md) checks one input locally. It uploads nothing and starts no trial.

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
npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.1 --init --example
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

Preview without saving. Check the count and total against the selected rows.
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
no active worker, finish only this request.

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
If npm doesn’t have First Worker 0.82.1 cached, remove `--offline` only
with permission to download it.

```sh
npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.1 --try-function './src/report.ts#buildReport' < sample.json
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

If you came from npm, [run the 200-row export offline](#export-200-rows-offline). It can’t confirm a hosted run. If you have a checkout, you can also test how the client handles a limit. Run these commands from the repository root.

```sh
node examples/check.mjs
node --test examples/hosted-export.test.mjs
```

- **SQLite experiment** — A worker commits and crashes. Its retry produces one write with a stable key and two with a changed key. Both files have 100,000 data rows and the same hash.
- **Simulated API** — The client stops on a 429 during admission or submission. It also distinguishes a failed status check from a verified download when deletion hits a limit.

Record the two outcomes separately. For example, “The local retry wrote once with the same key. The hosted sample returned 503 on a status check and 429 on cleanup. I could not confirm the result or token revocation.”

## Observed on December 18, 2026

These measurements describe one public trial of the hosted export. The elapsed time includes the replay, provisioning, polling, retry and download checks. The service's queue and execution counters cover narrower intervals. Attempt one had no measured execution duration.

| Check | Observed |
| --- | --- |
| Same request and key | Same run ID and creation time |
| Exit codes | 42, then 0 |
| Committed writes | 1 |
| Unique data rows | 200 |
| Private file | 1,593 bytes |
| SHA-256 | `276d2b32265d750026b009ccb6ae35e79b2d5d275381799a22b6e488c1182179` |
| Anonymous download | HTTP 401 |
| Elapsed to verified download | 106.604 seconds |
| Reported queue / execution | 36 ms / 210 ms |
| Customer charge | $0 |
| Cleanup | Deletion requested and token revoked |

## Repeat check on December 19, 2026 UTC

A [second check using the same client](https://github.com/primitivesystemsdev/examples/blob/953181090600393f4a9693dc66026fa6ebf7ae80/examples/hosted-export.mjs) started at 00:00:16 UTC. Replaying the submission returned the same run. The first attempt exited 42 and the retry exited 0. There was one confirmed write. All 200 rows, the byte count and the SHA-256 matched the table above. Anonymous access returned 401. The trial reported $0, and the client requested deletion and verified token revocation.

The client measured 164.729 seconds to verify the download. The service reported 67 ms in queue and 210 ms of execution. The [100,000-row starter test](../saas-starter/README.md) uses a simulated Jobs API and exercises application restarts and authorization separately.

## Verify the retry with the published CLI

At 00:39 UTC on December 24, 2026, we ran the free sample from the
[published 0.8.1 package](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.8.1)
with Node 24.24.0. The first attempt exited 42 and the next exited 0. Replaying
the submission returned the same run ID and creation time. The job wrote
one CSV. Its row count (200), size (1,593 bytes) and SHA-256 matched the
December 18 check.

The client took 85.981 seconds to verify the file. The service reported
107 ms in the queue and 191 ms of execution. The client clock includes
time spent waiting for the worker to start and retry, polling and downloading.
Use the client clock when deciding how long a person might wait. This is one
sample on shared capacity.

The job reported a $0 customer charge. The anonymous download returned 401.
The client requested deletion and confirmed token revocation.

For the opposite end of the request, [see a real NGINX 504 before the caller
gets a receipt](../examples/invoice-http/gateway-timeout.md#try-a-real-nginx-timeout).
That check runs locally and needs no account.

## From a Python retry to one hosted export

On December 25, 2026 at 06:32 UTC we downloaded the [Python client](https://github.com/primitivesystemsdev/examples/blob/76c6b30d1f4e8ce6494d4a943fd79871ecd3b465/python/free_export.py) and ran it with Python 3.14.5. [Try the two checks](../python/README.md#compare-two-csv-retries-with-python) with Python 3.11 or later.

| What we checked | What we saw |
| --- | --- |
| SQLite after losing the reply | One export with the same request ID, two with a new ID |
| Hosted submission sent twice with one ID | Both replies identified the same run |
| Worker exits | 42 after the write, then 0 on retry |
| Saved file | One confirmed write. All 200 rows and 1,593 bytes matched the local file |
| Access and cleanup | Anonymous download returned 401. The client requested deletion and confirmed token revocation |
| Trial charge | $0 |

Both files had SHA-256 `276d2b32265d750026b009ccb6ae35e79b2d5d275381799a22b6e488c1182179`.

**The caller waited 81.044 seconds** through file verification. The service reported 164 ms in queue and 217 ms of execution. The client timer includes other work such as replaying the submission, waiting for the retry, polling and downloading the file. This single run doesn’t tell us how much time each step took or how long the next job will take. If a person is waiting on the page, give them a way to come back and check the saved request.

## Check the client offline

[Offline tests](../examples/hosted-export.test.mjs) cover the success path, capacity limits, error redaction, a nonzero price, two receipts that disagree, incomplete write evidence, a terminal failure, accidental public access, corrupt bytes and failed revocation. Run them with `node --test examples/hosted-export.test.mjs`. Continuous integration uses these fixtures and never consumes a trial slot.

[How to use a real Next.js app](../nextjs/README.md) · [Limits, pricing and payments](field-guide.md)
