# How do I finish a large ExcelJS export after the user leaves?

A depot accepts 10,000 parcels per sheet. Today's dispatch has 20,001. The
last tab needs one parcel, and every label has to keep its leading zeros.

If the workbook fits comfortably in the request, generate it there. To let
the caller leave early, save the dispatch in the local SQLite queue that [Primitive First Worker](../first-worker-package/README.md) generates.
A separate Node process streams the sheets to disk with ExcelJS. Only a
small receipt has to fit the worker's 256 KiB JSON result limit.

## Save one dispatch

Already attempted a save? [Check the original](#check-the-original) first.

Use a private, persistent local disk on macOS or Linux with Node 24.24+ on
24.x or 26.15.1+ on 26.x and npm 11. Review [the writer](manifest.mjs),
[the check](inspect.mjs) and the [synthetic input](dispatch.json). With
permission to install the packages, start in `examples/exceljs-worker`.
ExcelJS 4.4.0 pulls in deprecated dependencies. Review the lockfile and
only open this demo's own output. Stop if a command fails.

```sh
umask 077
mkdir "$HOME/parcel-demo" &&
cp manifest.mjs manifest.test.mjs inspect.mjs dispatch.json "$HOME/parcel-demo/" &&
cd "$HOME/parcel-demo" &&
node --test manifest.test.mjs &&
npm install --prefix . --ignore-scripts --save-exact exceljs@4.4.0
```

Review `package-lock.json` and [First Worker 0.96.0](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.96.0)
before generating the worker. The next command can download and run it.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.96.0 --init --from './manifest.mjs#exportDispatch' &&
cat first-job/job.json
```

Check that the job points to `./manifest.mjs#exportDispatch`. Compare
its `sha256` with `shasum -a 256 manifest.mjs` on macOS or `sha256sum manifest.mjs` on Linux.
Review the generated worker. Skip the generator's `demo-1` exercise.
Check that the module loads.

```sh
node first-job/worker.mjs check-module
```

Only after `{"status":"loaded"}`, save the dispatch once.

```sh
node first-job/worker.mjs request west-17 < dispatch.json
```

Expect `west-17` and `pending`. You can close the terminal now.

## Check the original

Even if you missed the reply, reopen the same directory on the same disk.
Keep the queue, code, dependencies and input bytes unchanged.

```sh
cd "$HOME/parcel-demo" &&
node first-job/worker.mjs confirm west-17 < dispatch.json
```

For `west-17` with `succeeded`, skip to the file check. For `pending`,
first check whether another worker is running. If one is, wait and confirm
again. Otherwise run this worker once. Allow up to two minutes. Stop on any other response, wrong
ID, conflict or error.

```sh
node first-job/worker.mjs work-checked west-17 --timeout-ms 120000 --input-file dispatch.json
```

After `succeeded`, check the file. You can repeat this step without
generating another workbook.

```sh
node inspect.mjs
```

Look for `Verified west-17/parcels.xlsx`. The worker's byte count and
SHA-256 cover the JSON receipt. The check reads that receipt with
`result-checked`, verifies the workbook's own size and SHA-256, then reads
all three sheets back. Open `west-17/parcels.xlsx` and check cell A2 on
**Load 3** for `000000000000020001`.

## What if the process stops after writing the file?

The [writer](manifest.mjs) commits rows as it goes and closes each sheet
before starting the next. It waits for both workbook and output stream,
then moves the whole folder into place with its receipt. A retry checks
that first complete file and reuses it. A competing writer can't rename
its folder over a nonempty directory on this filesystem.

A crash can leave a hidden `.packing-*` folder. Ignore it. Only use the
file after the queue and the file check agree. If either check fails,
keep the original files and investigate before doing any more work.

This example uses a trusted directory on one machine. It covers a stopped
process. It makes no guarantees after disk or power failure. The reader loads the completed workbook
into memory. Use only the trusted fixture. For live data, freeze a new
batch ID and ordered row snapshot for each revision, page through that
snapshot in the worker, and check access again before serving the file.
Measure memory with your real row widths and disk speed. For the Excel
[worksheet limit](https://support.microsoft.com/en-us/excel/excel-specifications-and-limits),
reserve one of the 1,048,576 rows for the header.
