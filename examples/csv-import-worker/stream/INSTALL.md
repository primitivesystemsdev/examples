# Preview an invoice CSV before the first batch

**Already started?** Return to the original `csv-batch-worker/` and [verify the file](#verify-the-file). Keep the source, `stream/`, `first-job/` and `billing.sqlite` together. Stop on any error or if you cannot identify the original files.

Use one operator on private, persistent local disk with hard links (macOS or Linux). Review the installed code and `csv-parse@7.0.3`. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. Run these commands from `csv-batch-worker/`.

## Try synthetic data

```sh
node stream/try.mjs
```

Invoice 5,001 repeats invoice 1. Preview catches it before ten batches can commit. The demo removes its temporary copy.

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

Require `previewed` and the expected row count. Preview leaves billing and progress alone. It cannot detect conflicts with existing invoices. On failure, reconcile any prior commits before staging a correction under a fresh ID.

## Import one batch

Only with approval and no active importer, commit up to 500 invoices.

```sh
node first-job/worker.mjs check-module &&
node stream/import.mjs work april --once &&
node stream/import.mjs check april
```

On `partial` or a lost reply, [verify again](#verify-the-file) before another batch. Earlier batches stay committed on failure.
