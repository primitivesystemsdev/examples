---
name: first-django-worker
description: Run a first Django 6 report outside the request with Django Tasks and SQLite, without Redis or a broker. Use when enqueue() blocks a view, a job must wait for commit, or a worker needs to finish one saved request after a restart or lost reply.
---

# Run a first Django task outside the request

**Already submitted or unsure?** [Read the original request](#finish-one-saved-request) before downloading anything, setting up a queue or starting a worker.

[Check the task backend](#if-the-view-still-waits) first. Keep quick calculations inline and use an existing worker when available. For a first worker on one machine, try this synthetic report on private, persistent local disk. It matches a 125-cent payment to two invoices of 50 and 75 cents. No project, migration or account is needed.

## Try one report

Stay within the developer's permission to download, edit and run code. Use a POSIX shell, curl and an active CPython 3.12–3.14 virtual environment with SQLite and Django 6.1.4. In a fresh environment, install Django if needed with `python -m pip install Django==6.1.4`. Keep the printed paths private for recovery. Stop on failure or a digest mismatch.

Download the [reviewed example](https://github.com/primitivesystemsdev/examples/tree/c623d1c8aa9e4cc34b7d93696a55cd4d2be7236d/python/django_invoice) into a new folder. Verify its SHA-256 before extraction.

```sh
trial=$(mktemp -d "${HOME:?}/django-invoice.XXXXXX") &&
  zip_file="$trial/django-invoice.zip" &&
  curl -qfsSL --proto '=https' --proto-redir '=https' --max-filesize 39002 -o "$zip_file" \
    "https://github.com/primitivesystemsdev/examples/releases/download/django-invoice-c623d1c8/django-invoice.zip" &&
  python -IBS -c 'import hashlib, pathlib, sys
actual = hashlib.sha256(pathlib.Path(sys.argv[1]).read_bytes()).hexdigest()
sys.exit(0 if actual == sys.argv[2] else "SHA-256 mismatch")' \
    "$zip_file" fc1037e8be69dbafed375b776a085ff37503897efa8856474599face38924869 &&
  review="$trial/review" &&
  mkdir "$review" &&
  python -IBS -m zipfile -e "$zip_file" "$review" &&
  printf 'review=%s\n' "$review"
```

Review both packages in the printed folder, especially `django_invoice/backend.py` and `first_worker/app_jobs/calculation.py`. In the same shell, run the offline check.

```sh
cd "${review:?}" && python -B -m django_invoice.check
```

`OK` covers rollback, a lost reply and picking March while April and another owner's March stay pending. Those test queues are temporary. Stop here if the developer only wanted a test.

For a **new** approved demo, stay in this folder. Create the queue and submit owner 1's `march-close` once. Keep the printed queue path even if the reply is lost.

```sh
queue="${trial:?}/jobs.sqlite" &&
  python -EBS -m first_worker.app_jobs init "$queue" &&
  printf 'queue=%s\n' "$queue" &&
  python -B -m django_invoice "$queue" --approve-demo
```

## Finish one saved request

After submission, a restart or any uncertain reply, read without flags. Use the original code, environment and OS account. Return to the folder containing both packages (beside `manage.py` for an app). Restore `queue` to the original absolute path, the `invoices` backend's `OPTIONS["DATABASE"]` in an app. Never run `init` or `--approve-demo` for recovery.

```sh
python -B -m django_invoice "${queue:?Set the original queue path}"
```

- If the read succeeds with `march-close SUCCESSFUL` and `{"minimumInvoices": 2}`, report the saved answer and stop.
- `march-close READY` means no answer has been saved yet. A worker may still be running. A failed worker can leave the same status. Never retry automatically.
- For a missing, unavailable or mismatched receipt, stop. Check the path, reviewed code and whether the web transaction committed.

Only for `READY`, with approval to run and no active worker, finish owner 1's March request. Unless using the exact ZIP above, check `python -B -m django_invoice --help` first. If `--work-demo` is absent, stop. The general worker can take another job. Never replace the original packages to recover a request.

```sh
python -B -m django_invoice "${queue:?}" --work-demo >/dev/null &&
  saved=$(python -B -m django_invoice "$queue") &&
  test "$saved" = 'march-close SUCCESSFUL
{"minimumInvoices": 2}' &&
  printf '%s\n' "$saved"
```

Only the separate read confirms completion. If the worker's reply is lost, repeat only the read. Check the worker's exit before considering a retry. An interruption before saving can cause the calculation to run again.

## If the view still waits

Inspect the task's backend in `TASKS`. Inside a transaction, `transaction.on_commit()` defers enqueueing until commit. With `ImmediateBackend` the view still waits. Outside a transaction the callback runs immediately. [Follow four requests](https://github.com/primitivesystemsdev/examples/blob/711bca1e8e9e6bc501797d19ba1877bcf94c7a07/python/django_invoice/request.md#see-the-order-in-a-request) to compare direct execution, deferred execution, rollback and a queued request. That separate test is absent from the ZIP above.

## Connect a development project

For a development copy, follow **Connect an existing development project** in the extracted `django_invoice/README.md`. Keep the reviewed packages unchanged. Preserve existing task backends. Use a fresh app queue and a free `invoices` alias. Inside the default database transaction, use `transaction.on_commit(partial(match.enqueue, batch))` with `functools.partial` and the reviewed batch. Set `APPROVE_DEMO` back to `False` and reload after submission. The web and queue commits are separate, so a crash between them can leave no receipt.

In Django, use `result = match.get_result("march-close")`. Call `result.refresh()` before reading `result.return_value` after success. This backend accepts only the fixed synthetic report. For real model rows, use a suitable backend, enqueue the approved row ID after commit, recheck access and make repeat execution safe.
