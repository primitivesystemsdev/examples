# Export selected rows across DataTables server pages

A warehouse manager picks five items across four pages, then searches for West. Ten rows are on screen. Only one is selected there. The CSV should have **four** rows in the current stock order. The earlier East selection should stay out.

[DataTables Select](https://datatables.net/extensions/select/examples/initialisation/server-side-processing.html) tracks IDs across pages and filters. [Capture the selection](table.mjs) before the first await. The server checks the IDs against the account supplied by the server, keeps the filter and sort, and drops pagination. [One query](report.mjs) supplies both the page and the export.

Keep a quick export inline. Use this pattern when preparing each item takes time and the request needs to survive a restart. The example uses synthetic inventory on one private, persistent disk.

**Already submitted or unsure?** Don’t set up or submit again. [Reopen the browser export](#reopen-the-browser-export) or [check the original terminal request](#recover-pick-1).

## Run the offline check

Review the files, then run this from the examples checkout root on macOS or Linux with Node 24.24+ on 24.x or 26.15.1+ on 26.x.

```sh
node examples/grid-snapshot/check.mjs
```

[The check](check.mjs) uses DataTables API fixtures and a real generated First Worker. It drops a reply, reads the request in a fresh process, runs the worker, and compares the CSV byte for byte. A second export checks all 2,000 selected rows. Both use a disposable SQLite queue. No listener, browser, account or package download is needed.

## Try it in Chrome

Use a new private directory on one machine for this exercise. It has one synthetic account and room for one export. Anyone with access to the local server can act as that account. Use only the sample inventory, keep the server on loopback and stop it when done.

For an existing request or a missed reply, skip setup and [reopen the browser export](#reopen-the-browser-export). The terminal example below uses a separate folder.

From the checkout root, with Node and npm 11, review [the server](serve.mjs), [the page](inventory.mjs) and [the report](report.mjs). With permission to create the folder and download the packages, run in Bash or Zsh on macOS or Linux. Stop on any error.

```sh
umask 077
mkdir "$HOME/grid-browser" &&
  cp examples/grid-snapshot/{index.html,inventory.css,inventory.mjs,table.mjs,serve.mjs,exports.mjs,report.mjs} "$HOME/grid-browser/" &&
  cd "$HOME/grid-browser" &&
  npm install --prefix . --workspaces=false --ignore-scripts --no-audit --no-fund --save-exact jquery@3.7.1 datatables.net@2.3.5 datatables.net-select@3.1.3 &&
  npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.95.0 --init --from './report.mjs#buildCsv'
```

Check `first-job/job.json` against the reviewed file and export. Skip the generated demo commands. Review the worker before starting the server.

```sh
node serve.mjs
```

Open the printed address in Chrome. Choose **Try five picks** to visit the pages and leave the West filter active. You should see five selections, with only one visible on this page. Choose **Save export** once. Even if the reply gets lost, close the tab and stop the server with Ctrl+C. The server never runs the worker.

### Reopen the browser export

Return to the same directory with the original files and database. If the server stopped, run

```sh
cd "$HOME/grid-browser" && node serve.mjs
```

Open the new address. If the CSV is ready, skip pickup. If you see **Waiting for the worker**, check that no other worker is active. In another terminal, run the following once with permission to execute the report.

```sh
cd "$HOME/grid-browser" &&
  node first-job/worker.mjs work-checked blue-table-1 --input-file blue-table-1.json
```

Choose **Check result**, then **Download CSV**. For the five sample picks, expect `blue-17`, `blue-11987`, `blue-1` and `blue-19` in that order. The last note contains a line break. Inspect the CSV as text. Close the tab and stop the server with Ctrl+C.

Stop if a previous save looks missing, an approval file has no receipt, the files changed or you can’t confirm the outcome. Don’t submit again. A new directory or a new database can’t check the original request.

## Keep one export across restarts

For a new trial only, use Bash or Zsh from the checkout root with npm 11. Stop if the folder exists or any step fails. The last command can download the package.

```sh
umask 077
mkdir "$HOME/grid-trial" &&
  cp examples/grid-snapshot/{demo,exports,report,table}.mjs "$HOME/grid-trial/" &&
  cd "$HOME/grid-trial" &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.95.0 --init --from './report.mjs#buildCsv'
```

Review the generated code and confirm the export and digest in `first-job/job.json`. Leave the worker stopped. Check for `"status":"loaded"` before running the second line once.

```sh
node first-job/worker.mjs check-module
node demo.mjs save
```

The demo keeps `blue-pick-1.json` before requesting work and discards the reply. Close the terminal.

## Recover pick-1

Wait for any save to settle. Use the original private disk, blue account, folder, queue, definition, ID and exact input bytes. Keep all SQLite files together. Stop on a missing file, uncertain restore, conflict or error. An approval file alone cannot prove the request saved. Never repeat setup or save to check.

```sh
cd "$HOME/grid-trial" && node demo.mjs read
```

If verified, skip pickup. Only for `pick-1 pending`, after confirming no worker is active and approving execution, run the following in the same folder. If interrupted, start again with the read above.

```sh
node first-job/worker.mjs work-checked blue-pick-1 --input-file blue-pick-1.json &&
  node demo.mjs read
```

Expect `pick-1 verified. Four selected West rows.` To save a new file, run the first line once. If the file might already exist, run only the second. Require `"status":"verified"` and stop on errors.

```sh
node first-job/save-text.mjs blue-pick-1 blue-pick-1.json selection.csv
node first-job/save-text.mjs --check blue-pick-1 blue-pick-1.json selection.csv
```

## Connect your table

Use [DataTables 2.3.5](https://github.com/DataTables/DataTablesSrc/blob/2.3.5/js/core/core.ajax.js) and [Select 3.1.3](https://github.com/DataTables/Select/blob/3.1.3/js/dataTables.select.js) with a four-column table headed ID, site, units and note.

```js
import { tableOptions, capture } from './table.mjs';

const dt = new DataTable('#inventory', tableOptions({
  url: '/inventory',
  headers: csrfHeaders,
}, DataTable.render.text()));

async function exportClick() {
  const snapshot = capture(dt);
  const id = crypto.randomUUID();
  await reserveForAccount(id);
  await postOnce('/exports/' + id, snapshot);
}
```

Supply the CSRF headers and your own account-scoped storage and authenticated JSON client. On an explicit click, block concurrent clicks, persist the ID before sending, and keep it on errors. After a reload, check that ID with GET. Never reconstruct the selection to recover a reply.

On the server authenticate and authorize each request, enforce same-origin and CSRF checks for writes, cap JSON bodies at 64 KiB, and return private, uncached replies. Map these calls in your app.

- `POST /inventory` returns `page(owner, body)` from [report.mjs](report.mjs).
- `POST /exports/:id` calls `save(owner, id, body)` from [exports.mjs](exports.mjs) once. Return 202 for pending. Keep the input files outside the web root.
- `GET /exports/:id` calls `check(currentOwner, id)`. Resolve the account supplied by the server again on each call to `currentOwner`. For pending return 202. For success serve `csv` as a UTF-8 CSV attachment. Deny missing access and stop on unverified results.

The demo supports individual selections up to 2,000 IDs. Subtractive mode lists exclusions and is rejected. Search is a literal case-insensitive site substring. Stock ties use ascending numeric IDs. Each note gets an apostrophe, including notes starting with whitespace, and double quotes are escaped inside quoted fields. Import notes as text and inspect the file before opening in a spreadsheet. The apostrophe changes the exported value.

For changing inventory, keep an immutable revision accessible to the worker and enforce row access at that revision and at download. This fixture has two fixed accounts and one revision. Keep input and JSON-encoded output within 256 KiB each. For larger exports, [write verified parts](../../python/postgres_reports/readings/compose/README.md).
