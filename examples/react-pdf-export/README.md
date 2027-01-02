# Move a slow React PDF render out of the HTTP request

Streaming a PDF to the browser still leaves the Node server doing the layout.
For a stocktake, the warehouse needs one A5 count sheet for each of 500 bins.
Let the supervisor close the tab while another process renders the packet.

**Already pressed Print or lost the reply?** [Read the saved request](#read-the-saved-request).
Skip setup and the POST.

Keep short renders inline. Reuse your queue if you have one. This example
uses Primitive's SQLite worker on one Mac or Linux host with private,
persistent disk. The [demo](demo.mjs) calls a Fetch handler with a synthetic
session. It opens no port and needs no account.

On one run with Node 24.24.0, React 19.3.1, `@react-pdf/renderer` 4.9.2
and `@primitivesystemsdev/first-worker` 0.102.0, the worker saved **25,321
bytes of JSON**. A GET returned a **393,694-byte PDF**. Sizes
depend on the template and data.

## Prepare one print run

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Start in
`examples/react-pdf-export`. Review [the template](sheets.mjs), [the approved
batch](batch.json), [the handler](handler.mjs) and [the size checks](packet.mjs).
With approval to install and run these packages, use a fresh private directory.
Stop on errors and keep the folder.

```sh
umask 077
mkdir "$HOME/count-sheets" &&
cp package.json package-lock.json batch.json demo.mjs handler.mjs packet.mjs packet.test.mjs sheets.mjs "$HOME/count-sheets/" &&
cd "$HOME/count-sheets" &&
node packet.test.mjs &&
npm ci --workspaces=false --ignore-scripts --no-audit --no-fund &&
(set -C && ./node_modules/.bin/primitive-first-worker --plan-function './sheets.mjs#renderBatch' > plan.json) &&
cat plan.json
```

Review the entry digest, paths, file sizes, hashes and setup arguments. With
approval to create the worker, generate and check the 12 files before use.

```sh
./node_modules/.bin/primitive-first-worker --init --from './sheets.mjs#renderBatch' &&
./node_modules/.bin/primitive-first-worker --check-function-setup './sheets.mjs#renderBatch' < plan.json
```

Require exit 0, `planMatches: true` and `checkedFiles: 12`. This checks the
entry and generated files. Review imports and keep the lockfile and installed
dependencies fixed. With approval to run the code, check the module.

```sh
node first-job/worker.mjs check-module
```

Wait for `{"status":"loaded"}`. Skip the generator's separate `demo-1` example.
Save this approved batch once and discard the POST reply. You can close the terminal.

```sh
node demo.mjs save > /dev/null
```

## Read the saved request

After any save attempt, wait for it to settle. On the original machine, use
the same directory, queue and exact `batch.json` bytes. Stop if the database
was only partly restored. This GET only reads.

```sh
cd "$HOME/count-sheets" &&
node demo.mjs read
```

- **202 pending** means the request is saved. If a worker is active, wait.
  Otherwise, with approval, run the checked pickup below once.
- **200** with a size and SHA-256 means the PDF is ready. Skip pickup.
- For **409**, check the original bytes and job definition. For **404**, check
  access. For **503** or any error, stop and inspect the original queue.
  Never submit again to check.

```sh
node first-job/worker.mjs work-checked counts.north.jan-04.r1 --timeout-ms 120000 < batch.json
```

On timeout or a missing reply, return to the GET above. On `succeeded`,
download once. If `counts.pdf` exists, skip the download and run only
`verify`. A download refuses to overwrite any file.

```sh
node demo.mjs download &&
node demo.mjs verify &&
node first-job/worker.mjs summary
```

The two GETs should print the same size and digest. Verification compares
the saved file byte for byte, tries a changed input under the same key and
revokes access during a read. Expect one completed job and none pending.
Open `counts.pdf` and compare NORTH bins 001 and 500.

## Keep your own renderer

Use your existing `renderToStream` in [sheets.mjs](sheets.mjs). Supply
trusted, bounded data to a repeatable component. Freeze the report date and
avoid network calls. A worker can repeat a calculation after interruption.

In your app, call `countSheets(request, loadApproved)`. Store the owner,
a unique server-assigned key per revision and the original JSON bytes
before the first empty POST. For each lookup, authenticate, check access
to that revision and return `{ key, input }` with the original, validated
Buffer (at most 256 KiB), or `null` to deny. Check approval and CSRF on save.
The handler checks access again before returning the PDF. Refresh with GET only.

The worker buffers up to 2 MiB of PDF output. Repeated forms compress well
with Brotli. The compressed, base64-encoded result plus metadata must fit
in 256 KiB of JSON. The worker receipt covers that JSON. The handler checks
the batch, bounds decompression and checks the original PDF size and SHA-256.
For image-heavy reports or larger jobs, use separate private file storage
and a queue that can commit a file receipt. A size failure leaves the job
pending. Keep the approved input and investigate before starting new work.
