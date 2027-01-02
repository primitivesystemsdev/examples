# Resume an order export between pages

A report can finish its first page before the second page starts. Save the
calculation for each page separately and check the original request before
doing more work. You can try the whole example locally without a database
server or a Primitive account.

The two small fixtures stand in for an immutable export. Each page contains
whole orders. Order `b` appears on both. [The calculation](./orders.mts)
sums line items in integer cents and returns one row per order on that page.
It can repeat without writing a file. Keep the Parquet writer outside the
worker. For small reports that can stop with the caller, run the calculation
inline. Reuse an existing queue if it already meets your needs. If an
order's lines span pages, deduplicate by a stable line ID across the whole
snapshot before calculating order totals.

## Save the two pages

Use a fresh private copy on one persistent local disk on macOS or Linux.
Use npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Make sure
`node` on PATH is that runtime. If you also have the companion efmesh
example, put this folder at `examples/streaming-ingest/worker/` in a
disposable checkout **before setup**. All steps below run in this folder.

Review the fixtures, calculation and tests. Run one command at a time.
Stop on any error. The plan command downloads and runs the CLI. Approve
that first and choose an unused private path for the plan. Keep it out
of Git. If you already tried to save an order page, skip setup and
[check the original IDs](#stop-between-pages).

```sh
node --test orders.test.mjs
```

```sh
(umask 077 && set -C && npx --yes --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.100.0 --plan-function './orders.mts#summarize' > worker-plan.json) &&
cat worker-plan.json
```

For a new queue only, require `schemaVersion: 1`, `stop: true` and
`setupAuthorized: false`. Compare `entrySha256` to the SHA-256 of the
reviewed `orders.mts`. Stop if `first-job/` exists. After approving the
plan, create the worker from the same cached package.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.100.0 --init --from './orders.mts#summarize'
```

Check the new folder before you edit or run anything in it.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.100.0 --check-function-setup './orders.mts#summarize' < worker-plan.json
```

Require exit 0, `planMatches: true` and `checkedFiles: 12`. On a mismatch,
keep the plan and folder intact. The check doesn't cover dependencies.
Review `first-job/job.json`, the generated worker and your calculation. The module check imports your
code with your permissions. Expect `loaded`, then `pending` for each new ID.

```sh
node first-job/worker.mjs check-module
node first-job/worker.mjs request orders-1 --input-file page-1.json
node first-job/worker.mjs request orders-2 --input-file page-2.json
```

Keep the original directory, IDs, code and input bytes. Each input and
result must fit in 256 KiB. Stop on any error. If you lose a receipt,
confirm that ID in the same folder before deciding what to do.

## Stop between pages

Check the saved request before running either page. For each `confirm`,
continue to `work-checked` only if it prints `pending`, you approve the
calculation and no other worker is active. A `succeeded` page is already
saved. Skip its work command. Stop on `conflict` even at exit zero, or
on an unknown status. Keep the original queue for investigation.

```sh
node first-job/worker.mjs confirm orders-1 --input-file page-1.json
```

```sh
node first-job/worker.mjs work-checked orders-1 --input-file page-1.json
```

Close the terminal, reopen the original folder and check both IDs.
Expect `succeeded` for page one and `pending` for page two.

```sh
node first-job/worker.mjs confirm orders-1 --input-file page-1.json
node first-job/worker.mjs confirm orders-2 --input-file page-2.json
```

```sh
node first-job/worker.mjs work-checked orders-2 --input-file page-2.json
```

After both succeed, inspect [the reader](./read-page.mjs). It calls
`result-checked` for the saved ID and exact source file without running
the calculation. Check the two responses together.

```sh
node check-pages.mjs
```

Expect `Two checked pages, three orders, 1000 cents.` Counting every
row without checking the overlapping order would add 250 cents.

## Feed the two responses to efmesh

Use the [tested copy of the streaming ingest example](https://github.com/primitivesystemsdev/efmesh/tree/6003770f18e28ddef2150292aa299b47f0794fdc/examples/streaming-ingest)
from [efmesh #82](https://github.com/avytheone/efmesh/pull/82). Start from
that revision in a fresh private checkout. Review its setup and install
the pinned dependencies with Bun at the repository root. DuckDB may need
to download the DuckLake extension on first use.

Keep `worker/` local. Run this from its parent, `examples/streaming-ingest/`,
with no previous `landing/`, state or lake. A published export would skip
both reads. Use these responses in place of the example's `bun load.ts`.

```sh
bun -e '
  import { Effect } from "effect"
  import { land } from "./load.ts"
  import { readPage } from "./worker/read-page.mjs"
  console.log(await Effect.runPromise(land("landing", readPage)))
'
```

The loader saves each completed Parquet page. After an interruption,
run the same Bun command again, on the same disk with the same files.
A saved worker result alone doesn't mean its page reached disk.

Only after `published` or `already published`, review the backfill and
apply it to the disposable local environment.

```sh
bun ../../src/bin.ts plan dev
bun ../../src/bin.ts apply dev --yes
bun ../../src/bin.ts plan dev
```

The first plan includes closed days since 1 January 2026, even empty
days. Expect `core.orders` to build and the next plan to report no changes
on the same UTC date. New files won't reopen completed intervals.
