# Close the terminal before the worker starts

Alice asks for the number of overdue bills. The app saves her request and
exits. A separate command picks it up. Then a payment arrives. If she opens
the original report again, should it show one bill or two?

Try this on macOS or Linux with Node 24.24+ on 24.x or 26.15.1+ on 26.x and
npm 11. Use a private folder on a local disk. It only needs synthetic data.
[First Worker](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.76.0)
generates the query and queue code. [PGlite](https://pglite.dev/) keeps the
request, bills and result on disk between commands.

**No checkout?** [Download the five files together](https://github.com/primitivesystemsdev/examples/releases/tag/saved-bills-8430bb14).
Verify the ZIP against the release checksum, extract it and open a terminal
in `saved-bills/`. If you've already submitted a request, [check the
original directory](#check-what-survived) before trying anything new.

## Save the request

In this directory, review [the script](installed.mjs) and [the lockfile](package-lock.json).
The install needs npm registry access. The remaining commands run offline.
Run them one at a time and stop on errors.

```sh
npm ci --workspaces=false --ignore-scripts --no-audit --no-fund &&
node installed.mjs start
```

Expect `{"status":"pending"}`. Close the terminal. Even if you missed that
line, skip `start` next time. Open a new terminal in **the same directory**.

## Check what survived

```sh
node installed.mjs confirm
```

Expect `{"status":"pending","now":2}`. The request is saved. Nothing
automatically starts a worker. Look at `query.mts`, `schema.sql` and
`queue.mjs` in `saved-report-demo/postgres-worker/server/` before continuing.

```sh
node installed.mjs work &&
node installed.mjs confirm
```

The worker prints `{"status":"succeeded"}`. Confirmation shows
`{"status":"succeeded","saved":2,"now":2}`. Running `work` again is idle.

## Record a payment

```sh
node installed.mjs pay &&
node installed.mjs confirm
```

One bill was paid. The last line should be
`{"status":"succeeded","saved":2,"now":1}`. Alice’s original answer stays
at two. The extra `now` field comes from a fresh query for comparison.
The script uses the same account, request ID and input every time.

The folder `saved-report-demo/` belongs to this exercise. Keep it intact.
A second command will stop if another one is using the database. If a
process was killed, check for a running command before doing anything else.
For a fresh trial use another private copy of this example. Never point
this exercise at a customer database.

This is a single-user demonstration. PGlite here is embedded PostgreSQL 19.
To run your app and worker concurrently on a shared database, see the
[PostgreSQL 17 walkthrough](https://github.com/primitivesystemsdev/examples/blob/main/examples/postgres-report/README.md).
