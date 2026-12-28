---
name: primitive-postgres-report
description: Use the installed First Worker package to move a slow live PostgreSQL report out of a web request with your own TypeScript query, or recover it after a lost reply.
license: MIT
---

# Move a live report out of a request

Keep any working queue. Leave quick queries inline.

**Submitted or unsure?** Skip setup and submission. [Check the original](#check-the-original).

Each block works in a new shell. Replace example values.

## Create the worker

Use Bash or Zsh, Node 24.24+ on 24.x or 26.15.1+ on 26.x, and a trusted app with First Worker 0.55.0 installed. Read the [package README](../../examples/postgres-report/README.md).

Review the module. It needs one self-contained file, a named export, only parameterized `SELECT`s and `job.owner` bound in every query.

Keep an existing `postgres-worker/`. Otherwise, ask before writing files. This copies the module offline without loading it.

```sh
cd '/absolute/app' &&
test ! -e postgres-worker && test ! -L postgres-worker &&
cli="$(node --no-global-search-paths -e '
  const pkg = "@primitivesystemsdev/first-worker"
  const script = "examples/first-worker.mjs"
  const file = require.resolve(pkg + "/package.json")
  const { name, version, bin } = require(file)
  const found = bin?.["primitive-first-worker"]?.replace(/^\.\//, "")
  if (name !== pkg || version !== "0.55.0" || found !== script) {
    console.error(`Need ${pkg}@0.55.0. Check ${file}.`)
    process.exitCode = 1
  } else console.log(require("node:path").join(file, "..", script))
')" &&
node "$cli" --init --postgres --report './src/bills.mts#buildReport'
```

Review the generated code. Ask before this loads the module.

```sh
cd '/absolute/app' && node postgres-worker/server/report.mjs
```

## Try, then connect

Use the README's sample query and synthetic rows in a fresh disposable database for the trial. An app-specific query needs its own fixtures. Ask before installing the driver or creating the database. Record the folder, database, owner, ID and input file, then submit once with approval.

For app integration, follow **Use your own tables**. Verify access on every call. Bind the owner from the signed-in session, validate input and send 202 only after a confirmed pending save. Use the app’s normal migration and deployment process.

## Check the original

For live reports, use the app's authenticated `confirm` with the original owner, ID and input. For the local trial, restore the exact host, port, user and database in each shell. Stop if unsure. This only reads.

```sh
cd '/absolute/original/parent' &&
test "$PGDATABASE" = primitive_worker_demo && test -n "$PGHOST" &&
node postgres-worker/server/demo.mjs confirm due-1 alice < sample.json
```

- For `succeeded`, use the saved result.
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
