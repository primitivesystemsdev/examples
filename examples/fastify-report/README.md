# Run a bundle size report after Fastify exits

Which files grew in the last build? [sizes.json](sizes.json) maps each file
to its size in bytes before and after the build. [The report](src/report.ts)
adds up the change and lists the five largest increases. This tiny calculation
can run inline. Use the worker pattern when the real calculation should
finish after the HTTP request ends.

**Already have the approved manifest?** [Use the Fastify plugin](#save-an-approved-build-report)
and check the result at the same URL after a restart.

Need a CSV? [Export the saved increases](#export-a-utf-8-csv) after step 4.
You can skip the download checks.

## Try it in a fresh app

Use macOS or Linux with Bash or Zsh, npm 11 and Node 24.24+ on 24.x or
26.15.1+ on 26.x. You don't need an account or a separate database service.
The checks use `fastify.inject`, so no port is opened.

### 1. Set up

Run this from `examples/fastify-report` in this checkout. It downloads
packages and creates a Fastify 5 TypeScript app in `~/fastify-report-demo`.

```sh
recipe=$(pwd -P) &&
mkdir -m 700 "$HOME/fastify-report-demo" &&
(
  cd "$HOME/fastify-report-demo" &&
  npm exec --ignore-scripts --yes --package=fastify-cli@8.0.4 -- fastify generate report-api --lang=ts --esm &&
  cd report-api &&
  npm install --omit=dev --ignore-scripts --no-fund --no-audit &&
  cp "$recipe/src/report.ts" src/ &&
  cp "$recipe/src/routes/bundles.ts" src/routes/ &&
  cp "$recipe/check.mjs" "$recipe/sizes.json" . &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.42.1 --init --from './src/report.ts#compareBuilds' &&
  cp "$recipe/../check-job-input.d.mts" first-job/ &&
  pwd -P
)
```

Setup is complete when it prints the path to `report-api`. If the directory
already exists, setup stops without changing it. If you saved a report there,
[inspect it](#3-inspect-or-recover). To start over after a failed setup,
replace `fastify-report-demo` with an unused name in every command on this page.

Node runs the TypeScript source directly. Compiling the generated app to
JavaScript with TypeScript 6 can fail with TS5011.

### 2. Save

Use the sample or replace the app's `sizes.json` before saving. For example,
`{"theme.css":[20,60],"app.js":[10,5]}` gives 35 bytes of net growth.
Only `theme.css` grew, by 40 bytes.

```sh
cd "$HOME/fastify-report-demo/report-api" &&
node check.mjs save
```

Expect `202 pending`. The app has exited and the request is in the SQLite
queue under `first-job/`. Keep `sizes.json` and `src/report.ts` unchanged
until you've downloaded the report.

### 3. Inspect or recover

You can close the terminal now. In a new one, look up the saved request.
Start here too if you lost the shell or missed the output from `save`.

```sh
cd "$HOME/fastify-report-demo/report-api" &&
node check.mjs inspect
```

This compares the request ID, input bytes and job definition with the queue.
It doesn't upload the file or run the report.

- **`pending`** means the request is saved without an answer. Make sure no
  earlier worker is still running, then go to step 4.
- **`succeeded`** means the answer is saved. Skip to step 5.
- **Conflict** means the saved input or job definition differs. **Request not
  confirmed** can mean a missing ID, a different upload or an unreadable queue.
  On any error, stop. Check the original app, files and disk before continuing.
  Don't save the request again.

### 4. Work

Review `src/report.ts` and `first-job/job.json` first. The worker runs that
code with your permissions.

```sh
cd "$HOME/fastify-report-demo/report-api" &&
node check.mjs work
```

Expect a `succeeded` receipt. The helper calls `work-checked` with the
original ID and input and a 30-second limit. Other requests stay pending.
If the answer is already there, the helper returns its receipt immediately.
After a timeout or lost reply, [inspect the same request](#3-inspect-or-recover).

### 5. Download

```sh
cd "$HOME/fastify-report-demo/report-api" &&
node check.mjs download
```

The sample shows **800 bytes of net growth**.
A new Fastify instance uses the generated `readJobResult` to verify the
[JSON attachment](src/routes/bundles.ts) against its receipt. [The check](check.mjs) then
tries one extra space and repeats the original upload. The route rejects the
first (409, or 413 if the space exceeds 64 KiB) and returns the saved
status for the second. It also checks that a different owner can't read
the report.

## Read the increases for a CSV tool

After `succeeded`, read just `largestIncreases` from the saved report. This
checks the original input and job definition, then verifies the result
against its receipt. It never uploads the file or runs the calculation.

```sh
cd "$HOME/fastify-report-demo/report-api" &&
node check.mjs rows
```

On failure, stop and [inspect the original request](#3-inspect-or-recover).
On success, standard output is one JSON array, ready for a CSV tool.

```json
[{"file":"café.css","deltaBytes":2200},{"file":"search.js","deltaBytes":1100}]
```

The report's net growth includes the 2,500 bytes saved in `app.js`. The
array includes only files that grew. For the optional CSV upload below,
use `node check.mjs rows --csv` after that job succeeds.

### Export a UTF-8 CSV

Use the completed report from step 4 and trusted build filenames. Review the
download before running this. npm may fetch and run [@mrodrig/json-2-csv-cli 5.7.6](https://github.com/mrodrig/json-2-csv-cli/tree/45afed447ba983c020c813f887c634878c92bcc8)
on the first run. Each export gets a fresh private folder.

```sh
(
  cd "$HOME/fastify-report-demo/report-api" &&
  rows=$(node check.mjs rows) &&
  out=$(mktemp -d "$HOME/build-growth.XXXXXXXX") &&
  cd "$out" &&
  printf '%s\n' "$rows" > rows.json &&
  node -e 'for (const {file, deltaBytes} of require("./rows.json")) {
    if (!/^[\p{L}\p{N}_.][^\p{C}]*$/u.test(file)) throw Error("Keep these filenames in JSON")
    if (!Number.isSafeInteger(deltaBytes) || deltaBytes <= 0) throw Error("Check the report")
  }' &&
  npm exec --ignore-scripts --package=@mrodrig/json-2-csv-cli@5.7.6 -- \
    json2csv rows.json --keys file,deltaBytes --output growth.part &&
  mv growth.part growth.csv &&
  printf '%s\n' "$out/growth.csv"
)
```

Open the printed file as UTF-8 with the first column as text.

```csv
file,deltaBytes
café.css,2200
search.js,1100
```

If nothing grew, expect only the header. The example rejects control
characters and filenames that don't start with a letter, number, dot or
underscore. Keep the JSON if you need other names.

Lost the worker reply? [Inspect the same request](#3-inspect-or-recover).
Once it says `succeeded`, you can repeat just the export. For the separate
form upload below, use `node check.mjs rows --csv` in the block instead.

### Send a CSV without a header

If the receiving app treats the first row as data, open the folder containing
the `growth.csv` you just exported. Keep `rows.json` unchanged. With no increases,
keep the headed file. If you used 5.7.5, repeat only the export above to cache
5.7.6. It adds [column names for headerless input](https://github.com/mrodrig/json-2-csv-cli#csv2json).

```sh
(
  convert_rows() {
    npm exec --offline --no --ignore-scripts --package=@mrodrig/json-2-csv-cli@5.7.6 -- "$@"
  }
  node -e 'if (!require("./rows.json").length) throw Error("No increases. Keep the headed CSV.")' &&
  out=$(mktemp -d ./handoff.XXXXXXXX) &&
  cd "$out" &&
  convert_rows json2csv ../rows.json --keys file,deltaBytes --without-header --output growth.part &&
  convert_rows csv2json growth.part --header-fields file,deltaBytes --output returned.json &&
  node -e 'if (!require("node:util").isDeepStrictEqual(require("../rows.json"), require("./returned.json"))) {
    throw Error("CSV changed the report. Keep rows.json.")
  }' &&
  mv growth.part growth.csv &&
  printf '%s\n' "$PWD/growth.csv"
)
```

Use only the printed file. The comparison stops if importing the CSV changes
a filename like `1e3` into a number. Keep the JSON in that case.

## Upload a CSV from a form

If your build tool exports CSV, add [the optional POST route](src/routes/uploads.ts)
to the same app. Finish the JSON exercise first so the worker is idle. Run
this from `examples/fastify-report` in the checkout.

```sh
app="$HOME/fastify-report-demo/report-api" &&
(cd "$app" && npm install --omit=dev --ignore-scripts --no-fund --no-audit --save-exact csv-parse@7.0.3) &&
cp src/routes/uploads.ts "$app/src/routes/" &&
cd "$app" &&
node check.mjs save --csv
```

In a new shell, inspect the request. Use the [same recovery steps](#3-inspect-or-recover).
The ID uses the original CSV bytes. The check compares the converted JSON
with the saved worker input.

```sh
cd "$HOME/fastify-report-demo/report-api" &&
node check.mjs inspect --csv
```

For `pending` with no worker running, finish just that report. If it already
succeeded, run only the download from the same directory.

```sh
cd "$HOME/fastify-report-demo/report-api" &&
node check.mjs work --csv &&
node check.mjs download --csv
```

[The check](check.mjs) creates a synthetic file in memory with Node's
`FormData`. It sends the form through Fastify without opening a port. A
duplicate asset in the last row gets 400. The valid file gets 202. The app
exits, then the worker compares the builds. A new app downloads the same
report showing 800 bytes of growth. It uploads the same bytes as `renamed.csv`.
Expect the same report.

For your own form, authorize the session and check the user's permission to
upload before reading the body. Use the same server-side `reportOwner` on
upload and download. After approval, POST `multipart/form-data` to
`/bundle-reports` with one file field named `sizes` and no other fields.
Use the exact header `file,before,after`, one unique asset per row and
one to ten digits per byte count. The UTF-8 CSV and converted JSON must
each fit within 64 KiB.
The entire form is limited to 72 KiB. The asset limits below also apply.

Keep the returned `Location` and GET it to collect the report. SQLite keeps
the asset names and sizes. The URL uses the file bytes, so a new filename
or multipart boundary keeps the same link. Changing a line ending changes it.

### Find the report without uploading again

Lost the POST reply and `Location`? Sign in to the original account and
choose the same CSV. The browser hashes the bytes locally and sends a
single GET with the digest. It never uploads the file. The demo’s
`download --csv` command deliberately repeats the POST to test a retry.
Use the GET below for recovery in your app.

Serve [recover-upload.mjs](recover-upload.mjs) at `/recover-upload.mjs`
on your app’s origin. Add this to a page there.

```html
<input id="original" type="file" accept=".csv" aria-label="Original CSV">
<button id="recover" type="button">Find report</button>
<output id="recovery"></output>
<a id="report" hidden>Open report</a>
<script type="module">
  import { recoverUpload } from '/recover-upload.mjs'
  const get = id => document.getElementById(id)

  function clearResult () {
    get('report').hidden = true
    get('report').removeAttribute('href')
    get('recovery').textContent = ''
  }
  get('original').onchange = clearResult
  get('recover').onclick = async () => {
    const [file] = get('original').files
    if (!file) return
    get('original').disabled = true
    get('recover').disabled = true
    clearResult()
    get('recovery').textContent = 'Checking'
    try {
      const { state, link } = await recoverUpload(file)
      get('recovery').textContent = `${file.name} is ${state}`
      if (link) {
        get('report').href = link
        get('report').hidden = false
      }
    } catch (error) {
      get('recovery').textContent = error.message
    } finally {
      get('original').disabled = false
      get('recover').disabled = false
    }
  }
</script>
```

- **`ready`** returns the JSON attachment as `report`. Opening the link
  downloads it with a separate GET.
- **`pending`** means the upload is saved. Keep the link and open it after
  the worker finishes.
- **`unconfirmed`** means stop. Check the file, account and server before doing
  anything else. A 503 can mean changed bytes, a different account, a missing
  upload or an unreadable queue or result. The helper can't tell which.

Use HTTPS or localhost and a session cookie that `fetch` sends
to its own origin. The file limit is still 64 KiB. The GET times out after
10 seconds. If your routes have a prefix, change `reports` in the helper.

Run the synthetic tests from `examples/fastify-report` in the checkout.

```sh
node --test recover-upload.test.mjs
```

## Save an approved build report

**No checkout?** [Download the Fastify trial](https://github.com/primitivesystemsdev/examples/releases/tag/approved-build-ee2c25ce).
After saving, reopen the same directory and run `node approved.mjs check`.
Use that check even if you missed the reply. Skip setup and keep the SQLite file.

The build service already has the manifest and permission to run a report.
An engineer clicks **Save**, closes the tab and comes back after a deploy.
Give them one URL where they can check the original result. They shouldn't
have to upload the manifest again.

[approved.mjs](approved.mjs) registers the Fastify 5 plugin on `/builds`.
It uses a synthetic session and calls the routes in memory. It never
listens on a port. Try this on a Mac or Linux machine with a private,
persistent local disk, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x.
From `examples/fastify-report` in a checkout, review the script, then run
these steps once in a fresh directory.

```sh
recipe=$(pwd -P) &&
mkdir -m 700 "$HOME/approved-build" &&
cd "$HOME/approved-build" &&
cp "$recipe/approved.mjs" "$recipe/sizes.json" . &&
cp "$recipe/src/report.ts" report.mts &&
printf '%s\n' '{"private":true,"type":"module"}' >package.json &&
npm install --save-exact --ignore-scripts --workspaces=false --no-fund --no-audit fastify@5.12.10 @primitivesystemsdev/first-worker@0.77.0 &&
node node_modules/.bin/primitive-first-worker --init --from './report.mts#compareBuilds'
```

Inspect the generated route and worker. Run the next command only for a
new trial. It discards the reply to `POST /builds/report`, closes the app
and starts a new one. A bodyless `GET /builds/report` should see `pending`.

```sh
node approved.mjs save
```

**Already tried to save?** Reopen the original directory and check there.
Keep `sizes.json`, `report.mts` and the generated `first-job/` together.
Changing the input creates a conflict. If the check fails, stop and verify
the original files and access before taking any further action.

```sh
cd "$HOME/approved-build" &&
node approved.mjs check
```

If it says `pending`, run the checked worker in a separate process, then
ask the app again. Skip the worker when the report has already succeeded.

```sh
cd "$HOME/approved-build" &&
node first-job/worker.mjs work-checked build-1 < sizes.json &&
node approved.mjs check
```

The original input gives `"deltaBytes":800`. The worker also computed a
list of filenames. The route returns only the number. The example checks
that another viewer can't read it and that losing access while preparing
the answer also blocks the read.

**Serverless host drops local files?** [Compare a synthetic build offline](BUILD-LIST.md)
before choosing where a longer calculation should run. Keep this queue on
its original disk.

### Mount the plugin in an existing app

[The TypeScript adapter](mount.mts) keeps the build ID in the URL.
Copy it beside `first-job/` if your report returns the same shape.
Register it inside your authenticated Fastify scope.

Using Permit? [Change a reader’s role while Fastify prepares the answer](../permit-fastify/README.md).
The example uses the Permit SDK with local decisions. Getting permission to start
the report doesn't guarantee permission to read it later.

To check the mount separately, use a fresh copy of the Fastify trial. Stop
after generating `first-job/`, before the first save. Put
[mount-check.mts](mount-check.mts) next to `mount.mts` and run
`node --test mount-check.mts` once. It uses synthetic sessions and leaves
one pending request in that test directory. A reader can find the saved
request but can't submit another one. Keep this test separate from your
own queue.

```ts
import buildReports from "./mount.mts"

await app.register(buildReports, {
  prefix: "/builds",
  sessionOwner,
  readableBuild,
  allowSave
})
```

For build `release-42`, POST once to `/builds/release-42/report`.
If the reply is lost, GET that URL even after `release-43` arrives.
Your app provides the three functions. `sessionOwner` identifies the
current viewer. `readableBuild` loads the authorized record for the
viewer and build ID. `allowSave` must explicitly approve a submission.
Verify the session and the viewer's access to that revision on every
lookup. For a save, check approval and CSRF protection too. Load a globally unique key
and the frozen input bytes from the server. The caller sends neither.
Run the web app and worker on the same persistent local disk. Keep that
disk through deploys. For separate machines, [use PostgreSQL instead](../postgres-report/README.md).

## Connect your app

- Set `request.reportOwner` in an earlier authentication hook from a stable,
  authorized account ID. The [route](src/routes/bundles.ts) returns 401
  without it. Only the test supplies a synthetic owner.
- `PUT /bundle-reports/<digest>` with `Content-Type: application/json`.
  Use the lowercase SHA-256 of the original file bytes as `digest`. Keep
  those bytes for retries. A different file under the same key gets 409
  within the size limit.
  A confirmed PUT returns 202 while pending or 200 after completion.
- GET the returned `Location` under the same account. Expect 202 until
  the worker finishes, then 200 with the file. A missing or unreadable
  receipt returns 503. If a save is uncertain, retry the same PUT with the
  same bytes. Limit retries and investigate persistent failures.

Keep files non-sensitive. The digest appears in the URL. The route accepts
up to 64 KiB and 250 assets, names up to 128 UTF-16 code units and integer
sizes from 0 to 1,000,000,000. Keep the app and worker on the same machine
with a private, persistent `first-job/` directory. The demo selects one request.
For automatic pickup, each `work-next` takes the oldest pending job. Keep
calculations free of side effects so a crash can be retried safely.
