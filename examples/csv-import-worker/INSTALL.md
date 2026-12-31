# Did the CSV import finish?

Lost a reply? In the original `csv-import-worker/` folder, keep the queue,
billing database and CSV together. Stop if you cannot identify those files.

```sh
node app.mjs check apr < invoices.csv
```

This reads the receipt only if the CSV bytes (including line endings) and
`first-job/job.json` match the saved request. It never saves or applies a batch.
`status apr` checks by ID alone. Stop on any error or on `imported`.

## Try three invoices

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. This is a single-operator
example on one private, persistent disk. No service or account is needed.
Review the installed code, including the parser and `first-job/job.json`.
Start in the new `csv-import-worker/` directory with no existing databases.
Stop on any error.

```sh
node first-job/worker.mjs check-module &&
node app.mjs request apr < invoices.csv
```

Close the terminal. From the same directory in another terminal, check the save.

```sh
node app.mjs check apr < invoices.csv
```

Only for the pending sample, validate its saved rows.

```sh
node first-job/worker.mjs work-next --id apr &&
node app.mjs check apr < invoices.csv
```

The worker validates the file. It never writes invoices. Only after
`validated` with three rows, apply the sample to local `billing.sqlite`.

```sh
node app.mjs apply-checked apr < invoices.csv
```

Expect `{"id":"apr","status":"imported","rows":3}`. The app commits the three
invoices and their receipt together. Changing the CSV blocks the import even
if the total is unchanged. If you lose the reply, check the same ID and
original file before doing anything else.
