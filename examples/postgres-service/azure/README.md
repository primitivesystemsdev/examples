# Run one PostgreSQL report with Azure Container Apps Jobs

A customer asks for a November report. The API saves the request, returns
202 and gets out of the way. One [Container Apps job](https://learn.microsoft.com/en-us/azure/container-apps/jobs)
picks up a report, saves its result in PostgreSQL and exits. The customer
can close the tab.

Start with a manual execution and two requests. That makes it easy to see
what “one” means. **A job takes one available row, whichever customer it
belongs to.** If you already have [a polling worker](../SERVICE.md), leave
it running on its own queue. Use a separate staging database for this trial.

## Build a small worker image

Use a fresh checkout of this repository. From the root, save the path to
[the setup helper](../prepare.mjs). Use Node 24.24+ on 24.x or 26.15.1+ on 26.x.

```sh
recipe="$PWD/examples/postgres-service"
```

In the same shell, change to a scratch app directory. The
[npm starter](../../first-worker-package/README.md#start-a-postgresql-worker)
creates the queue and HTTP routes. The helper checks the report modules
and adds the worker. If you already have these files, review them in place
instead of running the generator again. Older workers can ignore `--once`.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --init --postgres &&
node "$recipe/prepare.mjs" --stage &&
node --test postgres-worker/server/route.test.mjs
```

Build from eight files. Keep app config, credentials and the rest of the
checkout outside this directory. Use Bash or Zsh.

```sh
mkdir report-image &&
cp "$recipe"/azure/{Dockerfile,package.json,package-lock.json,pool.mjs} report-image/ &&
cp postgres-worker/server/{input.mjs,queue.mjs,report.mts,service.mjs} report-image/ &&
docker buildx build --load --platform linux/amd64 -t one-report:trial report-image
```

The [Dockerfile](Dockerfile) runs as the Node user and needs no inbound
port. The [job template](job.json) runs the same command as the image.

```sh
node postgres-worker/server/service.mjs --once
```

The image uses [Linux x86-64](https://learn.microsoft.com/en-us/azure/container-apps/containers).
Use your normal review and publishing process to put it in your approved
Azure Container Registry. Record the **registry manifest digest** of the
pushed image. A local image ID or a tag won't do.

## Save two requests

On a fresh staging PostgreSQL 17 primary, install
[schema.sql](../../postgres-worker/schema.sql) and
[demo-orders.sql](../../postgres-worker/demo-orders.sql) once. Give the app
and worker roles schema usage and SELECT on `primitive_reports.jobs`.
Give the app INSERT on that table. Give the worker UPDATE there and SELECT
on `primitive_reports.demo_orders`.

Try the job before wiring up a web app. With no worker running, insert two
fixtures as the app role. Use this only on the disposable database.

```sql
INSERT INTO primitive_reports.jobs (owner, id, input, created_at) VALUES
  ('demo-alice', 'november', '{"month":"2026-11"}', now() - interval '15 seconds'),
  ('demo-bob',   'november', '{"month":"2026-11"}', now());
```

Keep this query open. Run it now and after each execution. Expect two
pending rows with zero attempts to start.

```sql
SELECT owner, id, status, attempts, result::jsonb ->> 'overpaidCents' AS overpaid
FROM primitive_reports.jobs
WHERE id = 'november' AND owner IN ('demo-alice', 'demo-bob')
ORDER BY owner;
```

Both accounts used the same ID. Your [HTTP routes](../../postgres-worker/route.md#wire-the-three-routes)
get the owner from the authenticated session. If you lose a reply to
`POST /reports`, send the same body to `POST /reports/requests/confirm`.
That reads the original request without queuing a second one.

## Review the Azure job

Use an existing environment that can reach the primary, registry and vault.
Review [pricing](https://azure.microsoft.com/en-us/pricing/details/container-apps/)
before deploying. The template defines one manual job. It creates no
database, registry, environment, identity, role assignments or schedule.

| Parameter | Use |
| --- | --- |
| `jobName` | A new, unused job name in the staging resource group |
| `environmentId`, `location` | The Container Apps environment resource ID and its region |
| `identityId` | An existing user-assigned managed identity resource ID |
| `registryServer`, `imageRepository` | The exact ACR login hostname and repository path as separate strings, without a scheme, tag or digest |
| `imageSha256` | The 64 lowercase hex digits after `sha256:` in the approved manifest digest |
| `databaseSecretUrl` | The HTTPS Key Vault secret identifier, preferably with a version. Never pass the database password or connection string here. |

The identity must already be able to [pull the image](https://learn.microsoft.com/en-us/azure/container-apps/managed-identity-image-pull)
and [read the secret](https://learn.microsoft.com/en-us/azure/container-apps/manage-secrets).
Check that the registry accepts ARM audience tokens. The secret value supplies
`REPORT_DATABASE_URL` to the worker. Use encoded credentials, a fully
qualified DNS name, an optional port and one database name. The
[pool](pool.mjs) rejects query options and fragments, checks the server
certificate and hostname, and stops on a standby. Use an endpoint whose
certificate chain Node trusts. Stop if your endpoint needs incompatible
settings.

Restrict start permissions to trusted operators. [A caller who can start
a job can override its execution template and access its secrets](https://learn.microsoft.com/en-us/azure/container-apps/jobs).
The container does not need [runtime identity tokens](https://learn.microsoft.com/en-us/azure/container-apps/managed-identity#control-managed-identity-availability).

## Run it and read the receipts

Use your approved resource group deployment process. Review
[what-if](https://learn.microsoft.com/en-us/azure/azure-resource-manager/templates/deploy-what-if)
for [job.json](job.json) with the parameters above. Expect one new
`Microsoft.App/jobs` resource. Stop on replacements or unrelated changes.
After deploying, open the job in the Azure portal and start one execution
without overrides.

1. After one execution, expect Alice’s report to show `succeeded`, one
   attempt and 2599 cents overpaid. Bob’s should still be pending with zero
   attempts. The queue picks up the older request first.
2. Run it again. Bob’s report should show 500 cents overpaid. Both rows
   should have exactly one attempt.
3. A third execution should log `{"status":"idle"}`. That's a successful
   pass with no available work. A locked row or an unexpired lease can
   also produce that answer.

Each execution has one replica, a 240-second timeout and zero platform
retries. A stopped process can leave a five-minute lease. **Check the saved
request before retrying.** A write can succeed just before the worker
loses its connection. [Exit codes and lease behavior](../SERVICE.md#pick-up-at-most-one-report)
explain what to check. This image runs the short report. Use a
[separate worker](../SERVICE.md#run-a-long-report-on-a-closed-month) for a
15-minute scan.

## Run every ten minutes

In a separate copy of the [template](job.json), replace just
`triggerType` and `manualTriggerConfig` inside `configuration` with the
following two properties. Keep the timeout, retries, secrets and registry
settings. Use a **new** job name and retire the manual job before starting
a schedule on that queue.

```json
{
  "triggerType": "Schedule",
  "scheduleTriggerConfig": {
    "cronExpression": "*/10 * * * *",
    "parallelism": 1,
    "replicaCompletionCount": 1
  }
}
```

[Schedules use UTC](https://learn.microsoft.com/en-us/azure/container-apps/jobs).
This starts 144 executions a day even on an empty queue. That gives you at most
six pickups per hour. Bursts can take much longer.
Executions can overlap. For shorter waits, use a polling worker. Remove
the trial job when you're done and clean up the disposable database through
your normal staging process.

The x86-64 image ran locally under emulation against PostgreSQL 17 over
TLS. Two containers finished one owner’s report each. A third was idle.
An untrusted certificate, a hostname mismatch and URL options all stopped
before pickup. Both trigger configurations passed a local check against the
[Azure resource schema](https://learn.microsoft.com/en-us/azure/templates/microsoft.app/2025-07-01/jobs).
Azure deployment is unverified.
