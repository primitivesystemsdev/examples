# Run a first PostgreSQL report on Render

The [Blueprint](render-worker.yaml) adds one [background worker](https://render.com/docs/background-workers). Your Node app saves a request in PostgreSQL and returns 202. The worker polls the same primary and saves the result there. It needs no inbound port or separate queue service. Keep requests and results in PostgreSQL. Render’s [local filesystem](https://render.com/docs/disks) is ephemeral.

**The worker costs money even when idle.** The [Blueprint](https://render.com/docs/blueprint-spec) requests one `0.5c-512mb` instance, billed separately from your app and database. Check [pricing](https://render.com/pricing) before applying the Blueprint.

## Check the connection first

Use an approved staging primary reachable from the worker region. Node must trust its certificate chain and verify its DNS hostname. **[Render Postgres internal URLs](https://render.com/docs/postgresql-creating-connecting) use self-signed certificates and won't work here.** Only use an external endpoint if your network policy already permits [worker traffic](https://render.com/docs/outbound-ip-addresses).

Use a restricted PostgreSQL URL with encoded credentials, a fully qualified hostname, a database name and no query options or fragment. Options such as `sslmode`, `sslcert`, `sslkey` and `sslrootcert` can replace the [driver's TLS settings](https://node-postgres.com/features/ssl#usage-with-connectionstring). If the endpoint requires those options or fails verification, stop. Don't strip required settings, disable checks or widen database access.

## Prepare the app

Use Node 24.24.0. Your app needs a root `package-lock.json` with `pg` 8.23.1 as a production dependency. The generated subdirectory’s manifest won’t install it there.

Run these commands from your app root. You don't need an examples checkout. If you already have `postgres-worker/`, keep it with your edits and skip this first command.

```sh
test ! -e postgres-worker && test ! -L postgres-worker &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --init --postgres
```

Review the generated files, including `postgres-worker/server/service.mjs`. If your worker is customized or an older setup lacks that file, [review the setup manually](README.md#connect-the-worker) before continuing.

Test the routes and check the service syntax. Both checks run offline without a database.

```sh
node --test postgres-worker/server/route.test.mjs &&
node --check postgres-worker/server/service.mjs
```

Once both pass, download the Blueprint. This verifies its SHA-256 before saving and never runs it. If `render-worker.yaml` already exists, even as a symlink, the command fails and leaves it unchanged.

```sh
node --input-type=module <<'NODE'
import { createHash } from "node:crypto"
import { writeFile } from "node:fs/promises"

const url = "https://raw.githubusercontent.com/primitivesystemsdev/examples/47d9889ee033aaef69d38627491bc24dd8dd6709/examples/postgres-service/render-worker.yaml"
const sha256 = "2255ae6c4478fa6a769bb3e6430948d418f11deb242400586d5d07354ad8bb06"

const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(30000) })
if (!response.ok) throw new Error(`Download failed with HTTP ${response.status}`)
const bytes = Buffer.from(await response.arrayBuffer())
if (createHash("sha256").update(bytes).digest("hex") !== sha256) {
  throw new Error("Blueprint checksum does not match")
}
await writeFile("render-worker.yaml", bytes, { flag: "wx" })
console.log("Saved render-worker.yaml")
NODE
```

Add `postgres-worker/server/pool.mjs` if absent. Review any existing pool before reusing it. It gives only the worker a dedicated connection. A read-only startup check rejects a standby before polling.

```js
import { isIP } from "node:net"
import { Pool } from "pg"

const connectionString = process.env.REPORT_DATABASE_URL
const url = URL.canParse(connectionString) && new URL(connectionString)
if (!url || !["postgres:", "postgresql:"].includes(url.protocol) ||
    !url.username || !url.password || url.pathname.length < 2 ||
    !/^[a-zA-Z0-9.-]+$/.test(url.hostname) || !url.hostname.includes(".") ||
    isIP(url.hostname) || /[?#\s]/.test(connectionString)) {
  throw new Error("Check worker URL")
}

export const pool = new Pool({
  connectionString, max: 1, ssl: { rejectUnauthorized: true },
  connectionTimeoutMillis: 5000, statement_timeout: 90000, query_timeout: 95000,
})

try {
  const { rows } = await pool.query("SELECT NOT pg_is_in_recovery() AS primary_ok")
  if (rows[0]?.primary_ok !== true) throw new Error()
} catch {
  await pool.end()
  throw new Error("Check worker connection and primary")
}
```

## Save one report before starting the worker

Use the reports path your app already configured for every request below. If it is `/api/reports`, submit there, confirm at `POST /api/reports/requests/confirm` even after a lost reply, expect `Location: /api/reports/render-november` and read that path.

1. On a fresh staging PostgreSQL 17 database, apply [schema.sql](../postgres-worker/schema.sql) then [demo-orders.sql](../postgres-worker/demo-orders.sql) once from `postgres-worker/server/`. Give both roles schema usage and SELECT on `primitive_reports.jobs`. Add INSERT for the app, UPDATE for the worker and SELECT on `primitive_reports.demo_orders` for the worker.
2. Wire [the three routes](../postgres-worker/route.md#wire-the-three-routes) into your app with its own pool and session checks. With no worker running, submit this JSON once to `POST /reports` as the test account mapped to `demo-alice` (`Content-Type: application/json`).

```json
{"id":"render-november","input":{"month":"2026-11"}}
```

Even if the reply was lost, send the **same body** to `POST /reports/requests/confirm`. This only reads. Expect 202 and `Location: /reports/render-november`. [Resolve any other response](../postgres-worker/route.md#try-an-interrupted-request) before deploying. Don't submit again to check.

### Verify the pending request before paying for a worker

For this fixture only, use an approved machine that can already reach the staging primary. Supply the restricted worker URL as `REPORT_DATABASE_URL` through your secret manager. From the app root, check the same request with the worker’s connection.

```sh
node --input-type=module <<'NODE'
import { pool } from "./postgres-worker/server/pool.mjs"
import { confirm } from "./postgres-worker/server/queue.mjs"

try {
  const saved = await confirm(pool, {
    owner: "demo-alice", id: "render-november", input: { month: "2026-11" },
  })
  if (saved.status !== "pending") throw new Error()
  console.log("Confirmed pending")
} catch {
  console.error("Stop and check the database, role and request")
  process.exitCode = 1
} finally {
  await pool.end()
}
NODE
```

Stop unless you see `Confirmed pending`. This checks TLS, the primary and the saved input from this machine. It never claims a job. Render network access and the worker’s write permissions still need verification.

## Deploy only the worker

1. In `render-worker.yaml`, choose an unused service name and the approved region. Commit the reviewed files without secrets. Keep your existing web start command.
2. In [New → Blueprint](https://render.com/docs/infrastructure-as-code), select the app repo, reviewed branch and Blueprint Path `render-worker.yaml`. Enter the restricted `REPORT_DATABASE_URL` at the [initial prompt](https://render.com/docs/blueprint-spec). Render ignores `sync: false` entries when updating an existing Blueprint. Review the cost and approve only the new worker.
3. Check the build log for [Node 24.24.0](https://render.com/docs/node-version). The build [skips automatic installation](https://render.com/docs/environment-variables), runs `npm ci` without dev dependencies or install scripts and tests the routes. The start command is `node postgres-worker/server/service.mjs`. Code auto-deploys are off. Blueprint changes still [sync automatically](https://render.com/docs/infrastructure-as-code#disabling-automatic-sync) by default.

`Report worker polling.` means startup passed. Later connection errors trigger retries. Suspend the worker immediately on a TLS failure or repeated errors. Check trust, permissions and schema privately before restarting. Never log the URL.

As the same user, read `GET /reports/render-november`. Honor `Retry-After` on 202. Idle polls can be 30 seconds apart. Stop on 200 and check the status. Expect `succeeded`, five orders and two exceptions, with 2599 cents overpaid and 2500 underpaid. A `failed` result is also terminal.

## Redeploy or remove

Old and new workers can overlap on a [deploy](https://render.com/docs/deploys#graceful-shutdown). Budget a database connection for each. SIGTERM stops new pickups and lets the current pass finish. This Blueprint requests up to 300 seconds for shutdown before SIGKILL. Leave the worker diskless. Attaching a [persistent disk](https://render.com/docs/disks) changes deploy behavior and prevents customizing the shutdown delay. Keep this report well inside the five-minute lease. [Interrupted work can repeat](README.md#what-happens-on-a-restart).

After the trial, stop new requests and drain the queue. [Remove the worker definition and sync](https://render.com/docs/infrastructure-as-code), then delete the unmanaged worker. Removing the definition alone leaves it running.

We tested this pool and worker locally with PostgreSQL 17 over TLS. A mismatched hostname and an untrusted certificate both stopped startup. On SIGTERM, the worker finished the active report and left the next request pending. We haven’t deployed this Blueprint to Render.
