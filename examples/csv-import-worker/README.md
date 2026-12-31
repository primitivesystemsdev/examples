# Import a CSV into SQLite after the caller exits

A saved upload, a validated file and a committed import are three different things. This example lets you stop between them. The [worker function](invoices.mjs) can run more than once. The [app](app.mjs) commits the invoices and their batch receipt together in its own database.

Keep small imports inline when that works. Use this pattern when validation and writes need to finish after an upload request ends. The three synthetic rows here make the result easy to check.

Have a file already? [Preview your own invoice file before importing](#preview-your-own-invoice-file-before-importing).

## Try one batch without keeping any files

No checkout? [Download the three-invoice demo and checksum](https://github.com/primitivesystemsdev/examples/releases/tag/csv-import-worker-d9aeff63). Verify the archive and its contents as described on the release page, then open `START.md` in the extracted folder. Use a fresh folder and keep any existing queue separate.

From the repository root with Node 24.24+ on 24.x or 26.15.1+ on 26.x, run

```sh
node examples/csv-import-worker/try.mjs
```

```text
Dropping each reply and checking apr in a new process.
After save, apr is pending. Billing has 0 invoices and 0 cents.
After validation, apr is validated (3 rows). Billing has 0 invoices and 0 cents.
After apply, apr is imported (3 rows). Billing has 3 invoices and 2500 cents.
Temporary copy removed.
```

[The demo](try.mjs) generates a worker in a private temporary directory. It deletes its copy of the upload after saving, so validation must use the queued bytes. After each command exits, a new process checks the batch by ID. Only the final step creates the billing database. The demo checks the invoice IDs and amounts directly in SQLite.

No packages, account or network needed. Each run starts fresh and cleans up on success or error. A hard interruption can leave a `csv-import-try-*` directory in your system temp folder. To keep a batch across terminals, follow the steps below.

## Save a batch

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x in a private checkout. From the repository root, run the local tests and generate a worker in a new `first-job/` directory. No installation, account or server is needed.

```sh
cd examples/csv-import-worker &&
node --test import.test.mjs &&
node ../first-worker.mjs --init --from './invoices.mjs#parseInvoices' &&
node app.mjs request apr < invoices.csv
```

Expect `{"id":"apr","status":"pending"}`. Close the terminal. The generated client saved the input in `first-job/requests.sqlite`. Keep this queue, the original CSV and the batch ID. If you lose a reply, check the save before doing anything else.

## Finish in a separate process

In the original `examples/csv-import-worker/` directory, check the exact CSV and the job definition in `first-job/job.json`. A status lookup by ID alone cannot identify the file.

```sh
node app.mjs check apr < invoices.csv
```

If you edited the CSV, point `<` at a saved copy of the original instead. Use those same bytes for every check and for the import. Stop on any error, if you cannot identify the original files or if the batch is already `imported`.

For `pending` with no active worker, review the parser and `first-job/job.json` before running the worker with your permissions.

```sh
node first-job/worker.mjs work-next --id apr &&
node app.mjs check apr < invoices.csv
```

The worker's `succeeded` means validation finished. Only after `validated` with three rows, commit the CSV you reviewed to `billing.sqlite`.

```sh
node app.mjs apply-checked apr < invoices.csv
```

This imports only if the CSV bytes and job definition match the saved request. A different file fails even with the same row count and total. It never saves a request or runs the worker.

Expect `{"id":"apr","status":"imported","rows":3}` for three invoices totaling 2,500 cents. If the reply goes missing, repeat the same command with the original file. It returns the existing import without adding rows. If another batch already owns an invoice, SQLite rolls back the entire new batch, including its receipt. Investigate the conflict before retrying.

A bad row gives `rejected`, a line number and an error code. No rows are applied. Correct the file and use a fresh batch ID. The [test](import.test.mjs) also exits immediately after the commit and checks the actual invoice table after replay.

For larger files or quoted fields, the [optional streaming importer](stream/README.md) resumes at a saved record boundary. It commits one batch at a time.

## Preview your own invoice file before importing

Already installed `csv-batch-worker`? [Approve one batch at a time and show verified progress in Node](stream/README.md#retry-one-approved-batch).

Already started or unsure? Return to the original folder and skip to `--verify`.
For a new setup on macOS or Linux, use a private checkout on a disk with
hard links. [Install the parser](stream/README.md#find-a-duplicate-before-importing).
Review [stage.mjs](stage.mjs), the [importer](stream/import.mjs) and the
[validator](invoices.mjs). Preview runs this local code before you need a worker.
Use one trusted operator in `examples/csv-import-worker`. Stop on any error.

**New upload only.** Pick a fresh ID and a regular [invoice CSV](stream/README.md#file-contract).
With permission, stage a private copy. Existing names are never replaced.

```sh
node stage.mjs april "$HOME/Downloads/April invoices.csv"
```

**After copying or restarting**, verify the same file and ID without writing.

```sh
node stage.mjs april "$HOME/Downloads/April invoices.csv" --verify
```

Require `matches`. Run this next command only if you know you never saved this request.

```sh
node stream/import.mjs request april
```

Check the saved request, including after a lost reply.

```sh
node stream/import.mjs check april
```

Stop on `imported`. For `pending` or `partial`, preview the whole file.

```sh
node stream/import.mjs preview april
```

Require `previewed` and the expected row count. Report only the upload ID,
status, counts and record numbers. Existing billing conflicts can still stop pickup.

If preview fails, keep the original. Before any work, stage a corrected file
under a new ID. If work may have started, reconcile the existing batches first.

**Ready to import?** [Generate the worker](stream/README.md#stop-after-500-invoices)
once if this is a new setup. Skip the sample. Review `first-job/job.json`.
With approval and no active importer, commit up to 500 invoices.

```sh
node stream/import.mjs work april --once &&
node stream/import.mjs check april
```

Return to verification before another batch. Earlier batches stay committed on failure.

## Use it in an app

Call `requestImport(id, buffer)` after authorizing a bounded upload. Return 202 for pending work. Use `checkImport(id, buffer)` to confirm the original upload or `readImport(id)` for status by ID. Run the worker outside the request and arrange pickup and retry yourself. A worker loop by itself only validates.

After review, call `applyImportChecked(id, buffer)` with the ID and original bytes the reviewer approved. Keep that pair together so a screen that switches batches cannot change what gets imported. `applyImport(id)` still works for callers that select by saved ID, but it cannot tell which file was reviewed.

This local example has one trusted operator. A shared app needs owner checks on every operation and tenant-scoped batch and invoice keys. Keep both databases private on persistent disk. The receipt records the import, not subsequent edits to invoices.

The [sample](invoices.csv) uses UTF-8, LF or CRLF, the exact header and 1–2,000 unquoted records. IDs have 1–32 uppercase letters, digits, underscores or hyphens and start with a letter or digit. Cents have up to nine digits with no leading zeros except zero. Limit input to 128 KiB and encoded JSON to 256 KiB. For quoted fields use a CSV parser. Larger files need staging and bounded batches.

## Which invoices could one payment cover?

A payment of 1,250 cents exactly matches INV-101. Could it also cover a different set of invoices? Check the synthetic export without changing any billing records.

Keep small checks inline. For a larger file the work grows with both the row count and the amount. At this demo’s limits of 2,000 rows and 250,000 cents, the search can check half a billion subtotals.

In `examples/csv-import-worker`, use the synthetic CSV on one private persistent disk, macOS or Linux and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Review [the calculation](payment.mjs) and [its parser](invoices.mjs). Use this checkout’s generator once to create a separate queue. Stop if setup fails. If you already saved the request, skip to the confirmation step. Keep both modules unchanged. The worker checks the entry file but does not pin its imports.

```sh
node ../first-worker.mjs --init --from './payment.mjs#matchPayment' --name match &&
node payment.mjs 1250 < invoices.csv | node first-job-match/worker.mjs request payment-1
```

Close the terminal. Even if the reply was lost, keep that ID, folder, code, amount and exact file. From the same directory in a new terminal, check the save without submitting again.

```sh
node payment.mjs 1250 < invoices.csv | node first-job-match/worker.mjs confirm payment-1
```

Stop on error or `conflict`, even if the exit code is zero. For `succeeded`, run only the last line. A running job also shows `pending`. Check that no pickup is active before approving one attempt with a 20-minute limit. If it times out, confirm again.

```sh
node payment.mjs 1250 < invoices.csv | node first-job-match/worker.mjs work-checked payment-1 --timeout-ms 1200000 &&
node payment.mjs 1250 < invoices.csv | node first-job-match/worker.mjs result-checked payment-1
```

Expect `{"match":"ambiguous"}`. INV-102 and INV-103 also add up to 1,250. A unique combination gives candidate IDs for review. The calculation ignores zero balances and assumes whole invoices in one currency. It cannot tell you which invoices the sender intended.

Run `node --test payment.test.mjs` to check all three outcomes. For example, 2,150 cents matches only INV-101 with INV-102. Nothing matches 1,800 cents.
