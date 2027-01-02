---
name: primitive-postgres-report
description: Use when moving a slow TypeScript report on your own PostgreSQL tables into a background job with First Worker, or checking the original request after a timeout. For the sample monthly orders report, use the Next.js or TanStack Start guide.
license: MIT
metadata:
  purpose: Use the installed First Worker package to move a slow query on your own PostgreSQL tables out of a web request, or check the original report after the tab closes or a reply is lost. Use the Next.js or TanStack Start examples to check a saved request.
---

# Move a live report out of a request

Keep any working queue. Leave quick queries inline.

**Submitted or unsure?** Skip setup and submission. [Check the original](#check-the-original).

Each block works in a new shell. Replace example values.

## Create the worker

Use Bash or Zsh, Node 24.24+ on 24.x or 26.15.1+ on 26.x, and a trusted app with First Worker 0.103.0 installed. Choose one path before setup.

- **Fresh trial.** Use a separate private app and run the block below as written. `--bills` copies the package's reviewed [overdue bills query](../../examples/postgres-report/README.md#try-a-query). You don't need to create `bills.mts`.
- **Existing report.** Change the block's last line to `node "$cli" --init --postgres --report './src/bills.mts#buildReport'` with your own path and export. Keep the quotes for a Next.js path such as `'./src/app/(finance)/reports/[id]/bills.mts#buildReport'`. Your source file stays in place.

Review your own module before setup. It needs one self-contained `.mts` file, a named export, only parameterized `SELECT`s and `job.owner` bound in every query.

With default `pg` parsers, `count(*)` returns a string and a `date` returns a JavaScript `Date`, which fails the JSON check.

- For a numeric count up to 2,147,483,647, select `count(*)::int AS overdue`. For larger counts, keep the string.
- For a calendar date, select `to_char(min(opened_on), 'YYYY-MM-DD') AS oldest`.

Keep an existing `postgres-worker/`. Otherwise, ask before writing files. Both options work offline without loading the module, connecting to PostgreSQL or running the report.

Keep `worker_install=app` for an app dependency. Change it to `worker_install=pi` only for an explicitly reviewed `pi install --local` in this trusted project. In `pi` mode, the `cd` path must be the folder containing `.pi/`.

```sh
worker_install=app &&
cd '/absolute/app' &&
test ! -e postgres-worker && test ! -L postgres-worker &&
cli="$(node --no-global-search-paths -e '
  const pkg = "@primitivesystemsdev/first-worker"
  const script = "examples/first-worker.mjs"
  const install = process.argv[2]
  if (install !== "app" && install !== "pi") throw new Error("Set worker_install to app or pi.")
  const file = install === "pi"
    ? require("node:path").resolve(".pi/npm/node_modules", pkg, "package.json")
    : require.resolve(pkg + "/package.json")
  const { name, version, bin } = require(file)
  const expected = process.argv[1]
  const found = bin?.["primitive-first-worker"]?.replace(/^\.\//, "")
  if (name !== pkg || version !== expected || found !== script) {
    console.error(`Need ${pkg}@${expected}. Check ${file}.`)
    process.exitCode = 1
  } else console.log(require("node:path").join(file, "..", script))
' 0.103.0 "$worker_install")" &&
node "$cli" --init --postgres --bills
```

Review the generated code. For a trial, compare `postgres-worker/server/query.mts` with **Try a query** in `postgres-worker/README.md`. For your own report, it must match your source file. Ask before this loads the module.

```sh
cd '/absolute/app' && node postgres-worker/server/report.mjs
```

Expect `loaded`. You haven't needed a database or driver so far. Stop here if you only wanted to inspect the worker or check that the module loads. The SQL is still untested and no request is saved.

## Try, then connect

To run the trial, you need PostgreSQL 17 and a fresh disposable database. Open the generated `postgres-worker/README.md` and start at **Prepare a disposable database**. It has the table SQL, synthetic rows, input and submit command.

Ask before installing the driver, which needs npm's registry or cache, and before creating the database. Record the folder, database, owner, ID and input file, then submit once with approval. Stop at `pending` and use the [local trial check](#check-the-original) below.

Your own query needs its own tables, synthetic rows and input. For app integration, follow **Use your own tables** in the same README. Verify access on every call. Bind the owner from the signed-in session, validate input and send 202 only after a confirmed pending save. Use the app’s normal migration and deployment process.

`--bills` and `--report` both create `postgres-worker/server/queue.mjs` without `server/route.mjs`. Import `submit` and `confirm` from `queue.mjs` in server code. Connect the closest [app example](#check-the-original). Don't use `--nextjs` or `--tanstack` here. They set up the monthly sample orders.

## Check the original

For live reports, use the app's authenticated `confirm` with the original owner, ID and exact input. Keep the original database, schema and query module. Changing the module or export selects another queue.

If the app has no check, ask before adding one from the closest example. Import the original `queue.mjs`. Keep your module unchanged. Adapt the copied code to its input and result.

- For a **Next.js Server Action**, [connect `app/bills/actions.ts`](https://github.com/primitivesystemsdev/examples/blob/b5364b2daad5a0721d0d6f1fe2cf16e862be82da/examples/next-postgres/bills/README.md#connect-an-approved-billing-statement), then [check saved overdue bills](https://github.com/primitivesystemsdev/examples/blob/b5364b2daad5a0721d0d6f1fe2cf16e862be82da/examples/next-postgres/bills/README.md#check-from-another-tab-or-device) with only `checkBills(id)`.
- For a **Next.js Route Handler**, [connect `app/api/backlog/[id]/route.ts`](https://github.com/primitivesystemsdev/examples/blob/b5364b2daad5a0721d0d6f1fe2cf16e862be82da/examples/next-postgres/backlog/README.md#connect-the-route) for unanswered tickets. If POST loses its reply, [check the same ID with GET](https://github.com/primitivesystemsdev/examples/blob/b5364b2daad5a0721d0d6f1fe2cf16e862be82da/examples/next-postgres/backlog/README.md#check-the-request).
- In **TanStack Start**, [connect `src/routes/api.bills.$id.ts`](https://github.com/primitivesystemsdev/examples/blob/b5364b2daad5a0721d0d6f1fe2cf16e862be82da/examples/tanstack-postgres/README.md#check-overdue-bills-in-tanstack-start) and its listed files. After a lost reply, [**Check overdue bills**](https://github.com/primitivesystemsdev/examples/blob/b5364b2daad5a0721d0d6f1fe2cf16e862be82da/examples/tanstack-postgres/README.md#start-once-and-check-from-a-fresh-tab) sends only GET.

App checks can also return `unknown` or `denied`. On `unknown`, check again later. On `denied`, stop and verify access.

For the local trial, restore the exact host, port, user and database in each shell. Stop if unsure. This only reads.

```sh
cd '/absolute/original/parent' &&
test "$PGDATABASE" = primitive_worker_demo && test -n "$PGHOST" &&
node postgres-worker/server/demo.mjs confirm due-1 alice < sample.json
```

- For `succeeded`, use the saved result. The sample returns `{"overdue":2}` and the trial is complete.
- For `pending`, wait for any running worker, then check again.
- On `conflict`, `missing`, `failed` or an error, stop and verify the original values. Never resubmit or change the ID.

Only for a `pending` local trial with no worker running, ask to run one pass. It executes the oldest eligible request, perhaps not yours.

```sh
cd '/absolute/original/parent' &&
test "$PGDATABASE" = primitive_worker_demo && test -n "$PGHOST" &&
node postgres-worker/server/service.mjs --once
```

Always check again. Don't loop.

Never request credentials. Keep connection details and customer rows out of chat and logs.
