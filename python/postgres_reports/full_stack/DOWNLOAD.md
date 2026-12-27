# Reopen an approved invoice report in FastAPI

Already sent the request? As the original owner, GET
`/api/v1/reports/march` from the original app and database. If the
receipt is missing or different, stop. Never POST again to check.
The SQLite example uses the same URL and a different store.

## Try a new report in the Full Stack FastAPI Template

Use a clean [template backend](https://github.com/fastapi/full-stack-fastapi-template/tree/7578e890e346fad139e34ce8900fd6b72ef7ccb1/backend)
with its synced Python 3.14 environment. In the extracted
`fastapi-template-reports/` directory, review
`python/postgres_reports/full_stack/check.py` and run `examples="$(pwd -P)"`.
Keep this shell open and change to the template’s unmodified `backend/`.

Export `TEST_REPORT_DSN` privately for a **disposable PostgreSQL database**
where the test role can create schemas. Use a plain Psycopg connection
string such as a `postgresql://` URL. The template’s `postgresql+psycopg://`
prefix is for SQLAlchemy. The check creates and drops a schema, creates
synthetic users and runs the worker without starting a web server.

```sh
uv run --offline --no-sync python -IB "${examples:?Set examples first}/python/postgres_reports/full_stack/check.py"
```

The check discards the reply, finds the pending receipt after revocation
and reads the completed result of two invoices. The other user gets 404.

## Connect the development app

For a development app, follow the [template steps](https://github.com/primitivesystemsdev/examples/blob/fe91b056adfc8f9671bb5a97c66f366ca162f89f/python/postgres_reports/full_stack/README.md#mount-it-in-a-development-copy).
Use this folder as `examples`. In `python/postgres_reports/`, review
`schema.sql` and `full_stack/approvals.sql` before applying them once in
that order. The adapter uses the template’s `CurrentUser`. Keep approval
grants operator-only.

In `backend/app/api/main.py`, add these lines inside the existing
development block, after the private router.

```python
    from postgres_reports.full_stack.adapter import mount_reports

    mount_reports(api_router, str(settings.DATABASE_URL))
```

From `backend/`, use the same extracted directory for the app and worker.

```sh
PYTHONPATH="${examples:?Set examples first}/python" uv run --offline --no-sync fastapi dev app/main.py
```

Follow the [approval and pickup steps](https://github.com/primitivesystemsdev/examples/blob/fe91b056adfc8f9671bb5a97c66f366ca162f89f/python/postgres_reports/full_stack/README.md#approve-a-payment-and-check-the-result)
only for a new, approved report. The optional dashboard at
`python/postgres_reports/full_stack/SavedMarchReport.tsx` reads an
existing receipt without submitting anything.

Use the panel from this ZIP. If sign-in changes in another tab, reload
the dashboard and verify the account before checking the report. For
account changes in this tab, hide the panel by passing `viewKey={null}`
until the new account is confirmed. Give each login a fresh view key.
Never use a credential as the key.
