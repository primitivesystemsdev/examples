# Resume an invoice import at a CSV record boundary

Use this when a file is too large for [one request](../README.md) or includes quoted fields. Each group of up to 500 invoices commits independently. If the whole file must succeed or fail together, stage the rows and publish them in a separate transaction instead.

## Find a duplicate before importing

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x, npm 11 and a private checkout. From the repository root, install [csv-parse](https://csv.js.org/parse/) only in this optional directory. The other commands run locally.

```sh
cd examples/csv-import-worker &&
npm install --prefix ./stream --workspaces=false --ignore-scripts --no-save --package-lock=false csv-parse@7.0.3
```

Try this before generating a worker. The [demo](try.mjs) makes a temporary copy of the importer, stages a synthetic file and checks the saved request after preview.

```sh
node stream/try.mjs
```

Invoice 5,001 repeats invoice 1. Its record starts on line 10,002 because the file has a header and every note spans two lines. The request stays pending. Nothing reaches billing. The demo removes its temporary folder.

[Preview your own file](../README.md#preview-your-own-invoice-file-before-importing) or try the sample below.

## What if the reply disappears after row 500?

From `examples/csv-import-worker` in a full checkout, use the same parser setup above.
[Run this without a checkout](../../../docs/csv-batch-worker.md#will-retrying-the-first-batch-import-invoice-501) if you prefer.

```sh
node stream/try-approval.mjs
```

[The trial](try-approval.mjs) imports 501 synthetic invoices with multiline notes.
It discards the first reply and asks the worker to check the saved range
in a new process. Billing already has 500 invoices. Repeating `demo:0:500`
leaves the SQLite file unchanged. Only the next approval, `demo:500:501`,
adds the last invoice. Expect 125,751 cents in total.

The trial checks every invoice and removes its temporary folder.
It accepts no real upload. For an existing import, keep your original files
and review the saved progress below.

## Retry one approved batch

If the first 500 invoices committed and the reply went missing, repeating `work --once` can import the *next* 500. Use [approval.mjs](approval.mjs) when an operator needs to approve each batch separately. Repeating the same approval checks saved progress and stops once that range is covered.

[Install the 1.10.0 batch worker](../../../docs/csv-batch-worker.md) in a fresh folder. It includes `stream/approval.mjs`. If you already use 1.9.0, keep the worker and databases in place. To use the helper, review and copy only [approval.mjs](approval.mjs) into `csv-batch-worker/stream/` if absent.

Use one trusted operator, a private local disk with hard links and a [supported CSV](#file-contract). Keep the original, worker and databases outside the web root. These commands write to the example’s local SQLite database. They never charge customers.

Run the commands below from the folder containing `csv-batch-worker/`. In the [SvelteKit example](../../own-function/sv/README.md#import-an-invoice-csv), that’s `$HOME/invoice-trial`, outside the app. **Already saved `april` or lost the reply? Skip to `review`.** Use `prepare` only for a new upload with an unused ID.

```sh
node csv-batch-worker/stream/approval.mjs prepare april "$HOME/Downloads/April invoices.csv"
```

This stages the file, saves a request and previews the whole CSV. After a restart, check the original ID and file from the same folder.

```sh
node csv-batch-worker/stream/approval.mjs review april "$HOME/Downloads/April invoices.csv"
```

**Review from VS Code.** Reopen the trusted local SvelteKit app with Node on your PATH. Vite can stay closed. Check the two paths and ID in [csv-review.json](../../own-function/editor/csv-review.json) against your upload. Save it as `.vscode/tasks.json` or merge just the task if the label is free. Choose **Tasks: Run Task → primitive-review-csv**. This reads the private files outside the app. The `approval` field proposes a range. The task never runs it.

Stop on an error or `imported`. If preview fails, the [private preview command](INSTALL.md#verify-the-file) can locate a bad record. Check the total against your records. For 501 invoices, `april:0:500` means zero rows checkpointed and a proposed stop at row 500. This preview does not check existing billing. Only after approval, use the exact range returned.

```sh
node csv-batch-worker/stream/approval.mjs approve april "$HOME/Downloads/April invoices.csv" april:0:500
```

After a lost reply, review first. A committed batch can be ahead of its checkpoint. Reusing its original approval recovers the receipt. Starting invoice 501 requires a separate approval for `april:500:501`. Never run a second importer alongside this helper. If a crash left `stream/.approving`, confirm the helper and all child processes stopped before removing that empty directory.

### Show progress in your Node app

**Worker outside the app?** Use the [Next.js progress button](next/README.md) to check the original upload in its private directory. The example below assumes the server module sits beside `csv-batch-worker/`.

Pass the signed-in operator ID and the app’s authorized upload record with its private, absolute file path to this server function. Keep file paths and approvals out of browser requests. Check on demand because verification reads the original and staged files. The saved count can lag a commit.

```js
import { invoiceStep } from "./csv-batch-worker/stream/approval.mjs";

export async function invoiceStatus(request, operatorId, upload) {
  const headers = { "Cache-Control": "private, no-store" };
  if (request.method !== "GET" || !operatorId || operatorId !== upload?.ownerId) {
    return new Response(null, { status: 404, headers });
  }
  try {
    const { status, rows } = await invoiceStep("check", upload.id, upload.file);
    return Response.json({ status, checkpointRows: rows }, { headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
```

Keep pickup outside the request. A trusted operator process can call `await invoiceStep("approve", upload.id, upload.file, approvedRange)` instead of the last command. Authorize the action separately. A range identifies the batch.

## Stop after 500 invoices

Install the [parser](#find-a-duplicate-before-importing) first. From `examples/csv-import-worker`, set up the worker.

If you completed the [small import](../README.md), reuse its generated worker and databases. The sample here uses different invoice IDs. Otherwise create the same worker once.

```sh
node ../first-worker.mjs --init --from './invoices.mjs#parseInvoices'
```

After setup succeeds, stage the example upload.

```sh
node stream/sample.mjs &&
node stream/import.mjs request demo
```

The sample creates `stream/demo.csv` without overwriting a file. Its 1,001 invoices include multiline notes. The request records the file digest and returns `pending`. Close the terminal.

From the same directory, review `invoices.mjs` and `first-job/job.json` before running code with your permissions.

**Optional before pickup.** If invoice 5,001 repeats invoice 1, ten batches could commit before the conflict surfaces. Check the whole staged file first.

```sh
node stream/import.mjs preview demo
```

Expect `{"status":"previewed","rows":1001}`. Preview verifies the saved digest and runs the local invoice validator. It reports both data record numbers for a duplicate, counting from 1 after the header. A quoted note can span lines. On failure, stop. Before any pickup, stage a corrected file under a fresh upload ID. If work already started, reconcile prior commits first.

Preview leaves progress and billing alone. By default it doesn't check existing invoices.

**Already have invoices in billing?** A conflict at record 501 would stop `work` after the first 500 commit. Before work starts, compare the saved upload with the original `billing.sqlite`.

```sh
node stream/import.mjs preview demo --check-billing
```

This runs the same CSV checks, then looks up every invoice ID in one read-only snapshot. Success adds `"billingChecked":true`. A conflict reports the first matching data record number without its ID or values. Check the existing receipts and do not submit that invoice again. In `billing.sqlite`, the invoice's `batch` matches a receipt ID in `imports`.

The flag refuses an upload with saved progress and a missing or unreadable `billing.sqlite`. A folder that has never imported invoices has no such file, so use the default preview there. If you expected one, restore it first.

This check is advisory. It reserves nothing and doesn't make the import all-or-nothing. An invoice added after the check can still stop `work` with earlier batches committed.

After a lost reply, use `check` and reconcile with billing. Before the first checkpoint, `check` can say `pending` even though the first batch committed. The billing check then reports a conflict at record 1. If that receipt belongs to this upload, rerun `work` with the same ID to recover it. Don't stage the file again.

When you're ready to import, run one batch and let the process exit.

```sh
node stream/import.mjs work demo --once
```

Expect `partial`, 500 rows and offset 85814. In a fresh terminal, return to `examples/csv-import-worker` and verify the original upload before resuming.

```sh
node stream/import.mjs check demo
```

After a lost reply, use `check` again. It verifies the file digest and receipts for the saved batches without starting work or creating a request. `status` shows progress by ID without checking the file digest. If the check fails, restore the matching files before continuing. If it says `imported`, stop. On `pending` or `partial`, finish the same upload.

```sh
node stream/import.mjs work demo &&
node stream/import.mjs check demo
```

Expect `imported`, 1,001 rows and offset 171990. Try `node --test stream/import.test.mjs` to see recovery when the invoice transaction commits but the progress update fails.

## What survives a restart

Keep the original file, `stream/progress.sqlite`, `billing.sqlite` and `first-job/` together on private, persistent local disk. The [importer](import.mjs) streams the entire file to verify its SHA-256 on each request and worker start. Parsing resumes at the saved byte offset. A changed file stops the worker. Restore the exact bytes before restarting.

Only the invoice ID and amount go to the local [app](../app.mjs). A batch ID is derived from the file digest and starting offset. After the app confirms the batch, the importer saves the last record’s own [byte count](https://csv.js.org/parse/options/info/) plus the stream’s starting offset. The parser may already have read further.

A checkpoint alone cannot confirm that the invoices are in this copy of `billing.sqlite`. Before reporting or continuing saved progress, the importer checks each recorded batch for a billing receipt. After the first 500 rows it rereads the committed CSV prefix to find the batch boundaries. Processing resumes at the checkpoint. If a receipt is missing, stop and restore matching files before trying again. The receipts confirm the original imports. Later edits to invoices are outside this check.

If progress lags a commit, rerun `work` for the same upload. The same batch recovers its application receipt. On a bad record or invoice conflict, stop and reconcile earlier commits before preparing a corrected file. A changed file produces new batch IDs.

## File contract

One trusted local operator stages an immutable `stream/ID.csv` before calling `request ID`. Use 1–48 lowercase letters, digits, underscores or hyphens for the ID. Run one importer. Keep paths and uploads private.

Use UTF-8 without a BOM, consistent LF or CRLF endings and the header `invoice_id,amount_cents` or `invoice_id,amount_cents,note`. The [invoice rules](../README.md#use-it-in-an-app) still apply to the first two fields. The importer discards notes. Limits are 64 MiB, 100,000 invoices and `max_record_size: 8192` for the parser.
