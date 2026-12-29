# Run a first Django task after the caller exits

How many invoices could explain a 125-cent payment? Here the only invoices
are 50 and 75 cents. Django saves the request, exits and can fetch the
answer later by ID. A separate Python process runs the calculation.

Use it to try a first task in an existing Django web app. It combines the
[Django Tasks API](https://docs.djangoproject.com/en/6.1/topics/tasks/)
with one named backend and the included SQLite worker. Use one private,
persistent local disk and one worker. No broker, FastAPI, hosted account,
network connection or API key is needed after setup.

<!-- checkout-only -->
[Download the example](#start-from-an-empty-folder) or run it from a checkout.
Already have a ZIP? [Check it and run the example](#transfer-the-zip) in a new
folder. If you already have a Django project, [add one named backend](#connect-an-existing-development-project)
alongside your existing tasks.

## Start from an empty folder

To try this without cloning the repository, use a POSIX shell with curl
and an active CPython 3.12–3.14 environment with SQLite and Django 6.1.4.
This downloads [`django-invoice.zip` (39,002 bytes)](https://github.com/primitivesystemsdev/examples/releases/tag/django-invoice-c623d1c8)
to a new private folder and checks its SHA-256 before extracting it.
You can [inspect the source used for this ZIP](https://github.com/primitivesystemsdev/examples/tree/c623d1c8aa9e4cc34b7d93696a55cd4d2be7236d/python/django_invoice).
For request timing, `work_invoice` or `record_match`, use the
[request ZIP](request.md#see-the-order-in-a-request) instead.
Recovering an existing request? Keep the original code and queue. Read the
request without flags first. If your installed skill points to the
[older ZIP](https://github.com/primitivesystemsdev/examples/releases/download/django-invoice-19f7f7f7/django-invoice.zip)
(36,421 bytes), its SHA-256 is
`25f8fc8a9cad9ce644b704ab3152bf73f73d939692d1936302153ce1bea0a5e5`.
[Follow that version's steps](https://github.com/primitivesystemsdev/examples/blob/4b6175a9889d5f2763d133d74bfabd4d3c24fe33/python/django_invoice/README.md#start-from-an-empty-folder)
on a dedicated queue. Its worker takes the first pending job.

For a new trial, download the version that can finish March by ID.

```sh
download=$(mktemp -d "$PWD/django-invoice.XXXXXX") &&
  curl -qfsSL --proto-redir '=https' --max-filesize 39002 --proto '=https' -o "$download/django-invoice.zip" \
    "https://github.com/primitivesystemsdev/examples/releases/download/django-invoice-c623d1c8/django-invoice.zip" &&
  python -IBS -c 'import hashlib, pathlib, sys
actual = hashlib.sha256(pathlib.Path(sys.argv[1]).read_bytes()).hexdigest()
sys.exit(0 if actual == sys.argv[2] else "SHA-256 mismatch")' \
    "$download/django-invoice.zip" \
    fc1037e8be69dbafed375b776a085ff37503897efa8856474599face38924869 &&
  mkdir "$download/review" &&
  python -IBS -m zipfile -e "$download/django-invoice.zip" "$download/review" &&
  review="$download/review" &&
  printf '%s\n' "$review"
```

Continue only if it prints a path. Review the Python files under
`django_invoice/` and `first_worker/` there. Run this offline check in the
same shell. It starts a worker on temporary data.

```sh
cd "$review" && python -B -m django_invoice.check
```

After `OK`, follow the extracted `django_invoice/README.md`. Keep the
`review` variable for the copy step. If `python -B -m django_invoice --help`
lacks `--work-demo`, that copy runs the first pending job. Only use its
worker on a dedicated queue with no other pending requests.
<!-- /checkout-only -->

## Try the handoff

Use a POSIX shell and CPython 3.12–3.14 with SQLite. In a fresh virtual
environment, install Django if needed with `python -m pip install Django==6.1.4`.
Start in the extracted folder containing `django_invoice/` and `first_worker/`
(or `python/` in a checkout). Review both packages before running the offline
check. It uses temporary data and covers rollback and lost replies.

```sh
review=$(pwd -P) && python -B -m django_invoice.check
```

After `OK`, try the queue below or [connect a development project](#connect-an-existing-development-project).
Keep `review` for the copy step.

### Create a queue

To step through it yourself, stay in the folder that contains both packages.
That is `python/` in a checkout or the extracted folder from the ZIP. This
creates a new queue and leaves it in place. Keep the printed path.

```sh
queue_dir=$(mktemp -d "$HOME/django-invoice.XXXXXX") &&
  queue="$queue_dir/jobs.sqlite" &&
  python -EBS -m first_worker.app_jobs init "$queue" &&
  printf '%s\n' "$queue"
```

Review [the calculation](../first_worker/app_jobs/calculation.py) and
[the allowed input](backend.py). Only if you approve this synthetic report
for owner 1, submit `march-close` once.

```sh
python -B -m django_invoice "$queue" --approve-demo
```

Read the receipt before pickup. After a restart or a lost reply to either
command, return to the same folder and set `queue` to the original absolute
path. Read without flags. Do not initialize another queue or approve again.

```sh
python -B -m django_invoice "$queue"
```

If already `SUCCESSFUL`, use the saved answer. If missing, unavailable or
mismatched, stop and check the original path and code. Only for
`march-close READY`, with approval to run and no other worker running,
finish owner 1's saved request and read it from a new process. Other
pending requests stay queued.

```sh
python -B -m django_invoice "$queue" --work-demo &&
  python -B -m django_invoice "$queue"
```

Expect `march-close SUCCESSFUL` and `{"minimumInvoices": 2}`. Only the worker
runs the calculation in this workflow. Repeating the approved request returns
its existing receipt. Keep the reviewed code to finish pending work after a
change.

If staff already approve invoices in Django admin, [add two actions](admin_report.md)
to queue a match and reopen its result. Use a separate queue for that test.

### What if the web app only has temporary disk?

Keep the completed queue on this machine. From a checkout, you can
[compare a TypeScript job with the saved Django result](https://github.com/primitivesystemsdev/examples/blob/main/examples/django-match/README.md)
and preview the bundle offline. Only the calculation moves. Your Django
backend, staff permissions and SQLite file stay local.

<!-- checkout-only -->
## Transfer the ZIP

To build a ZIP from source, run this once at the repository root. It
prints the SHA-256. If you received a ZIP, skip this command.

```sh
trial=$(mktemp -d "$HOME/django-invoice-build.XXXXXX") &&
  python -IBS python/django_invoice/bundle.py "$trial/django-invoice.zip"
```

The ZIP includes `django_invoice/` and `first_worker/`, with the
license in each folder. The worker checks the calculation file on disk,
so extract both packages. Use CPython 3.12–3.14 with SQLite and Django
6.1.4 in a private virtual environment. There are no other dependencies.

Set the ZIP path and a SHA-256 you trust independently of the file.
This unpacks into a fresh folder only if the digest matches.

```sh
zip_file="/absolute/path/to/django-invoice.zip"
expected="paste-the-separately-received-sha256"
python -IBS -c 'import hashlib, pathlib, sys
actual = hashlib.sha256(pathlib.Path(sys.argv[1]).read_bytes()).hexdigest()
sys.exit(0 if actual == sys.argv[2].lower() else "SHA-256 mismatch")' "$zip_file" "$expected" &&
  review=$(mktemp -d "$HOME/django-invoice-review.XXXXXX") &&
  python -IBS -m zipfile -e "$zip_file" "$review" &&
  printf '%s\n' "$review"
```

Review the code in the printed folder. Then run its offline check.

```sh
cd "$review" && python -B -m django_invoice.check
```

Continue only if the check passes. You can also step through
[the handoff](#try-the-handoff) from this folder, starting with queue creation.
<!-- /checkout-only -->

## Connect an existing development project

Use a development copy of your app that already runs on Django 6.1.4 and
CPython 3.12–3.14. Activate its environment. Stop if `django_invoice` or
`first_worker` is already a file, folder or importable package there.

In the shell where you ran the offline check, copy both folders beside
`manage.py`. The copy leaves existing files untouched.

```sh
app="/absolute/path/to/development-copy"
test -n "${review:-}" && test -f "$review/django_invoice/backend.py" &&
  test -f "$review/first_worker/app_jobs/jobs.py" &&
  cd "$app" && test -f manage.py &&
  python -B -c 'from importlib.util import find_spec
if any(find_spec(name) for name in ("django_invoice", "first_worker")):
    raise SystemExit("Package name already in use")' &&
  test ! -e django_invoice && test ! -L django_invoice &&
  test ! -e first_worker && test ! -L first_worker &&
  mkdir django_invoice first_worker &&
  cp -R "$review/django_invoice/." django_invoice/ &&
  cp -R "$review/first_worker/." first_worker/
```

Exclude both folders from automatic formatting. The backend rejects a changed
calculation. This task needs no `INSTALLED_APPS` entry.

If the copy succeeded, stay beside `manage.py` and create a new queue for the
app. Keep it on a persistent local disk outside the project and any served
files. Run the web app and worker under the same OS account.

```sh
queue_dir=$(mktemp -d "$HOME/django-invoice.XXXXXX") &&
  queue="$queue_dir/jobs.sqlite" &&
  python -EBS -m first_worker.app_jobs init "$queue" &&
  printf '%s\n' "$queue"
```

At the end of your development settings module, add this block with the
printed path. It copies your existing task backends, or Django's default
if you haven't configured any. Stop if your app already uses `invoices`.
Only enable the grant for the reviewed synthetic report.

```python
from django.conf import global_settings
from django.core.exceptions import ImproperlyConfigured

TASKS = dict(globals().get("TASKS", global_settings.TASKS))
if "invoices" in TASKS:
    raise ImproperlyConfigured("The invoices task backend name is already in use.")

TASKS["invoices"] = {
    "BACKEND": "django_invoice.backend.InvoiceBackend",
    "OPTIONS": {"DATABASE": "/absolute/path/to/jobs.sqlite", "APPROVE_DEMO": True},
}
```

From trusted application code, defer submission until the default database
transaction commits. Outside a transaction the callback runs immediately.

```python
from functools import partial
from django.db import transaction
from django_invoice.tasks import match

batch = {"invoices": [50, 75], "payment": 125}
transaction.on_commit(partial(match.enqueue, batch))
```

Reload the app after changing development settings. Submit the approved
request once. Then open another terminal beside `manage.py` with the same
environment active. Set `queue` to the printed path and check the receipt
before starting the worker.

```sh
queue="/absolute/path/to/jobs.sqlite"
python -B -m django_invoice "$queue"
```

After an uncertain reply to submission or pickup, repeat just the read
above. Stop on a missing or mismatched receipt or an unavailable queue.
Check the original path and code. If already `SUCCESSFUL`, read the result
in the app. Only for `march-close READY`, with approval to run and no
other worker running, finish just owner 1's saved `march-close`.

```sh
python -B -m django_invoice "$queue" --work-demo &&
  python -B -m django_invoice "$queue"
```

Expect `march-close SUCCESSFUL` and `{"minimumInvoices": 2}`. The web app
never starts the worker.

In the app, use `result = match.get_result("march-close")`. Call
`result.refresh()` to update that object and read `result.return_value`
after success. If a reply is lost, read the saved request by ID before
submitting again. Set `APPROVE_DEMO` to `False` and reload the app after
submission. The running app keeps the old value until you reload it.
You can still read accepted work. Django and queue commits are separate.
A crash between them can leave no receipt.

## Limits

This single-operator example accepts one fixed ID, owner, ordered batch
and code revision. Keep it private. Never let a request set the approval
flag or choose a function. The queue stores no task import path. The worker
can repeat work after interruption, so keep calculations side-effect free.

The receipt stays `READY` until the result is saved. A worker error
leaves it pending. Check the worker exit and output. Execution signals,
attempt counts, timings, `RUNNING` and `FAILED` aren't recorded. The adapter
uses the same private return field as Django 6.1.4's
[immediate backend](https://github.com/django/django/blob/839abf0081a919cce3b73c11830df1a3482f2443/django/tasks/backends/immediate.py)
so `refresh()` can update a result. Rerun the check before upgrading Django.
