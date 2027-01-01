# Add a report worker to the Full Stack FastAPI Template

A signed-in user asks how few invoices could explain a payment. Save the
approved request, stop the API, then run the calculation. On restart,
only the same user should see the result.

Use this for a pure calculation that can repeat after an interruption.
Keep quick work in the request and reuse an existing worker if it fits.
This optional example targets the [Full Stack FastAPI Template](https://github.com/fastapi/full-stack-fastapi-template/tree/7578e890e346fad139e34ce8900fd6b72ef7ccb1/backend)
in local development on one persistent disk. Keep the template’s own
sign-in and PostgreSQL database. SQLite holds just the job queue.

Already using SQLite for the app itself? [Keep a one-use invoice approval
and check a lost reply](../../examples/fastapi-match/README.md#connect-an-existing-sqlite-app)
with the three-invoice demo. It gives the same March count as this
template’s two-invoice result. Keep the original input and queue.

If the API and worker run on different machines, [queue the same report
in the template’s PostgreSQL database](../postgres_reports/full_stack/README.md).
That version takes its inputs from an operator-approved row. Choose one
router. Both register the same paths.

**Already using BackgroundTasks for sales?** [Save a custom May total](#move-a-sales-total-out-of-backgroundtasks)
with the existing sign-in. Skip the March setup below.

**Have the starter’s November workbook?** [Give one buyer a filtered workbook with a download deadline](november-xlsx.md).

## Generate the worker

Start with the template’s [local backend](https://github.com/fastapi/full-stack-fastapi-template/blob/7578e890e346fad139e34ce8900fd6b72ef7ccb1/backend/README.md#local-development)
and its synced Python 3.14 environment. Use Bash or Zsh from `backend/`
throughout. The recovery test needs no running server, sign-in or PostgreSQL.
Review [the worker source](https://github.com/primitivesystemsdev/examples/tree/9da909eff68867b515793ddbb643481c81f77ea4/python/first_worker)
and save the [0.0.6 wheel](https://github.com/primitivesystemsdev/examples/releases/download/python-worker-9da909ef/primitive_fastapi_forecast_demo-0.0.6-py3-none-any.whl)
in that directory. Check the digest against a trusted copy. The command
creates a new `report_jobs/` package without installing the wheel.

Stop if the backend already has `report_jobs.py` or uses that module name.
The 0.0.6 generator checks for a sibling module. Older wheels can hide
it. The template check requires the package name `report_jobs`.

```sh
wheel=primitive_fastapi_forecast_demo-0.0.6-py3-none-any.whl
printf '%s  %s\n' 'ff016110e9b5cfc81028df3cd34ffe933176915365d52c9565eb5b7421f7c0d5' "$wheel" |
  shasum -a 256 -c - &&
  env -u PYTHONHOME PYTHONPATH="./$wheel" python3 -BPS -c 'from first_worker.scaffold import main; main()' report_jobs --app-jobs
```

## Mount the router

Append this at file scope in `app/api/main.py`, after the private routes. The template’s [operation IDs](https://github.com/fastapi/full-stack-fastapi-template/blob/7578e890e346fad139e34ce8900fd6b72ef7ccb1/backend/app/main.py#L14-L15)
need a tag. Using `api_router` keeps the API prefix and registers the
routes before the frontend. The [CurrentUser dependency](https://github.com/fastapi/full-stack-fastapi-template/blob/7578e890e346fad139e34ce8900fd6b72ef7ccb1/backend/app/api/deps.py#L30-L49)
already checks the active user.

```python
if settings.FASTAPI_ENV == "development":
    import os
    from uuid import UUID

    from app.api.deps import CurrentUser
    from report_jobs.routes import reports

    def report_owner(user: CurrentUser) -> UUID:
        return user.id

    def approved(owner: UUID, key: str, revision: str, batch: dict[str, object]) -> bool:
        return (
            str(owner) == os.environ.get("REPORT_APPROVED_OWNER")
            and key == "march"
            and revision == "c30f883cd0d825adebbfa73f635be3e89ac3d5fa3bfb42c727e70d6f8bd30407"
            and batch == {"invoices": [50, 75], "payment": 125}
        )

    if database := os.environ.get("REPORT_DB"):
        api_router.include_router(reports(database, report_owner, approved), tags=["reports"])
```

The operator chooses one UUID on the server. The approval covers only
`march`, those amounts in cents and the reviewed `calculation.py` bytes.
Changing the file requires a new review. Clearing the grant blocks new
submissions. Work already accepted can still finish.

## Test recovery without signing in

Review [check_full_stack.py](check_full_stack.py) and save it beside
`app/` in `backend/`. Running it approves only the synthetic 125-cent test.
Use the reviewed template locally. If you have added startup hooks that
contact services, disable them before testing.

```sh
uv run --offline --no-sync python -IB check_full_stack.py
```

The test calls the app router through HTTPX in memory. An anonymous
request gets 401. Then it uses a temporary SQLite file and two fictional
users. It supplies synthetic settings in a clean process away from the
template's `../.env`, and blocks SQLAlchemy connections. It ignores
any existing `REPORT_DB`. The queue disappears when the test exits.

Expect 403 for 126 cents and for the wrong user, then 202 for the approved
125 cents. The submitting process exits without reading the response body.
A fresh app reads `pending` without another approval or POST. A separate
worker finishes the calculation. The last app checks `succeeded` with
`minimumInvoices` equal to 2. Both reads verify the ID, revision and input
digest. A second user gets 404 before and after pickup.

## Optional signed-in trial

For this trial use your configured development backend and a disposable
user. Remove the test script. Initialize once outside the checkout. Save
the absolute path and use the same file after every restart. Stop if any
setup step fails.

```sh
state=$(mktemp -d "$HOME/report-demo.XXXXXX") &&
  export REPORT_DB="$state/jobs.sqlite" &&
  printf '%s\n' "$REPORT_DB" &&
  python3 -EBS -m report_jobs init "$REPORT_DB"
```

For a dashboard trial, [add the report buttons](full-stack-client.md)
and follow that guide instead of sending the manual POST below.

Read the disposable user's ID from [`GET /api/v1/users/me`](https://github.com/fastapi/full-stack-fastapi-template/blob/7578e890e346fad139e34ce8900fd6b72ef7ccb1/backend/app/api/routes/users.py#L124-L126).
Only after approving that user and batch, set `REPORT_APPROVED_OWNER` to
that UUID in the development server's environment. Start the backend with
the same `REPORT_DB`. In the authenticated client, POST
`{"invoices":[50,75],"payment":125}` to `/api/v1/reports/march`, run the
worker once and GET the same path.

```sh
python3 -EBS -m report_jobs work "$REPORT_DB"
```

This picks the oldest pending request for the current revision. Keep the
same private file and release across restarts. Follow the [router guide](app_jobs/README.md#connect-your-existing-app)
for recovery and adapting the calculation.

## Move a sales total out of BackgroundTasks

Use this path instead of the March setup for a **new** report in the same
[template backend](https://github.com/fastapi/full-stack-fastapi-template/tree/7578e890e346fad139e34ce8900fd6b72ef7ccb1/backend).
The signed-in user sends amounts in cents. The router commits the approved
batch before returning 202. Remove the old callback for this calculation
so the API doesn't also run it. Keep short, best-effort callbacks where they are.

Already submitted? GET the original URL as the original owner and stop.
Keep that queue, app and worker together.

### Add the sales route

In a clean development `backend/` with its synced Python 3.14 environment,
check that `sales_jobs`, `sales_report.py` and the route below are unused.
Review the [source](https://github.com/primitivesystemsdev/examples/tree/dda84d396db470d98535420c7660cadd59888095/python/first_worker)
and save the [0.0.9 wheel](https://github.com/primitivesystemsdev/examples/releases/download/python-worker-dda84d39/primitive_fastapi_forecast_demo-0.0.9-py3-none-any.whl)
there. The March wheel lacks custom request models. This Bash or Zsh block
replaces the calculation only if it just generated a new package.

```sh
wheel=primitive_fastapi_forecast_demo-0.0.9-py3-none-any.whl
printf '%s  %s\n' 'ef20c40d1915a79ab63ad71df936b08eede47fc42442bbebcb63c66ddafc4e33' "$wheel" |
  shasum -a 256 -c - &&
  env -u PYTHONHOME PYTHONPATH="./$wheel" python3 -BPS -c 'from first_worker.scaffold import main; main()' sales_jobs --app-jobs &&
  printf '%s\n' 'def calculate(batch):' '    return {"total": sum(batch["amounts"])}' > sales_jobs/calculation.py &&
  printf '%s  %s\n' '575d6c9fd885599685bbe7efe7bebcf8c9b0d0a22a2883c8273059e418ecd26c' sales_jobs/calculation.py |
    shasum -a 256 -c -
```

After both checks pass, keep the generated license and save
[sales_report.py](sales_report.py) beside `app/`. Append this at file scope to
`app/api/main.py` after the private routes. The adapter uses the template's
`CurrentUser` on POST and GET.

```python
if settings.FASTAPI_ENV == "development":
    import os

    if sales_db := os.environ.get("SALES_DB"):
        from sales_report import sales_router

        api_router.include_router(sales_router(sales_db), prefix="/sales", tags=["sales"])
```

Review and save [check_full_stack.py](check_full_stack.py) beside `app/`.
Use the pinned backend without any external startup hooks.

```sh
uv run --offline --no-sync python -IB check_full_stack.py --sales
```

This uses a temporary queue. It checks that an anonymous GET needs sign-in,
then supplies synthetic users in place of login. The API rejects a client
owner field, numeric strings, reordered amounts and the wrong user. Expect
202, a new process reading `pending`, then `succeeded` with `{"total":40}`.
A second user gets 404 before and after pickup. No real accounts or running
PostgreSQL instance are needed for this check.

### Try it with your own development sign-in

Use the configured local backend and one disposable account. Remove the
check script. Initialize once outside the checkout. Stop if `SALES_DB`
already points to a queue or any command fails.

```sh
test -z "${SALES_DB:-}" &&
  state=$(mktemp -d "$HOME/may-sales.XXXXXX") &&
  export SALES_DB="$state/jobs.sqlite" &&
  printf '%s\n' "$SALES_DB" &&
  python3 -EBS -m sales_jobs init "$SALES_DB"
```

1. Save the absolute path. After reviewing the exact calculation and the
   batch below, record the UUID from `GET /api/v1/users/me` on the server.
   Set `SALES_APPROVED_OWNER` to this UUID in the development API environment
   and start the API with the saved `SALES_DB`.
2. In the authenticated client POST `{"amounts":[17,23]}` once to
   `/api/v1/sales/reports/may`. GET the same URL. Match `id` to `may`,
   `revision` to the calculation digest above and `inputSha256` to
   `174bb6d1d8ea040a0b679f4934d3286c48c206b60be8b1c753068c97385d5cd1`.
   If the reply was lost, stop after the read. Never POST again to check.
3. Only for a matching pending receipt, with separate permission, stop
   other workers. In the operator's shell use the original `SALES_DB` and
   set `SALES_ORIGINAL_OWNER` from the saved approval, never from the client.
   Run `python3 -EBS sales_report.py --finish-approved` from `backend/`.
4. Restart the API with the same database and no new grant. GET the same
   URL as the same owner. Expect a saved total of 40 cents. On any mismatch,
   preserve the original files and investigate.

**API stopped before the response arrived?** An operator with the original
approval can check the queue from `backend/` without picking up the job.
Export `SALES_DB` to the saved absolute path and `SALES_ORIGINAL_OWNER` to
the UUID in that approval. Run this only with the matching sales adapter.

```sh
python3 -EBS sales_report.py --check-approved
```

`pending` leaves the job waiting. Pickup still needs separate permission.
For `succeeded`, read the answer through the signed-in GET when the API
returns. On any error, stop and check the original files. Never POST to check.

The example accepts one designated owner, key, calculation revision and ordered batch.
For your own function use a fresh queue and a server-side approval record
for the [validated input and reviewed release](app_jobs/README.md#adapt-the-calculation).
Only `calculation.py` is hashed. Keep imported helpers and the environment
fixed too. A worker interrupted before saving can repeat the calculation.
