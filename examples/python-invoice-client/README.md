# Call a Node invoice worker from a generated Python client

Generate a client from the [invoice OpenAPI file](../invoice-openapi/openapi.json).
Submit 1,000 amounts from Python, let the caller exit, then run the Node worker
and read the total from a new Python process. The [local HTTP server](../invoice-http/server.mjs)
uses a private Unix socket. No hosted service, account or API key is needed.

Use macOS or Linux, Bash or Zsh, Python 3.14 with pip, and Node 24.24+ on 24.x
or 26.15.1+ on 26.x. Start in the repository root. The Python install downloads
packages. After setup the demo can run offline.

## Generate and start the demo

Use a fresh directory and stop if any setup command fails.

```sh
demo=$(mktemp -d) &&
cp examples/invoice-http/server.mjs examples/invoice-openapi/openapi.json \
   examples/python-invoice-client/invoice.py "$demo/" &&
node_cli="$PWD/examples/first-worker.mjs" &&
cd "$demo" &&
python3 -m venv .venv &&
. .venv/bin/activate &&
python -m pip install --only-binary=:all: openapi-python-client==0.30.0 &&
openapi-python-client generate --path openapi.json --meta none \
  --output-path invoice_client --fail-on-warning &&
node "$node_cli" --init --example &&
pwd
```

Review the generated `invoice_client/`, `invoice-worker/report.mts` and
`invoice-worker/first-job/job.json`. Keep this single-user demo private.
The server supplies one fixed account. Use only synthetic amounts.

Start the server in that terminal. A short temporary path leaves room for
the socket name on macOS.

```sh
TMPDIR=/tmp node server.mjs
```

## Submit, stop and check

In a second terminal, change to the directory printed by `pwd`. Copy the
socket path after `Listening on` into the assignment below.

```sh
socket='PASTE_THE_SOCKET_PATH_HERE'
.venv/bin/python invoice.py "$socket" submit &&
  .venv/bin/python invoice.py "$socket" check
```

Expect **202** twice. The POST confirms `/invoices/max-batch` in both the
body and the Location header. The GET says `pending`.

## Recover a lost submit reply

If the submit reply goes missing, skip `check` and run `recover`.
To practice after a restart, stop the server with Ctrl+C and start it
again in the same directory with `TMPDIR=/tmp node server.mjs`. Update
`socket` in the second terminal with the new path.

```sh
.venv/bin/python invoice.py "$socket" recover
```

This sends the original ID and ordered amounts under the same account to
`POST /invoices/requests/confirm`. A **200** confirms the input and returns
the matching path and `pending` or `succeeded`. Only then does `recover` send
one GET. Both requests only read. It never submits or retries, and it stops
on any error. The GET line tells you what to do next.

- **202 `pending`** — The invoice is saved but unfinished.
  [Finish only this invoice](#finish-only-this-invoice).
- **200 `succeeded`** — You have the result, 1,000 amounts totaling
  **100,000,000,000 cents**. Skip the worker. You can [save the CSV](#save-the-confirmed-total).

You can still run `confirm` and `check` separately. If your copy of
`invoice.py` has no `recover`, run `confirm`, then `check` only after a match.

### Finish only this invoice

Continue only if `recover` exited successfully, its GET returned **202**
with `pending`, and no other worker is running.
Avoid `work-next` here. It takes the oldest request, which could be another
invoice. `work-checked` runs one named job, and only if its input matches
the saved bytes.

The route names the job with a hash of the owner and invoice ID. Its input is
the amounts alone, written by `JSON.stringify` with no newline. This block
rebuilds both for the demo's `local-demo` account. SQLite already holds the
original amounts. The pipe passes them to the worker without writing another
file. Run this in the second terminal, from the demo directory.

```sh
(
  set -o pipefail
  cd invoice-worker &&
  job=$(node -p 'require("node:crypto").hash("sha256", JSON.stringify(["local-demo", "max-batch"]))') &&
  node -e 'process.stdout.write(JSON.stringify(Array(1_000).fill(100_000_000)))' |
    node first-job/worker.mjs work-checked "$job"
)
```

If it succeeds, run `recover` again. Expect **200** twice, with the total above.

If the worker reports an error or its reply is lost, run `recover` before
doing anything else. If you changed the amounts or owner and can't reproduce
the originals exactly, including their order, leave the job pending. Keep the
queue and worker files. Don't guess at the input, resubmit or fall back to
`work-next`.

## Save the confirmed total

After `recover` shows `succeeded`, run this once in the private demo directory.

```sh
.venv/bin/python invoice.py "$socket" save-csv
```

This creates `max-batch.csv` with the invoice ID, count and total in cents.
The new file is private and never replaces an existing file. Saving needs
a filesystem that supports hard links.

**Lost the save output?** Check the existing file in the same directory instead
of saving again. After a server restart, update `socket` first.

```sh
.venv/bin/python invoice.py "$socket" check-csv
```

Both commands confirm the original amounts and read the result. Neither submits
or runs a job. Only `check-csv` reads the existing private file. Look for
`Verified max-batch.csv` and the file SHA-256.
If the file is missing or differs, stop and check the directory and original
receipt. `verify` below replays a submission. It does not check the CSV.

To compare the TypeScript calculation locally, [replay the saved answer](../invoice-replay/README.md) with `max-batch`. Your Python client can stay closed. This skips the submission test below.

## Replay the request on purpose

This optional test isn't part of recovery. `verify` sends two submission
requests, so run it only on this synthetic demo, after `recover` shows
`succeeded`.

```sh
.venv/bin/python invoice.py "$socket" verify
```

`verify` checks the completed result, replays the original POST (202),
changes the first amount under the same ID (409), checks that the original
result is intact (200) and reads an unused ID (503).

When you're done, with or without the replay, stop the server with Ctrl+C.
The SQLite file stays in the private demo directory.

## Handle both GET success codes

[The caller](invoice.py) uses `sync_detailed` so the generated model and
status code are available together. `check` only reads. The
[HTTPX2 transport](https://pydantic.dev/docs/httpx2/advanced/transports/)
sends requests through the socket. The localhost base URL supplies the HTTP
origin. Environment proxies and redirects are off.

- **Submit disconnect, timeout or 503** — Use `confirm` with the original input. A GET by
  ID alone could return an earlier invoice.
- **Confirm disconnect, timeout or 503** — The status is unknown. Wait and retry only
  `confirm`. A missing request and an unreadable queue look the same.
- **Confirm 404 or missing client method** — Check the server version and
  regenerate the client from the matching spec. An older route cannot tell
  you whether the invoice was saved. Stop without replaying the request.
- **Submit or confirm 409** — Stop. The ID belongs to another input or job version.
- **401** — Check the original signed-in account. Never supply an account
  in the invoice body.
- **Unexpected status or invalid reply** — Stop and check the server and
  client versions. Do not assume the invoice was rejected.
- **GET 503** — The route cannot confirm the job. For a confirmed submission,
  wait and retry `check`. A missing job and an inaccessible job look alike.

`verify` sends submission requests. Use it only for the synthetic
replay test, never for recovery.

Before using this pattern with real invoices, authenticate all three routes on
the server and bind the account to the verified identity. Keep the server
and worker on the same persistent, private storage.
