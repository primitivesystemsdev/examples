# Save a report in SvelteKit and run it after the app stops

[Start a new app with a report page](#start-a-new-app-with-a-report-page)
or [add the page to an existing app](#use-your-own-report). Save one
request at `/my-report`, stop the app and finish the job from the terminal.
After a restart, check the result or [download a CSV](#download-a-saved-csv).

**Deploying without a persistent disk?** Keep this local queue for development.
[Check a hosted latency report](../../sveltekit-hosted-report/README.md)
from a signed-in SvelteKit page using PostgreSQL and a read-only key.

For a large invoice file, [save a CSV import](#import-an-invoice-csv) and
check which batches committed after closing the app.

For a demo with three synthetic invoices at `/first-worker`, use the
[invoice app](#start-a-fresh-app). Keep a sum that small inline in a real app.

**Already tried saving?** Use **Check progress** for an import or **Check result** for a report.
If the original worker is `report-worker/`, use the [terminal trial's
confirm command](#run-the-report-before-creating-the-app) from `report-demo/`.
For `my-report/`, check from the app root without starting Vite.

```sh
node ../my-report/first-job/worker.mjs confirm latency-1 < ../my-report/sample.json
```

`pending` means the request is saved. `succeeded` means the result is ready.
On a conflict or error, stop and check the original worker, queue, ID and
exact input bytes. Don't generate another worker or save again.

## Try the queue without installing Svelte

From the repository root with Node 24.24.0+ on 24.x, run

```sh
node --test --test-concurrency=1 examples/own-function/sv/addon.test.mjs examples/own-function/sv/report.test.mjs
```

The invoice test calls the add-on with a temporary file writer. The report
test drops a save reply and checks the same request after a restart. It
uses the page's server actions with stand-ins for SvelteKit. Both run a
real worker without changing your app or rendering a page.

## Start a new app with a report page

[Run the report first with Node and a 93 KiB ZIP](#run-the-report-before-creating-the-app)
to see what survives a restart before installing SvelteKit.
Already in `sv create`? [Choose the report in the menu](#choose-the-report-in-the-svelte-cli).

Use Node 24.24.0+ on 24.x, npm 11 and an interactive Bash or Zsh
terminal. Start in an empty private directory on one persistent local
disk, or in your ZIP trial's `report-demo/` if `app/` and `my-report/`
are both absent. This page is for local development with synthetic data. There's no
sign-in. A temporary serverless filesystem can lose the queue.

The [community add-on](https://svelte.dev/docs/cli/community) runs code
from npm. Review [the add-on](index.mjs), [the form](my-report/+page.svelte)
and [the server actions](my-report/+page.server.js). npm may ask to install
`sv@1.12.1` first. At the community add-on prompt, confirm only
`@primitivesystemsdev/first-worker` at `0.58.0`.

```sh
npx --ignore-scripts sv@1.12.1 create app --template minimal --types ts --package-manager npm --no-install --add '@primitivesystemsdev/first-worker@0.58.0=page:report' &&
cd app &&
test -f src/routes/my-report/+page.svelte &&
test -f src/routes/my-report/+page.server.js &&
npm install --ignore-scripts
```

**Already saved in `report-worker/`?** [Connect the saved report](#connect-the-saved-report)
and skip worker setup.

Otherwise, stay in `app/` and [prepare the worker](#prepare-the-worker). The page
is in `app/src/routes/my-report/`. The worker goes in
`my-report/` beside `app/`. Nothing is queued until you choose **Save request**.
For CSV, [adapt the sample](#download-a-saved-csv) before generating the worker.

If setup stops, keep `app/`. From there, [add the report page](#add-the-report-page)
only if `src/routes/my-report/` is absent. For a partial page, compare both
files with the links above. If only the install failed, retry
`npm install --ignore-scripts` in `app/`.

### Choose the report in the Svelte CLI

At **What would you like to add to your project?** in `sv create` or
[`sv add`](#add-the-report-page), use the arrow keys to move between options.

1. Highlight **[community]**, press Space, then Enter. Search for
   `background worker` or `first-worker` with the hyphen.
2. Arrow down to `@primitivesystemsdev/first-worker`, press Space, then Enter.
   The menu follows npm updates. Check the full name and version before
   allowing the download. We checked `0.73.0` with `sv` 1.12.1.
3. Choose **My own report**. The default **Invoice demo** adds a different page.

From the app root, check for both files in `src/routes/my-report/` and run
`npm install --ignore-scripts` if you skipped installation. [Prepare the
worker](#prepare-the-worker) or [connect your ZIP report](#connect-the-saved-report).

### Run the report before creating the app

For a fresh trial on Node 24.24+ on 24.x, [get the verified ZIP](../quick-report.md#get-the-example)
and stop before **Save one request**. The [ZIP demo](../quick-report.md#reopen-the-request)
uses a different ID. In the printed `report-demo/` folder, save once with the page's ID.

```sh
node report-worker/first-job/worker.mjs request latency-1 < report-worker/sample.json
```

Reopen the terminal in the same folder. Even if the reply was lost, run

```sh
node report-worker/first-job/worker.mjs confirm latency-1 < report-worker/sample.json
```

For `pending` with no worker running, run both commands. For `succeeded`,
run only the second. Stop on a conflict or error.

```sh
node report-worker/first-job/worker.mjs work-checked latency-1 < report-worker/sample.json &&
node report-worker/first-job/worker.mjs result-checked latency-1 < report-worker/sample.json
```

Expect 20 requests, a p95 of 260 ms and 2 over budget.

### Connect the saved report

If needed, [create the app](#start-a-new-app-with-a-report-page) once in
`report-demo/` beside `report-worker/`. Skip the add-on's worker setup.
In `app/src/routes/my-report/`, replace `../my-report/` with `../report-worker/`
in both `+page.server.js` and `+page.svelte`. Keep the route and `latency-1` unchanged.

From `app/`, run `npm run check && npm run dev -- --host 127.0.0.1`. Open
`/my-report` and choose **Check result**. Expect **20 requests. p95 260 ms.
2 over budget.** Leave the original queue in place.

## Start a fresh app

For the invoice demo, use Node 24.24.0+ on 24.x, npm 11 and Bash or Zsh.
Start in a new private directory with room for `app` and `invoice-worker`.
The add-on works with SvelteKit 3 and the default `src/routes` directory.

The [community add-on](https://svelte.dev/docs/cli/community) runs code
from npm. Review [the add-on](index.mjs) and [its three files](files).
Confirm the download only if the prompt names
`@primitivesystemsdev/first-worker` at `0.51.0`. Stop if any step fails.

```sh
npx --ignore-scripts sv@1.12.1 create app --template minimal --types ts --package-manager npm --no-install --add '@primitivesystemsdev/first-worker@0.51.0=page:invoice' &&
cd app &&
test -f src/routes/first-worker/+page.server.js &&
npm install --ignore-scripts &&
npm run check &&
npm run dev -- --host 127.0.0.1
```

Open `/first-worker` on the local URL Vite prints. For a new trial, run the
setup command shown on the page in a second terminal from `app/`. It uses
the 0.28.0 generator to create `../invoice-worker` without starting a worker
or saving a request. Review `../invoice-worker/report.mts` and
`../invoice-worker/first-job/job.json`, then reload and [try the form](#stop-and-resume).
If you've already saved work, restore the original directory and queue.

For this page, choose **Invoice demo** at the last step of the
[interactive menu](#choose-the-report-in-the-svelte-cli).

To use a local checkout, replace the package after `--add` with
`"file:/absolute/path/to/examples/own-function/sv=page:invoice"`. The CLI puts that path
in `app/README.md`. Remove it before sharing the app.

## Add the page to an existing trial

Found First Worker in the **Add-ons** dock? For the invoice demo, use an
interactive terminal. Svelte CLI 1.12.1 asks you to confirm the community
download even with `--no-install`. If you saw
`No terminal is attached`, check for an existing route before trying again.

Use a trusted SvelteKit 3 trial with an unused `src/routes/first-worker`.
Check that the sibling `invoice-worker` is yours or that the path is empty.
The form loads code from that folder when you save or check the report.
The CLI may run the project's formatter. From the app directory, run

```sh
npx --ignore-scripts sv@1.12.1 add '@primitivesystemsdev/first-worker@0.51.0=page:invoice' --no-install --package-manager npm
```

Run the install, check and dev commands above. If you already have the
sibling sample worker, skip setup and keep its queue in place.

## Stop and resume

1. Open `/first-worker` on the local URL Vite prints. Choose **Save request**.
   Wait for **Saved**. Stop Vite with Ctrl+C.
2. From `app/` run `node ../invoice-worker/first-job/worker.mjs work-next --id svelte-demo-1`.
3. Restart `npm run dev -- --host 127.0.0.1`, open `/first-worker` and choose
   **Check result**. Expect **3 invoices total 250 cents.**

If the save reply was lost, choose **Check result** first. Checking alone
never saves work. Keep the worker and its SQLite file together outside
the app. This page shares one synthetic ID and has no sign-in. Keep it on
localhost. For real reports, [scope each ID to a
verified owner](../README.md#serve-a-report-from-a-node-app) and use a new
ID for changed input. This setup needs one machine and persistent local
storage. Avoid it on edge runtimes, ephemeral disks or separate replicas.

## Use your own report

No app yet? [Start a new one with the report page](#start-a-new-app-with-a-report-page).
Otherwise use a trusted SvelteKit 3 app with `src/routes`, npm 11 and
Node 24.24.0+ on 24.x. The add-on adds Node types if they're missing.
This adds `/my-report` and a separate worker outside Vite. The form shares
one reviewed input and one fixed ID. Use synthetic data on a private
machine with persistent local storage. There is no sign-in.

To keep both in one repository, start with the app in a subdirectory
such as `repo/app/`. You'll create `repo/my-report/` alongside it.
If the app is the repository root, `../my-report` is outside it. The
app's `#lib` mapping doesn't apply to the sibling report.

Stop Vite. Work from the app root in Bash or Zsh. If `../my-report` already
exists, stop and keep it intact. If you just added **My own report**,
run `npm install --ignore-scripts`, review both page files and
[prepare the worker](#prepare-the-worker).

### Add the report page

Start with a clean working tree and an unused `src/routes/my-report`.
Review [the add-on](index.mjs), [the form](my-report/+page.svelte)
and [the server actions](my-report/+page.server.js). Svelte CLI can run
the project's formatter. In an interactive terminal, run

```sh
npx --ignore-scripts sv@1.12.1 add '@primitivesystemsdev/first-worker@0.58.0=page:report' --no-install --package-manager npm
```

Check for `@primitivesystemsdev/first-worker` at `0.58.0` before confirming
the community download. Keep the package and `=page:report` together as
one argument. This selects **My own report**. The older `0.29.0` add-on
installs only the invoice demo.

Alternatively, skip the command, create `src/routes/my-report` and copy the
two linked page files there with their original names. If `@types/node` is
missing from `package.json`, add `"@types/node": "^24.0.0"` to `devDependencies`.

After either method, run `npm install --ignore-scripts` from the app root.

### Prepare the worker

From the app root, check that `src/routes/my-report` contains both
`+page.svelte` and `+page.server.js`. Review both files and any other
changes to an existing app. [Already tried saving?](#save-a-report-in-sveltekit-and-run-it-after-the-app-stops)
Skip setup and check the original request.

**Try the 20-request latency report.** Use a private project folder
containing `app/`. Only continue if you want to add `my-report/` beside it.
For your own function or the CSV exercise, [prepare your own report](#prepare-your-own-report).

Save [report-worker.zip](https://github.com/primitivesystemsdev/examples/releases/download/report-worker-cf0499f7/report-worker.zip)
beside `app/` without unpacking it. From `app/`, run this once in Bash or Zsh.
On Linux you can replace `shasum -a 256` with `sha256sum`.

```sh
(
  set -eu
  umask 077
  cd ..
  test -f app/src/routes/my-report/+page.server.js
  test -f app/src/routes/my-report/+page.svelte
  for dir in my-report report-worker; do
    if [ -e "$dir" ] || [ -L "$dir" ]; then echo "Keep the existing $dir. Stop here."; exit 1; fi
  done
  printf '%s  report-worker.zip\n' 52c21bbaa56549849072186d5d075da2e7f295dd33168f37eff99eec232b8dbd | shasum -a 256 -c -
  unzip -qn report-worker.zip
  mv report-worker my-report
)
```

Stop on any error. Review `../my-report/report.mts` and `../my-report/sample.json`.
The worker is ready. Skip the generator, `report-demo.mjs` and `demo-1`.
[Save from the page](#save-from-the-page) using `latency-1`.

#### Prepare your own report

Create the sibling folder once. Stop if this fails.

```sh
mkdir -m 700 ../my-report
```

Put a self-contained [report.ts](../src/report.ts) exporting `buildReport`
and [sample.json](../sample.json) in `../my-report/`. Use the linked
latency example or your own reviewed function and fixed JSON input.
If your function returns CSV text, [set up the download](#download-a-saved-csv)
before continuing. For other output, change the field checks and summary in
`+page.server.js` before saving anything. Return only fields you want to show.

If the repository's `package.json` sets `"type": "commonjs"`, the linked
`report.ts` will fail to load. Before generating the worker, create
`../my-report/package.json` containing `{"private":true,"type":"module"}`.
This keeps the module setting local to the new report folder.

Generate the worker once. This downloads the CLI from npm.
The page saves and reads `latency-1`. Skip the `demo-1` commands printed
by the CLI. They would start a separate report the page can’t see.

```sh
(cd ../my-report &&
  npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.58.0 --init --from './report.ts#buildReport')
```

#### Save from the page

Review `../my-report/first-job/job.json` and the worker. From
`app/`, run `node ../my-report/first-job/worker.mjs check-module` to import
the module without calling the report. Stop unless it prints
`{"status":"loaded"}`. Then run `npm run check && npm run dev -- --host 127.0.0.1`.
Open `/my-report` on that address and choose **Save request** once.
**Check result** confirms the same input without creating a request.
If a save or worker reply goes missing, choose **Check result** or
[confirm the original request](#save-a-report-in-sveltekit-and-run-it-after-the-app-stops)
from `app/`. Skip pickup if it already succeeded. On a conflict or error,
stop and keep the original files. Even a newline changes the input.

When the page says **Saved**, stop Vite. With no other worker running,
choose one of the two ways below to finish just that request from `app/`.
This runs your code with your permissions.

```sh
node ../my-report/first-job/worker.mjs work-checked latency-1 --timeout-ms 60000 < ../my-report/sample.json
```

For a package script, merge this entry into `scripts` in `app/package.json`
if the name is free. Use `npm run worker:report` from `app/` **instead of**
the command above. It finishes the same saved request and exits.

```json
{
  "worker:report": "node ../my-report/first-job/worker.mjs work-checked latency-1 --timeout-ms 60000 --input-file ../my-report/sample.json"
}
```

Restart Vite on the same host and choose **Check result**. The default shows
**20 requests. p95 260 ms. 2 over budget.** For a different function, use
a fresh worker folder and update the server paths. Give new input a new ID
in both the server and the command. Keep the old queue and exact input.

### Download a saved CSV

Set `offerCsv` to `true` in `+page.server.js` only if `buildReport` returns
one CSV string safe to share in full. Checking sends the entire file to
the page. Already saved a CSV? Keep the original worker, ID and input
unchanged. Choose **Check result** without saving or running it again.

For a fresh trial with the latency sample, rename `buildReport` to `measure` in
your copy of `report.ts` and append this function before generating the worker.

```ts
export function buildReport(input: Samples) {
  const { requests, p95Ms, overBudget } = measure(input);
  return `requests,p95_ms,over_budget\n${requests},${p95Ms},${overBudget}\n`;
}
```

Continue at **Generate the worker once** above. After the restart, choose
**Check result**, then **Download report.csv**. The sample is 37 bytes.
Compare the SHA-256 shown on the page with `shasum -a 256 report.csv` on
macOS or `sha256sum report.csv` on Linux. The worker receipt hashes the
JSON string, including quotes and escapes. The download contains the
original UTF-8 text.

## Import an invoice CSV

One local operator can save a staged upload, close SvelteKit and check how
far the worker got. Use a private macOS or Linux machine, Node 24.24+ on
24.x, npm 11 and a trusted SvelteKit 3 dev app. Keep the worker, uploads
and SQLite files on persistent disk outside the app and its Vite workspace.
There is no sign-in. Don't deploy the page or share the dev server.

Stop Vite. Review the [add-on](index.mjs), [page](csv-import/+page.svelte)
and [server actions](csv-import/+page.server.js). Start with a clean app
and an unused `src/routes/csv-import`. If you already selected **Import an
invoice CSV**, skip installation. Otherwise confirm only
`@primitivesystemsdev/first-worker` at `0.66.0` when prompted.
Svelte CLI can run your formatter.

```sh
npx --ignore-scripts sv@1.12.1 add "@primitivesystemsdev/first-worker@0.66.0=page:import" --no-install --package-manager npm
```

Releases through 0.63.0 lack the option. You can instead copy both linked
page files into the unused route and add `@types/node` 24 if missing.
Check both files exist, review the changes and run `npm install --ignore-scripts`.

From `$HOME`, [install the 1.10.0 worker](../../../docs/csv-batch-worker.md)
in a separate `invoice-trial` folder. It includes `stream/approval.mjs`.
With 1.10.0, skip the add-on’s suggestion to copy the helper.
Return here before staging. If you already use 1.9.0, keep the original
folder and databases. Review and copy only the missing
[approval.mjs](../../csv-import-worker/stream/approval.mjs) into
`csv-batch-worker/stream/`.

**New upload only.** In `invoice-trial/csv-batch-worker/`, stage a
[supported file](../../csv-import-worker/stream/INSTALL.md#stage-a-new-file)
under the unused ID `april`. You can [create 501 sample invoices](../../../docs/csv-batch-worker.md#try-501-invoices)
first. Adjust the example paths throughout.

```sh
CSV_IMPORT_FILE="$HOME/Downloads/April invoices.csv"
node stage.mjs april "$CSV_IMPORT_FILE" &&
node stage.mjs april "$CSV_IMPORT_FILE" --verify
```

Require `matches`. Keep both copies unchanged. From your app root, start
SvelteKit with both absolute paths. The actions run the worker's local
verification and receipt commands with your permissions.

```sh
CSV_IMPORT_DIR="$HOME/invoice-trial/csv-batch-worker" \
CSV_IMPORT_FILE="$HOME/Downloads/April invoices.csv" \
npm run dev -- --host 127.0.0.1
```

Open `/csv-import` at the printed address. Choose **Save request** once
for a new upload. After a restart or lost reply use **Check progress**.
The page checks the original file, staged copy and saved checkpoint.
It never starts a batch. A commit may be ahead of its checkpoint.

With no other importer running, review from the worker folder.
The app can be closed. Set the path again in a new terminal.

```sh
CSV_IMPORT_FILE="$HOME/Downloads/April invoices.csv"
node stream/approval.mjs review april "$CSV_IMPORT_FILE"
```

Stop on any error or `imported`. Check the total against your records.
For 501 invoices the first review should return `april:0:500`. Only if you
approve exactly that range, run

```sh
node stream/approval.mjs approve april "$CSV_IMPORT_FILE" april:0:500
```

Lost the reply? Review first. Retry only the **same** approved range.
The plain `work --once` command can advance another batch. Check the
page again. At 500, review once more. Only if it returns `april:500:501`
and you separately approve the final invoice, run

```sh
node stream/approval.mjs approve april "$CSV_IMPORT_FILE" april:500:501
```

Check for 501 imported. Earlier batches stay committed on error.
[Recover in the original folder](../../csv-import-worker/stream/README.md#retry-one-approved-batch).
