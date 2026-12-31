# Did either save reach PostgreSQL?

Two app processes try to save Alice’s November report under the same ID. One loses its 202 reply. The other gets a 503 after waiting 250 ms for the first insert. Can both recover the report without another save?

Use the **examples checkout** instructions in [Run one report locally](README.md#run-one-report-locally). Stop in `server/` before loading SQL. [shared.mjs](shared.mjs) creates the schema and synthetic orders itself.

Use a fresh private PostgreSQL 17 cluster with no other clients. In a clean shell set `PGHOST` to its absolute Unix socket directory, `PGPORT` to its port number and `PGUSER` to a local role allowed to create a database. Use peer authentication. Child processes receive only these three connection settings and `PGDATABASE`. Keep production credentials out of the shell.

```sh
(
  set -eu
  export PGHOST="${PGHOST:?}" PGPORT="${PGPORT:?}" PGUSER="${PGUSER:?}"
  case "$PGHOST" in /*) ;; *) exit 1 ;; esac
  test -S "$PGHOST/.s.PGSQL.$PGPORT" &&
  createdb -w -E UTF8 -T template0 primitive_shared_demo &&
  PGDATABASE=primitive_shared_demo node shared.mjs --disposable
)
```

Stop on any error, including an existing database. Expect this line on success.

```text
Lost 202 and lock timeout. One request, one attempt, five orders. Bob saw 404.
```

The parent runs the worker. Fresh Node processes confirm the original request in read-only transactions during work and after completion. The route runs in process without an HTTP listener. A changed month returns 409 and another owner sees 404. One attempt here proves only this sequence. A worker crash can still cause a retry.

In your app, [confirm the original request](route.md) with the same authenticated owner, ID and input before considering another save.
