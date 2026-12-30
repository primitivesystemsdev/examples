# Check a PostgreSQL report after an MCP reconnect

A customer closes the chat before a monthly report finishes. Can the next
session check the job without sending any orders to the model?

The [app and worker](../postgres-worker/README.md) use one PostgreSQL database.
The only MCP tool, `check_report({})`, returns a status. It can’t submit a
job, run the worker or download the report. No model, API key or MCP Tasks
extension is needed.

**Lost a reply?** Return to the original trial folder and database. [Check
the saved request](#check-the-saved-request) before taking another step.
Never repeat setup or submission to check a job.

## Set up a local trial

Use Bash or Zsh, Node 24.24+ on 24.x, npm 11 and PostgreSQL 17 with
`createdb` and `psql`. Use a clean shell and a local socket account allowed
to create a disposable database. Keep production settings out of the shell.

### Without a checkout

Download [mcp-postgres-report.zip](https://github.com/primitivesystemsdev/examples/releases/download/mcp-postgres-report-6f3bf64c/mcp-postgres-report.zip)
into a new private folder. From that folder, verify the [release](https://github.com/primitivesystemsdev/examples/releases/tag/mcp-postgres-report-6f3bf64c)
before extracting. On Linux you can replace `shasum -a 256` with `sha256sum`.

```sh
printf '%s  %s\n' ec693f35b2f2ab217658a3f896e7d3c1b35265ddeadb6cfde79effab06a1a056 mcp-postgres-report.zip |
  shasum -a 256 -c -
```

Stop unless you see `mcp-postgres-report.zip: OK`. Extract the ZIP.
Open `report-check/README.md` and run its commands from `report-check/`.
The first block installs the locked packages, creates the database and
saves one request, discarding the reply on purpose. Skip the checkout
steps below. After reconnecting, expect `pending`, then `succeeded` after
one worker pickup.

### With a checkout

From the examples repository root, review the [pinned packages](package-lock.json)
and [the worker command](../postgres-worker/demo.mjs). With permission to
download packages, copy the two examples into a new private folder. Install
in their common parent so both can import `pg`. Stop on any error.

```sh
trial=$(mktemp -d "$HOME/report-check.XXXXXXXX") &&
mkdir "$trial"/{mcp-postgres-report,postgres-worker} &&
cp examples/mcp-postgres-report/package*.json "$trial/" &&
cp examples/mcp-postgres-report/*.mts "$trial/mcp-postgres-report/" &&
cp examples/postgres-worker/{demo.mjs,demo-orders.sql,schema.sql,input.mjs,queue.mjs,report.mts} "$trial/postgres-worker/" &&
cd "$trial" &&
npm ci --workspaces=false --ignore-scripts --no-audit --no-fund &&
node --test mcp-postgres-report/report-tool.test.mts &&
pwd -P
```

Save the printed path. Set `PGHOST` to your local socket directory, often
`/tmp` on macOS or `/var/run/postgresql` on Linux. Set `PGUSER` and `PGPORT`
if needed. Create an empty UTF-8 database. Stop if the name is taken.

```sh
export PGHOST=/tmp PGDATABASE=primitive_worker_demo
createdb --encoding=UTF8 --template=template0 "$PGDATABASE" &&
psql -X -v ON_ERROR_STOP=1 -f postgres-worker/schema.sql &&
psql -X -v ON_ERROR_STOP=1 -f postgres-worker/demo-orders.sql
```

Save the synthetic November request once. Discard the reply on purpose.

```sh
node postgres-worker/demo.mjs submit > /dev/null
```

## Check the saved request

Close the terminal and return to the printed path. Restore the same
`PGHOST`, `PGDATABASE`, user and port. Keep the original database.

```sh
node mcp-postgres-report/check.mts
```

Expect `{"status":"pending"}`. The [client](check.mts) opens fresh stdio
sessions. It also checks that another account, a different month and
revoked access all return `unknown`.

- For `succeeded`, stop. The app has the answer.
- For `unknown`, `failed` or an error, stop and inspect the original setup.
  A disconnected check can return `unknown` even if the job finished.
- Only for `pending` in this one-job trial with no other worker running,
  pick up the job once. The worker takes the oldest available request.

```sh
node postgres-worker/demo.mjs work &&
node mcp-postgres-report/check.mts
```

Expect the final check to print `{"status":"succeeded"}`. If the worker
loses its reply, run just the check again.

## Use it in your app

The [demo server](demo-server.mts) simulates session changes. Use
[reportServer](report-tool.mts) per authenticated session with a read-only
pool on the primary. Supply your own lookups and keep the request ID outside
the model.

```ts
const server = reportServer(readPool, async () => {
  const user = await currentMember();
  if (!user) return null;
  const saved = await findAuthorizedReport(user, originalRequestId);
  if (!saved) return null;
  return { member: user.id, owner: saved.owner, id: saved.id, month: saved.month };
});
```

Check membership and report access on every lookup. The tool checks twice,
before reading the queue and before replying. The server can read the saved
result. Only the status reaches the agent. Keep the download and any retry
in your authenticated app.
