# Run a TypeScript report after a tus upload

A customer uploads weekly sales counts. The last chunk arrives, the connection drops,
and a retry fires the finish hook again. Should the app start two reports?

[The adapter](./uploads.mts) saves the owner and exact file bytes in SQLite.
Only the first insert calls First Worker. A repeated hook or a page refresh checks
the original job. The [report](./report.mts) can run again after a crash because
it only calculates numbers.

Use this with a small, approved JSON file on one private, persistent disk.
Keep fast reports inline and keep an existing queue that meets the deadline.

## Try the failure cases

With permission to run the code, use Node 24.24+ on 24.x or 26.15.1+ on 26.x.

```sh
node --test uploads.test.mjs
```

The tests use real SQLite with stand-ins for tus and the worker client. They cover
overlapping callbacks, reopening after a lost reply, changed data, wrong owners,
incomplete uploads and a request that never arrived.

## Run one upload locally

Use a fresh, private app folder on macOS or Linux with npm 11. Copy these files
there. Use synthetic data only. Record the absolute path and keep the folder.
If you've already tried `save`, skip setup and use **Check after a restart**.

The lockfile pins First Worker 0.101.0, `@tus/server` 2.4.19 and
`@tus/file-store` 2.1.4. Review the code and dependencies before installing.
Use a new directory without a prior plan or worker. With approval, install the dependencies.

```sh
npm ci --workspaces=false --ignore-scripts --no-audit --no-fund
```

Save the proposed file list without creating the worker.

```sh
(set -C; ./node_modules/.bin/primitive-first-worker --plan-function './report.mts#buildReport' > worker-plan.json)
```

Read `worker-plan.json`. Expect 12 files under `first-job/` and `setupAuthorized: false`.
Stop and get approval for those files. Then run both steps and require
`planMatches: true` with 12 checked files.

```sh
./node_modules/.bin/primitive-first-worker --init --from './report.mts#buildReport' &&
  ./node_modules/.bin/primitive-first-worker --check-function-setup './report.mts#buildReport' < worker-plan.json
```

Review the files and get permission to run the module's top-level code.
Check the import and stop unless it loads. Keep the worker off for now.

```sh
node first-job/worker.mjs check-module
```

With approval, run the demo once. It sends a creation `POST` with data and
a second, empty `PATCH` at the final offset through the real tus handler.
Both call the finish hook. The requests stay in memory and no port opens.
Only this synthetic demo uses a fixed upload ID.

```sh
node demo.mjs save
```

Expect `{"status":"pending"}`. Close the terminal. Keep `sample-upload/`,
`first-job/` and all code unchanged.

## Check after a restart

Wait for any save to settle. Return to the same folder with the same account and disk.
Check even if the save reply went missing.

```sh
node demo.mjs check
```

If the answer is `pending`, get approval and make sure no worker is active.
Process only this upload. On success, run the check again.

```sh
id=0123456789abcdef0123456789abcdef
node first-job/worker.mjs work-checked "tus-$id" --timeout-ms 120000 --input-file "sample-upload/files/$id" &&
  node demo.mjs check
```

For `succeeded`, expect `{"status":"succeeded","totals":[6,16]}`. Skip pickup.
Each row is one item's history. Drawing eight independent weeks uniformly from that
row, the report finds the smallest total covering at least 90% of outcomes. It counts
the combinations exactly. This tiny sample just exercises the handoff.

After an interrupted pickup, go back to `check`. Stop on a missing record, a conflict,
an error or an unexpected answer. Keep the files and investigate. Never repeat
`save` to check.

## Connect an existing tus server

Use the default FileStore and fresh, immutable server IDs. After authorization and
validation, load the owner's ID, upload ID and SHA-256 from a trusted app record.
Never take them from the uploader's metadata. Keep files unchanged. The adapter
accepts at most 256 KiB of UTF-8 JSON, with 1–2,000 rows of 1–16 integer counts
from 0 to 500. Keep each worker queue paired with its original app database.

Use a dedicated SQLite connection in autocommit mode. Run `initialize(db)` once
on a new database. In the server, import `* as client` from `./first-job/client.mjs`
and `{ finish, check }` from `./uploads.mts`. Pass your existing store as `store`.
Here `approvedUpload` is your app's lookup and access check.

```js
async function onUploadFinish(req, upload) {
  const ref = await approvedUpload(req, upload.id);
  if (ref.id !== upload.id) throw new Error("Wrong upload.");
  await finish(db, client, store, ref);
}
```

A tus success response describes the upload. Use a separate authorized read
with `await check(db, client, ref)` for report status. Recheck access before
sharing results. Keep external effects out of the worker.

**What can still go wrong?** A new upload ID is a new report, even for identical
files. After a lost reply, a client might only check the offset with `HEAD`.
If the finish hook never ran, reconcile completed uploads against the app’s
approval records. If the process stopped after the app insert but before the worker
accepted the request, the read can return `unknown`. There is no atomic commit
across the two databases. In that case stop and inspect the original records.
For automatic recovery use one transactional queue that can commit with your app.
