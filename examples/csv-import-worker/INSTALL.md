# Did the CSV import finish?

Lost a reply? Keep the original folder, queue, billing database and CSV together.
For the unchanged sample, run only `node app.mjs status apr` in `csv-import-worker/`.
If it says `imported`, stop. If you cannot identify the original files, stop.
The batch ID alone cannot tell you which file was saved.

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
node app.mjs status apr
```

Only for the pending sample, validate its saved rows.

```sh
node first-job/worker.mjs work-next --id apr &&
node app.mjs status apr
```

The worker validates the file. It never writes invoices. Only after
`validated` with three rows, apply the sample to local `billing.sqlite`.

```sh
node app.mjs apply apr
```

Expect `{"id":"apr","status":"imported","rows":3}`. The app commits the three
invoices and their receipt together. If the reply disappears, check status above.
