# One report worker for the Full Stack FastAPI Template

A signed-in user asks which invoices could explain a payment. Save the
approved amounts in the template’s PostgreSQL database before returning
202. A Python process on another machine can finish the report while
the API is down. The user can return to the same URL after a restart.

Use this when you already have Postgres and sign-in. For one persistent
disk, see the [SQLite version](../../first_worker/full-stack-fastapi.md).
Choose one router. Both use `/reports/{key}`, but this one takes its
inputs exclusively from a server-side approval. The POST has no body.

Already sent the March request? [Check it in the template](#check-a-saved-report-from-the-dashboard)
or [read it from Python](#check-a-saved-report-from-python)
before running any setup or approval commands.

**Tried SQLite already?** [Check existing receipts](#before-switching-from-sqlite)
before using the sample approval below.

## Prepare a copy for the template

[Download `fastapi-template-reports.zip`](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-template-reports-691756d6)
into an empty private directory. It includes the adapter, both migrations,
the worker and a read-only panel. For JSON downloads, return here for
the [dashboard patch](#check-a-saved-report-from-the-dashboard).
Check this release before unpacking it.

```sh
printf '%s  %s\n' efa8093893b24998c40e616f5378baa9cd68d4a13e97f493a14586804a6d2f32 fastapi-template-reports.zip |
  shasum -a 256 -c - &&
  python3 -ISB -m zipfile -e fastapi-template-reports.zip .
```

Stop on any error. Open `fastapi-template-reports/README.md` before
connecting the app. The restart check needs a disposable PostgreSQL
database and the template’s synced Python 3.14 environment.

**Building from source instead?** From the root of this repository, run

```sh
(cd python && python3 -EBS -m postgres_reports.bundle --full-stack ../fastapi-template-reports.zip)
```

Share the printed SHA-256 separately. After checking it, extract into an
empty folder and [start with the included README](DOWNLOAD.md). Use the
absolute path of `fastapi-template-reports/` as `examples` below. The
generic `fastapi-postgres-worker.zip` lacks the template adapter.

## Try a restart with the real template

This example targets [the template backend at 7578e890](https://github.com/fastapi/full-stack-fastapi-template/tree/7578e890e346fad139e34ce8900fd6b72ef7ccb1/backend)
and its synced Python 3.14 environment. Use a clean copy of that backend
and the extracted folder or a checkout of these examples. Review [check.py](check.py)
and [the adapter](adapter.py). The template already includes Psycopg 3.

Set `TEST_REPORT_DSN` privately to a **disposable PostgreSQL database**
where the test role can create schemas. Use a plain Psycopg connection
string. For a URL, start with `postgresql://`. Keep the template’s
`postgresql+psycopg://` setting for SQLAlchemy.
From the template’s `backend/`, set `examples` to the absolute path of
the extracted folder or examples checkout. Leave the app source unchanged.

```sh
uv run --offline --no-sync python -IB "$examples/python/postgres_reports/full_stack/check.py"
```

The check creates and removes one randomly named schema. Three fresh app
processes use synthetic settings, two UUID users, local test tokens and
the template’s real [CurrentUser](https://github.com/fastapi/full-stack-fastapi-template/blob/7578e890e346fad139e34ce8900fd6b72ef7ccb1/backend/app/api/deps.py#L30-L49).
Only the database dependency is overridden. Requests run in memory.
The check mounts the router before loading the app, away from the template’s
`../.env`. It starts the [same worker](../worker.py) in a separate process.

- Without approval the POST returns 403. An operator grants one batch and
  the API commits it, returns 202 and exits.
- The operator revokes the grant. Another POST gets 403. A fresh app still
  finds the pending receipt and another user gets 404.
- The worker saves the answer. The owner reads `{"minimumInvoices":2}`.
  Disabling the owner’s account blocks both routes, even with the earlier
  bearer token.

## Before switching from SQLite

Both demos submit the same 125-cent payment to `/api/v1/reports/march`.
Each database can accept it once. Even identical receipts can represent
two jobs. A Postgres 404 says nothing about SQLite.

Pause POSTs from the [dashboard](../../first_worker/full-stack-client.md)
and any retrying clients. Let in-flight requests settle. For each attempted
job, GET its URL as the original owner from the API still using the
original `REPORT_DB` file. If both deployments could have accepted the
job, check each separately. Match `id`, `revision` and `inputSha256` to
the approval.

| What you find | Next step |
| --- | --- |
| First install, no previous attempt | Set up Postgres and approve the new request once. |
| Receipts in both stores | Preserve both. Reconcile them before running more work. |
| Any possible POST without a matching receipt | Stop. Verify the original release, store and owner UUID. Never resubmit or reapprove to recover. |
| One matching `pending` receipt | Finish it where it was saved, with the original [SQLite worker and file](../../first_worker/app_jobs/README.md#recover-work-left-by-an-upgrade) or [Postgres worker](../README.md#submit-once-and-check-the-result). GET the same URL again. |
| One matching `succeeded` receipt | Use the saved result. |

Keep old links on the authenticated SQLite API while users need them.
Run old API instances with `REPORT_APPROVED_OWNER` unset to block further
POSTs there. Use a separate address for new Postgres reports if needed.
Never copy grants or assign a fresh key to old work.

## Mount it in a development copy

Use the same reviewed files in the API and worker environments.
Make the `python/` directory importable in both. The SQLite starter wheel
alone omits this Postgres integration. Keep the template’s existing sign-in,
request limits and authorization controls.

After applying the template’s migrations, review [schema.sql](../schema.sql)
and [approvals.sql](approvals.sql). Apply them once, in that order, through
your development database migration process. Use the template’s existing
schema and `"user"` table. Skip the first migration if you already installed
this exact worker schema. Only trusted operators should create or revoke
grants. The API needs permission to read and lock the account and approval
rows and insert and read reports. The worker needs to read and update reports.

Inside the existing development block in [app/api/main.py](https://github.com/fastapi/full-stack-fastapi-template/blob/7578e890e346fad139e34ce8900fd6b72ef7ccb1/backend/app/api/main.py),
after the private router, add the import and the call to `mount_reports`.

```python
if settings.FASTAPI_ENV == "development":
    api_router.include_router(private.router)

    from postgres_reports.full_stack.adapter import mount_reports

    mount_reports(api_router, str(settings.DATABASE_URL))
```

The adapter adds a `reports` tag for the template’s operation IDs.
[app/main.py](https://github.com/fastapi/full-stack-fastapi-template/blob/7578e890e346fad139e34ce8900fd6b72ef7ccb1/backend/app/main.py)
supplies `/api/v1` once and mounts the API before the frontend. From
`backend/` in Bash or Zsh, use your configured development settings.

```sh
PYTHONPATH="$examples/python" uv run --offline --no-sync fastapi dev app/main.py
```

## Check a saved report from the dashboard

Use this for the GETs in [the payment example](#approve-a-payment-and-check-the-result).
Check the original account and database first. The SQLite demo uses the
same URL and can return an identical receipt.

After mounting the adapter, start at the template root with both sets
of dependencies installed. Set `examples` to the absolute path of the
extracted folder or examples checkout. The [generator](https://github.com/fastapi/full-stack-fastapi-template/blob/7578e890e346fad139e34ce8900fd6b72ef7ccb1/scripts/generate-client.sh)
imports the app in a new process and runs the frontend linter with
automatic fixes. Review the diff.

```sh
PYTHONPATH="${examples:?Set examples first}/python" bash ./scripts/generate-client.sh &&
  grep -F 'class ReportsService' frontend/src/client/sdk.gen.ts &&
  grep -A1 'type reportsSubmitData =' frontend/src/client/types.gen.ts | grep -F 'body?: never'
```

Stop on any error. The panel checks the generated submission type at
compile time, without making a POST. The SQLite client requires a `Batch`
body and the PostgreSQL client accepts no body. The type alone cannot
tell you which database the live API is using.

For the stock [dashboard](https://github.com/fastapi/full-stack-fastapi-template/blob/7578e890e346fad139e34ce8900fd6b72ef7ccb1/frontend/src/routes/_layout/index.tsx),
download [`fastapi-march-dashboard.patch`](https://github.com/primitivesystemsdev/examples/releases/download/fastapi-march-f2190ad4/fastapi-march-dashboard.patch)
outside your app. Review the patch. It adds the panel and connects it to
the signed-in user. It also works with the `691756d6` worker ZIP.
From the template root, set the path and run this once.

```sh
panel='/absolute/path/to/fastapi-march-dashboard.patch'
printf '%s  %s\n' 927e7e569f18640629d1108bea9c21cd46f58bcbb2d2941f4bbc70ca1a6917b4 "$panel" |
  shasum -a 256 -c - &&
  git apply --check "$panel" &&
  git apply "$panel"
```

<details>
<summary>Already mounted the panel or working with a custom dashboard?</summary>

Review [SavedMarchReport.tsx](SavedMarchReport.tsx) and copy it to
`frontend/src/SavedMarchReport.tsx`. If you mounted the original panel,
keep its import and mount. For a first manual setup, in the dashboard,
add this import.

```tsx
import SavedMarchReport from "@/SavedMarchReport"
```

Add this just below the welcome paragraph inside `Dashboard`.

```tsx
<SavedMarchReport viewKey={currentUser?.is_active ? currentUser.id : null} />
```

</details>

With the development API running on port 8000, run
`VITE_API_URL=http://localhost:8000 bun run dev` from the template root.
For this single-user trial, sign in and reload the dashboard. Choose
**Check saved report** to call `ReportsService.read`. Expect pending or
two invoices for the approved 125 cents. A check stops waiting after 30
seconds. You can use the same button again. It never submits a job. If the receipt is missing,
check the original account and database before doing anything else.

After a match, **Download March JSON** checks access and the receipt
again with a fresh GET. Confirm your browser saved `march.json` in an
empty private folder. It contains only the completed response body for
the [TypeScript replay](#compare-the-completed-march-example-with-typescript).
Choose **Compare it locally in TypeScript** to get the replay ZIP. Keep
`march.json` on your machine.
If the download fails, check again with the same account. Never POST to
recover a download.

The template caches the user. If another tab changes `access_token` or
clears storage, the panel drops the result and cancels any check. Reload
the dashboard and verify the account before checking again.

Changes in this tab don’t trigger a storage event. If you switch accounts
in place, pass `null` before changing sessions. After confirming access,
pass a fresh non-secret view key for each login, owner or access change,
even for the same UUID.

## Check a saved report from Python

If a Python script lost the reply, read the existing `march` receipt.
Both pending and complete return **HTTP 200**. Generate a client from
the mounted app so you get its actual URLs and separate `Pending` and
`Succeeded` models. The schema leaves the result fields open. The reader
checks the exact input, revision and integer answer for the 125-cent sample.

Copy the three [reader files](reader/) into a new, empty private directory
outside the template. They are separate from the worker ZIP. Use only
your own trusted schema. Copy the [dashboard export](#check-a-saved-report-from-the-dashboard)
`frontend/openapi.json` there, or export just the schema from the mounted
template’s synced `backend/` directory. Set `reader` to the new absolute
directory and `examples` as above. This imports your development app.

```sh
( set -C
  FASTAPI_ENV=development PYTHONPATH="${examples:?Set examples first}/python" \
    uv run --offline --no-sync python -c 'import app.main, json; print(json.dumps(app.main.app.openapi()))' \
    > "${reader:?Set reader first}/openapi.json" )
```

From the reader directory, use an isolated Python 3.14 environment with
`openapi-python-client==0.30.0` and `httpx2==2.18.2` installed.
The rehearsal intercepts the requests locally. No account or server is needed.

```sh
python -m openapi_python_client generate --path openapi.json --config config.json --meta none --output-path reports_client --fail-on-warning &&
  python rehearse.py
```

Expect pending, then two invoices, plus refusals for a different owner,
changed input and invalid results. Stop on any error.

For the [approved example](#approve-a-payment-and-check-the-result), call
[`check_march(client, owner)`](reader/check_march.py) with a dedicated
generated `AuthenticatedClient` for the original API origin and the UUID
saved at approval. Keep the session fixed and redirects off. The reader
checks `/api/v1/users/me` before reading `/api/v1/reports/march`.
`None` means pending. Check again later. `2` confirms the saved answer.
On any exception, keep the error private and verify the original request.
Never resubmit to recover.

The server enforces ownership. The reader rejects a generated SQLite
submission signature without calling it. Identical receipts cannot prove
which database the API uses. [Check the original store](#before-switching-from-sqlite).

## Approve a payment and check the result

Use a disposable signed-in user. Confirm their UUID from
[`GET /api/v1/users/me`](https://github.com/fastapi/full-stack-fastapi-template/blob/7578e890e346fad139e34ce8900fd6b72ef7ccb1/backend/app/api/routes/users.py#L124-L126).
Review [the calculation](../../first_worker/app_jobs/calculation.py) and
its SHA-256 before approving anything. The SQL below authorizes only
`march` for that UUID, the reviewed revision and these amounts in cents.

In an operator’s `psql` session on the same development database, run
this only after explicit approval. Expect one inserted row. Keep the
original ID and grant if you lose the reply.

```sql
\prompt 'Approved user UUID? ' owner
INSERT INTO invoice_report_approvals (owner_id, request_id, revision, batch)
SELECT id, 'march',
       'c30f883cd0d825adebbfa73f635be3e89ac3d5fa3bfb42c727e70d6f8bd30407',
       '{"invoices":[50,75],"payment":125}'::jsonb
FROM "user" WHERE id = :'owner'::uuid AND is_active;
```

1. As that signed-in user, POST `/api/v1/reports/march` with no body.
   Expect 202. The API locks the grant and account through commit.
2. If you lose the reply, GET the same URL with the same account. Match
   the ID, revision and [input digest](../README.md#submit-once-and-check-the-result).
   Stop on a missing or mismatched receipt. Never approve a replacement
   to check whether a request saved.
3. When the original receipt is pending, open a second terminal in
   `backend/`. Set `examples` again and export `REPORT_DSN` privately
   for the restricted worker role on the same database and schema.
   [Check the two connections](#check-the-worker-database) before pickup.
   Run once for this single pending report.

   ```sh
   PYTHONPATH="${examples:?Set examples first}/python" uv run --offline --no-sync python -B -m postgres_reports.worker
   ```

4. GET the original URL. With that one report pending before pickup,
   expect `succeeded` and two invoices. The worker can claim eligible
   reports across all owners.

To revoke the grant in the same operator session, run the following.

```sql
UPDATE invoice_report_approvals SET revoked_at = current_timestamp
WHERE owner_id = :'owner'::uuid AND request_id = 'march' AND revoked_at IS NULL;
```

Revoking a grant blocks further POSTs. Accepted work can still finish and
an active owner can still read it. Never reuse user UUIDs. Retire stored
reports under your app’s retention policy. This example has no scheduler
or automatic cleanup. Keep the calculation [short and repeatable](../README.md#when-to-use-this-lock).

### Check the worker database

A different, empty queue can also return `No unlocked reports for this revision.`
In the [stock development setup](https://github.com/fastapi/full-stack-fastapi-template/blob/7578e890e346fad139e34ce8900fd6b72ef7ccb1/development.md)
the backend runs on your machine. Its [configuration](https://github.com/fastapi/full-stack-fastapi-template/blob/7578e890e346fad139e34ce8900fd6b72ef7ccb1/backend/app/core/config.py)
loads `DATABASE_URL` from the environment or the template root’s `.env`.
Compose uses a different hostname inside containers.

Ask the operator for a native `postgresql://` URL with a separate worker role
and explicit host, port and database. Don’t copy the app credentials,
SQLAlchemy’s `+psycopg` suffix or `TEST_REPORT_DSN`. From `backend/` in the
same local environment, compare settings without printing either URL.
The second shell needs `FASTAPI_ENV=development` too. Confirm this is your
development database before setting it.

```sh
uv run --offline --no-sync python -B - <<'PYTHON'
import os
from psycopg import Error
from psycopg.conninfo import conninfo_to_dict

try:
    from app.core.config import settings
    url = str(settings.DATABASE_URL).replace("postgresql+psycopg://", "postgresql://", 1)
    app = conninfo_to_dict(url)
    worker = conninfo_to_dict(os.environ["REPORT_DSN"])
except (KeyError, ValueError, Error):
    raise SystemExit("Check the template settings and the native worker URL.") from None

if settings.FASTAPI_ENV != "development":
    raise SystemExit("Use the template's development configuration.")
for key in ("host", "port", "dbname"):
    if not app.get(key) or app[key] != worker.get(key) or "," in app[key]:
        raise SystemExit(f"Stop. Check the explicit {key} on both connections.")
for key in ("service", "hostaddr"):
    if key in app or key in worker or os.getenv("PG" + key.upper()):
        raise SystemExit("Stop. Check the effective endpoint with your operator.")
if not app.get("user") or not worker.get("user") or worker["user"] in (app["user"], "postgres"):
    raise SystemExit("Name both users explicitly and use a separate restricted worker role.")
print("Same host, port and database name. No connection made.")
PYTHON
```

Stop on any error. Confirm the schema, permissions and running app’s settings
separately. Return to [step 3](#approve-a-payment-and-check-the-result) for
one pickup, then [check the saved report](#check-a-saved-report-from-the-dashboard).

## Compare the completed March example with TypeScript

The 125-cent payment above needs two invoices. A different payment can
give the same answer. [Replay this exact receipt in TypeScript](../../../examples/fastapi-match/README.md#already-have-the-125-cent-march-receipt)
to check both the input and the result. Use the completed synthetic
response from step 4. The replay runs locally without submitting another
report or uploading data.
