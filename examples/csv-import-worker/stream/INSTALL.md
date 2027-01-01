# Preview an invoice CSV before the first batch

**Already started?** Return to the original `csv-batch-worker/` and [verify the file](#verify-the-file). Keep the source, `stream/`, `first-job/` and `billing.sqlite` together. Stop on any error or if you cannot identify the original files.

Use one operator on private, persistent local disk with hard links (macOS or Linux). Review the installed code and `csv-parse@7.0.3`. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. Run these commands from `csv-batch-worker/`.

## Try synthetic data

```sh
node stream/try.mjs
```

Invoice 5,001 repeats invoice 1. Preview catches it before ten batches can commit. The demo removes its temporary copy.

To try the [billing check](#check-existing-billing-records), start with one synthetic invoice in a throwaway billing database.

```sh
node stream/try.mjs --existing-billing
```

A second file passes ordinary preview. Its last record uses an invoice ID already in billing. `--check-billing` catches it before the first new batch. This demo also removes its temporary copy.

## Stage a new file

Use UTF-8 without a BOM, LF or CRLF and the header `invoice_id,amount_cents` or `invoice_id,amount_cents,note`. Notes can span lines and are discarded on import. Use 1–32 uppercase letters, digits, underscores or hyphens for invoice IDs, starting with a letter or digit. Cents take 1–9 digits with no leading zeros except zero. Limits are 64 MiB, 100,000 invoices and a parser record limit of 8,192.

With permission, pick a fresh upload ID and a regular file outside the project. Substitute both throughout. Keep uploads and databases out of commits, deployments and chat.

```sh
node stage.mjs april "$HOME/Downloads/April invoices.csv"
```

## Verify the file

After staging or a restart, check the original against the private copy.

```sh
node stage.mjs april "$HOME/Downloads/April invoices.csv" --verify
```

Require `matches`. **Only if you know the request was never saved**, save it once.

```sh
node stream/import.mjs request april
```

Check the saved request, including after a lost reply.

```sh
node stream/import.mjs check april
```

Stop on `imported`. For `pending` or `partial`, preview the entire file.

```sh
node stream/import.mjs preview april
```

Require `previewed` and the expected row count. Preview leaves billing and progress alone. Without the billing check below, it cannot detect conflicts with existing invoices. On failure, reconcile any prior commits before staging a correction under a fresh ID.

## Check existing billing records

**Only before the first batch.** If this folder's `billing.sqlite` already holds invoices, compare the entire file with it. Skip this on a new install. The check refuses if the database is missing or unreadable, or if the upload has saved progress.

```sh
node stream/import.mjs preview april --check-billing
```

Require `"billingChecked":true` and the expected row count. If a data record is already in billing, stop and check existing receipts. Do not submit it again. The error gives the first match, counting from 1 after the header.

This check is advisory. It cannot reserve invoice IDs, prevent concurrent changes or make the batches atomic. **Lost a reply after starting work?** Check the original records and reconcile first. Even `pending` can mean the first batch committed.

## Approve one batch

If you saved the request in SvelteKit, start here. Before the first batch, [check existing billing records](#check-existing-billing-records) if you have any. Use the original folder, ID and file. Stop other importers first. Review checks the source and previews the entire staged file without importing it.

```sh
node stream/approval.mjs review april "$HOME/Downloads/April invoices.csv"
```

Stop on an error, `imported` or an unexpected total. With 501 invoices, `april:0:500` means 0 rows saved and a proposed stop at 500. Only after approval, use the exact range returned.

```sh
node stream/approval.mjs approve april "$HOME/Downloads/April invoices.csv" april:0:500
```

**Lost the reply?** Review first. A commit can be ahead of the checkpoint. Retry only the same approved range. Repeating `work --once` could start the next batch. If a crash left `stream/.approving`, confirm the helper and its child processes stopped before removing that empty directory.

When review shows 500 rows saved and `april:500:501`, get separate approval for the final invoice.

```sh
node stream/approval.mjs approve april "$HOME/Downloads/April invoices.csv" april:500:501
```

Expect `imported` and 501 rows. Earlier batches stay committed on failure.
