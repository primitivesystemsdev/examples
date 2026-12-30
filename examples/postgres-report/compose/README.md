# Recover an overdue bills report after losing the reply

**No Docker?** [Check the saved count with PGlite](../pglite/README.md). It runs the same query in one process and discards the database on exit.

With a local Docker engine, recent Docker Compose v2 or later and a POSIX shell, run one command from the folder containing `run.sh`. In the examples checkout, that’s `examples/postgres-report/compose/`.

```sh
sh run.sh
```

A successful run exits zero and prints this line on stdout after cleanup.

```json
{"status":"verified","id":"due-1","alice":2,"bob":1}
```

The first build downloads pinned Node and PostgreSQL images and installs the locked npm packages with lifecycle scripts disabled. No host Node.js, PostgreSQL, database credentials or Primitive account are needed.

## What happened?

1. [The check](check.mjs) verifies First Worker 0.55.0 and runs `primitive-first-worker --init --postgres --report './bills.mts#buildReport'` in the container. It loads the [copied query](bills.mts), applies the generated schema and seeds five synthetic bills.
2. Alice submits `due-1`. The caller discards the JSON reply. A fresh process confirms the same ID and original cutoff and sees `pending`. Changing the cutoff returns `conflict`. Bob sees `missing` until he submits his own request with that ID.
3. Two separate `node postgres-worker/server/service.mjs --once` invocations finish the jobs. Confirmation returns two overdue bills for Alice and one for Bob. A paid bill and a bill due exactly on December 1 are excluded.

[The runner](run.sh) uses a new random Compose project and a disposable database login. PostgreSQL 17 and the worker share loopback, with no published ports or external network at runtime. The database and generated worker live in memory. No host files are mounted. On exit, the runner checks the random label for this run and removes its containers, their anonymous volumes and the temporary application image by ID. Docker can retain base images and build cache.

If a lookup fails, the runner stops. Check stderr. An unavailable Docker engine or a forced shutdown can leave resources behind. Review the `dev.primitivesystems.bills-run` label before removing anything. A new run starts empty. To keep a real request, [use the PostgreSQL setup guide](https://github.com/primitivesystemsdev/examples/blob/308a5e9aea03124170ef45cfb665c1dcf8a2e903/examples/postgres-report/README.md#use-your-own-tables) and authorize the signed-in account on every submission and read.
