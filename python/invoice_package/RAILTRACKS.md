# Can I export the payment report yet?

A bookkeeper has two payment checks running. The first finishes, then the
chat closes. When they return, an agent can [check the saved results](railtracks_tool.py)
without asking for amounts or starting more work. An unmatched payment
still counts as a finished check.

## Try the reader without a model

From `python/` in this checkout, use Python 3.11+ with SQLite and Bash or
Zsh. The reader and worker use the standard library. Keep this synthetic
queue on one private, persistent disk. Worker commands pick up the oldest
pending job for this calculation. Use them only in a dedicated demo queue.

**Already saved these checks?** Set `db` to the original absolute queue
path. Skip setup and go straight to [read the status](#read-the-status).

For a new example, review [payments A and B](./__main__.py). If you approve
both calculations, run once and keep the printed directory.

```sh
demo=$(mktemp -d "$HOME/payment-report.XXXXXXXX") &&
  echo "$demo" &&
  db="$demo/receipts.sqlite" &&
  python3 -EBS -m first_worker.app_jobs init "$db" &&
  python3 -EBS -m invoice_package approve-demo "$db" &&
  python3 -EBS -m first_worker.app_jobs work "$db"
```

## Read the status

In a new terminal, return to `python/` and set `db` to the saved directory's
`receipts.sqlite` file. Each check reads the original queue.

```sh
python3 -EBS -m invoice_package.railtracks_tool "$db"
```

- `{"state": "pending", "finished": 1, "total": 2}` means one payment has
  finished. If no worker is active, run one pass below. At zero finished,
  you’ll need two passes. Check the result after each.
- `{"state": "ready", "total": 2, "unmatched": 1}` means B finished too.
  No combination of its two 50-cent invoices adds up to 80 cents.
  Skip the worker and [export the report](README.md#export-a-finished-report)
  separately if authorized.
- On `unconfirmed` or any error, stop. Check access, the original folder,
  approved inputs and calculation version. An interrupted approval may
  have saved only one payment. Never initialize a new queue for recovery.

```sh
python3 -EBS -m first_worker.app_jobs work "$db" &&
  python3 -EBS -m invoice_package.railtracks_tool "$db"
```

## Add the tool to Railtracks

With [Railtracks 1.9.2](https://pypi.org/project/railtracks/1.9.2/) in your
Python environment, run the same check through a Flow. It uses a single
[function node](https://docs.railtracks.org/documentation/agent_design/tools/function_tools/)
and needs no model or API key. Use a clean project without a private
`.env` file. These options turn off Railtracks event storage, use the local
model cost map and disable dotenv loading. The direct reader and the Flow
should return the same JSON. The Flow was tested with Python 3.13.14.

```sh
RAILTRACKS_DISABLE_EVENTS=True LITELLM_LOCAL_MODEL_COST_MAP=True PYTHON_DOTENV_DISABLED=1 \
  python3 -EB -m invoice_package.railtracks_tool "$db" --railtracks
```

In your own app, pass `payment_export_tool(current_selection)` in the
agent's `tool_nodes`. Import the factory from `invoice_package.railtracks_tool`.
Supply a synchronous `current_selection()` callback that checks the current
user's permission on every call. Railtracks can run it on another thread.
Use a thread-safe lookup bound to the session. Return `None` to deny access,
or return
`(Jobs(absolute_path), owner, approved_payments)` from trusted app state.
Use the [worker's Jobs class](../first_worker/app_jobs/jobs.py) and a mapping
of approved request IDs to original batches like `PAYMENTS`. Never use the
demo owner for customers.

The agent supplies no arguments. The tool returns only the state and
aggregate counts. The reader checks the owner, original inputs and calculation
revision for every payment. One missing or mismatched receipt hides all
counts. A ready result grants no permission to write files or settle payments.

For two approved payments, [download the matching ZIP in the app](README.md#download-a-report-for-your-own-payments).
The `invoice_package export` command always exports the demo shop's A and B.
