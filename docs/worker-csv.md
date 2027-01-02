# Finish a monthly CSV after closing the terminal

[Queue October and November](#keep-a-worker-you-can-edit) on one machine. Finish November, [check the total](#check-the-november-total-in-python) and [serve the saved file](#return-a-saved-csv-from-node) while October waits.

Already have an older or restored folder? Stop the app and workers. [Check the original row](#save-a-csv-from-an-older-starter) before pickup. For other jobs, [return to the first worker guide](first-worker.md).

## Keep a worker you can edit

**Returning to an old or restored folder?** Skip setup. Running `--init` can't recover a request, and a new folder starts an empty queue. Stop the app and workers, then [check the original request](#save-a-csv-from-an-older-starter) before running `worker.mjs`.

**Node without npm?** If you already requested November in the ZIP project and haven't restored it from a backup, start at step 2 of `FIRST-WORKER.md` in the original folder. For a new export on macOS or Linux, [download the ZIP and SHA256SUMS](https://github.com/primitivesystemsdev/node-background-worker/releases/tag/first-worker-v1.0.0) and [check the ZIP before extracting it](https://github.com/primitivesystemsdev/node-background-worker/blob/first-worker-v1.0.0/devcontainer-download/README.md#check-and-open-the-project). From `first-worker/`, follow the five terminal steps in `FIRST-WORKER.md`. Once you verify 100,000 rows, skip the npm setup and [return the saved CSV from Node](#return-a-saved-csv-from-node).

Queue two reports, close the terminal and finish November while October stays pending. Start in a private app directory with no `first-export` entry. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Read the [worker](../examples/first-export/worker.mjs) and [tests](../examples/first-export/worker.test.mjs) before running it.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --init &&
cd ./first-export &&
pwd -P &&
node --test --test-name-pattern=work-checked worker.test.mjs &&
node worker.mjs request october 2026-10 &&
node worker.mjs request november 2026-11
```

The installer prints a separate example for one report. Use the two requests above for this walkthrough. Once both say `pending`, close the terminal. Reopen the directory printed by `pwd -P` and run `node worker.mjs status november`. Check for `november`, `2026-11` and `pending`. On macOS or Linux with local hard link support, finish that request and save its CSV.

```sh
node worker.mjs work-checked november 2026-11 &&
node worker.mjs status november &&
node worker.mjs status october &&
node save-csv.mjs november 2026-11 november.csv
```

November should say `succeeded` and October `pending`. Expect `"status":"saved"` with 100,000 rows and 2,377,880 bytes. The save command never replaces an existing file.

**Lost the reply?** If you restored the folder or `node worker.mjs --help` lacks `work-checked`, [follow the older starter steps](#save-a-csv-from-an-older-starter) instead. Otherwise run `node worker.mjs status november` in the same directory. Stop on an error or a different ID or month. If still `pending` with no worker running, repeat `node worker.mjs work-checked november 2026-11`. It checks the month again before pickup or replay. Once `succeeded`, [compare the file with the saved report](../examples/first-export/README.md#did-the-file-save).

```sh
node save-csv.mjs --check november 2026-11 november.csv
```

Expect `"status":"verified"` with the same row and byte counts. Every byte matches the report saved for that ID and month, though this can't tell you who created the file. The check only reads and never runs a job.

- **Missing file.** Run `node save-csv.mjs november 2026-11 november.csv` to save it.
- **Mismatched file.** Leave it alone and save under an unused name such as `november-2.csv`.
- **Any other error.** Stop and check the directory, ID and month. Keep the original database with any `-journal`, `-wal` or `-shm` files and don't submit the request again.

The `--workspaces=false` flag keeps npm in the directory you chose. If your app uses npm or pnpm workspaces, choose a destination outside their package patterns. A matching `first-export/package.json` can make the starter a workspace member on the next install. Run the Node commands directly to leave the parent lockfile alone.

Plain `--init` creates a new `first-export` directory with the worker, CSV saver, tests, optional TypeScript job, private package manifest, README, license and Git ignore file. It refuses an existing destination. The SQLite worker uses Node alone. The optional [TypeScript version](../examples/first-export/README.md#try-the-same-export-as-a-typescript-job) uses the public SDK. If you already ran that job, [compare its selected file with the local export](../examples/first-export/README.md#verify-a-saved-run-against-the-local-csv).

**Changed the worker?** [Compare the November CSV with the TypeScript job offline](../examples/first-export/COMPARE.md). The 0.1.1 starter includes the command.

`node worker.mjs work-next` [takes the oldest pending request](../examples/first-export/README.md#find-a-request-after-the-app-stops). Here it would start October. Don't use it to recover a lost reply. [Save a copy and adapt the calculation](../examples/first-export/README.md) before wiring it into your app.

[Check the November total in Python](#check-the-november-total-in-python) without saving another file. [Return this CSV from a private Node API](#return-a-saved-csv-from-node) using the same queue. Expect 202 for October and 200 for November.

If you save the CSV with a shell redirect, a second `>` can truncate a good file before the job lookup fails. Use `save-csv.mjs` instead. To check a saved file again later, [compare it with its receipt using Python](verify-a-job-output.md). Only have the downloaded sample? [Check every row with Node](verify-a-job-output.md#check-a-download-on-another-machine).

Prefer GitHub? With Git installed, use `npm exec --workspaces=false --ignore-scripts --yes --package=github:primitivesystemsdev/examples#2f4894b5440a258f2326d7d0bb197a72e580633b -- primitive-first-worker --init` for the same starter from source.

Creating a TanStack Start app? [Include the SQLite worker and a read-only status page](../examples/tanstack-worker/README.md). You can test the export before installing app dependencies.

Using Pi? [Load the extension for one session](../examples/pi-first-export/README.md#use-the-pinned-git-extension), then choose `/first-job` from the slash menu to save one input for your function. After reopening Pi, [check the original save](../examples/pi-first-export/README.md#check-the-save-after-reopening-pi) with `/check-first-job`. Run the worker from a fresh terminal only if the request matches and is pending. Choose `/first-export` for the full CSV example with a retry.

### Check the November total in Python

Say the order ledger shows 49,796,904 cents. Does the finished export add up to that? Use Python 3.11+ on macOS or Linux with the [local worker above](#keep-a-worker-you-can-edit). If you already have an export, keep its original directory. Skip setup and pickup.

**Using First Worker 0.1.1 from [Claude Code Templates](https://github.com/davila7/claude-code-templates/blob/d109afee5ee0dd14e17cc3dbd2465531246349d7/cli-tool/components/skills/development/first-node-csv-worker/source.json)?** It came without `save-csv.mjs`. [Read that export from a separate folder](#check-the-original-claude-code-templates-export).

If your private `first-export/` directory already has a trusted `save-csv.mjs` and `node save-csv.mjs --help` lists `--stdout`, read and copy [month_end_total.py](../python/month_end_total.py) beside it.

```sh
python3 -I month_end_total.py november 2026-11 49796904
```

Expect `rows=100000 total_cents=49796904` and exit 0. Try 49796905 instead. The check fails and prints no total on stdout. If the worker's reply went missing, repeat the check with the original amount. It never picks up a job or opens a downloaded CSV. To see whether the request is still pending, run `node worker.mjs status november` in that directory. For an older or restored folder, [use the read-only check](#save-a-csv-from-an-older-starter) instead.

Node checks the saved month, size and SHA-256 before sending any CSV. Python waits for Node to exit successfully. It then checks the unedited starter’s header, account, month and all 100,000 row numbers in order. Both processes hold the CSV in memory. For your own export, adapt those checks and get the expected cents independently. A matching total alone can't tell you that every order is correct.

#### Check the original Claude Code Templates export

Leave the original `first-export/` in place. If you restored it, [check the request](#save-a-csv-from-an-older-starter) first. Use Node 24.24+ on 24.x. In a separate new private folder, review and save the raw [Python checker](../python/month_end_total.py) and [Node reader](https://github.com/primitivesystemsdev/examples/blob/f744523d1db1275dd0eb3f794079d0a5ca63330e/examples/first-export/save-csv.mjs). The checker uses the reader beside it. Only the database comes from `--export-dir`.

Start in the parent of the original `first-export/`. In Bash or Zsh, set `tools` to the absolute path of the separate folder. This example uses `$HOME/november-total`. On Linux you can replace `shasum -a 256` with `sha256sum`.

```sh
tools="$HOME/november-total"
export_dir="$(pwd -P)/first-export"
(cd "$tools" && printf '%s  save-csv.mjs\n' 9bc6206e99d184aa1b37e648d70579fecb3a55d1b6c10eebd66ca94e250006a5 | shasum -a 256 -c -) &&
  python3 -I "$tools/month_end_total.py" --export-dir "$export_dir" november 2026-11 49796904
```

Expect `rows=100000 total_cents=49796904` for the unedited November sample. On any error, stop. [Check the original receipt](#save-a-csv-from-an-older-starter) before deciding whether work remains. This check never runs the worker or writes a CSV.

### Return a saved CSV from Node

A private, single-user app on the same machine can return the CSV straight from SQLite. This also works with First Worker 0.1.1 from [Claude Code Templates](https://www.aitmpl.com/component/skills/development/first-node-csv-worker) on Node 24.24+ within 24.x.

In the original `first-export/`, run `node worker.mjs status november` with your ID. For an older or restored folder, including 0.1.1, [use the read-only check](#save-a-csv-from-an-older-starter) instead. Stop on error or if the ID or month differs. Keep the worker and database in place. Skip setup and submission.

Start in the parent of `first-export/`. The `first-worker-v1.0.0.zip` project already includes the exact helper. Keep it in place. If the path is unused, review and copy only [`app.mjs`](https://github.com/primitivesystemsdev/node-background-worker/blob/c90529d5a4b48528779fc831159ea71896944efc/first-export/app.mjs) to `first-export/app.mjs` with permission. Stop if a different file is there.

In Bash or Zsh, test the approved ID and month without printing the CSV or opening a port.

```sh
node --input-type=module -e '
import { csvResponse } from "./first-export/app.mjs";
const response = await csvResponse("november", { month: "2026-11" });
console.log(response.status, response.headers.get("content-type"));
if (response.status !== 200) process.exitCode = 1;
'
```

Expect `200 text/csv; charset=utf-8` after the byte count and SHA-256 match the receipt. A pending request returns 202. Check the same request later and don't start a worker based on 202 alone. A different month returns 409. The command exits with 1 in both cases. Stop on 409 or an error and check the original request.

In a GET handler, check access first and [return the response](https://github.com/primitivesystemsdev/node-background-worker/blob/c90529d5a4b48528779fc831159ea71896944efc/README.md#return-the-csv-from-a-node-app) using the ID and month from your saved approval. Calling `csvResponse(id)` alone skips the month check. The helper buffers the CSV and limits worker output to 4 MiB.

### Save a CSV from an older starter

Keep the original `first-export/` directory. The CSV and receipt live in its `first-export.sqlite`. Workers generated before 0.50.0 can report `pending` when a restored row still holds CSV data but has lost its digest. Running `work` then overwrites that data, so check the row before using `worker.mjs`.

Stop the app and all workers. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. From the original directory, run **one** of these checks with the original ID and month. Both are read-only and never load your worker.

**With npm 11.** Get approval to download the package. If 0.91.0 is already in the npm cache, add `--offline` after `npx`.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.91.0 --check-csv november 2026-11
```

**With a trusted checkout of this repository.** This works offline without npm. Review [`check-csv.mjs`](../examples/first-export/check-csv.mjs) and set its absolute path. It comes with the checkout, so don't expect it in your starter folder.

```sh
CHECK_CSV="/absolute/path/to/checkout/examples/first-export/check-csv.mjs"
node "$CHECK_CSV" november 2026-11
```

If you can't run either check, stop. A missing helper or npm cache entry tells you nothing about the export. Trust a status only when the command exits 0.

- **`{"status":"succeeded"}`** means the saved CSV matches its byte count and SHA-256 for that month. It doesn't recount rows. The report is ready to save.
- **`{"status":"pending"}`** means all four result fields are empty. A restore that lost all four looks the same, and so does a job that is still running. If you restored the folder or don't know its history, stop even though the check passed. Otherwise, only with approval and no active worker, run `node worker.mjs work-checked november 2026-11`. If `node worker.mjs --help` lacks that command, stop before pickup. Older workers can’t bind the month to that command. After pickup, repeat the read-only check.
- **Any error** means stop. The check refuses `-journal`, `-wal` and `-shm` files and any database in WAL mode. Keep all the files together and don't delete or convert them to make it pass. If a worker was still writing, let it exit and check again. Otherwise find the original directory or a consistent backup. Don’t resubmit or run the worker to repair missing data.

Avoid `work-next` here because it can start a different pending export. To read the result in your app instead of writing a file, [test the Node response](#return-a-saved-csv-from-node).

After `succeeded`, you can save the file on macOS or Linux without replacing the worker. Keep the directory private on a local disk that supports hard links. We checked the save helper with databases from 0.1.1 on Node 24.24 and from 0.26.0 on Node 24.24 and 26.15.1.

**Offline with a checkout?** Review its [`save-csv.mjs`](../examples/first-export/save-csv.mjs), set `SAVE_CSV` to that absolute path and skip the download and SHA-256 check below.

Otherwise, with approval to download, review [the helper at the pinned commit](https://github.com/primitivesystemsdev/examples/blob/142bd781a0a63cb0473603da29e69fce3744612c/examples/first-export/save-csv.mjs). Save the raw file outside the project. Set `SAVE_CSV` to its absolute path in Bash or Zsh. On Linux you can use `sha256sum` if `shasum` is unavailable.

```sh
SAVE_CSV="$HOME/Downloads/save-csv.mjs"
shasum -a 256 "$SAVE_CSV"
```

Continue only if the SHA-256 is `260d48395c54dad18bdb9af0a5cb3aaa03ecf5861a7fcfdabea6cd1bee27128c`.

**Did my file save?** Return to the original database directory. In a new terminal, set `SAVE_CSV` again and verify it if you downloaded it. Set `CSV_FILE` to the exact name you chose. For a first save, choose a new name here ending in `.csv` (up to 128 characters total). Start with a letter or digit and use only ASCII letters, digits, dots, underscores and hyphens.

```sh
CSV_FILE=ledger-2026-11.csv
node "$SAVE_CSV" --check november 2026-11 "$CSV_FILE"
```

- `"status":"verified"` means every byte matches. Use the file named in the receipt. This check never runs a job.
- If the file differs or a redirect left it empty, leave it alone. Set `CSV_FILE=ledger-2026-11-v2.csv` or another unused name and repeat the `node` check.
- Only if the **output file does not exist**, run the save command below. Stop on any other error.

```sh
node "$SAVE_CSV" november 2026-11 "$CSV_FILE"
```

Expect `"status":"saved"`. This checks the saved month, byte count and SHA-256 before writing. If the reply goes missing, check the same filename again.

An interrupted save can leave private CSV data in `.save-csv-*.tmp`. Keep those files out of Git. The 0.1.1 starter doesn’t ignore them.

---

[First worker guide](first-worker.md) · [Check a saved request](first-worker.md#did-my-request-save)
