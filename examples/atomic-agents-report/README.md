# Check a saved invoice report from Atomic Agents

A customer paid 125 cents. Could one invoice explain it? The app saves
a search across invoices of 50, 75 and 100 cents. A worker finishes after
the caller leaves. A fresh [Atomic Agents tool](report_tool.py) can read
the answer without chat history or permission to start work.

## Try it on one machine

From the repository root, use Bash or Zsh and Python 3.14 with SQLite
and pip. Setup downloads [Atomic Agents 2.17.0](https://pypi.org/project/atomic-agents/2.17.0/).
The rest runs offline with synthetic data and no model or account.
Save the printed directory. Stop on any setup error.

```sh
run=$(mktemp -d "$HOME/invoice-report.XXXXXXXX") &&
  printf '%s\n' "$run" &&
  python3.14 -m venv "$run/venv" &&
  "$run/venv/bin/python" -m pip install --only-binary=:all: atomic-agents==2.17.0
```

Review [demo.py](demo.py). Run this once for a new example.
It discards the reply to simulate a caller that left after approval.

```sh
PYTHONPATH="$PWD/python" "$run/venv/bin/python" -B examples/atomic-agents-report/demo.py approve "$run/march.sqlite" >/dev/null
```

## Check the original job

From the same checkout, restore `run` to the printed absolute directory
if you changed terminals. Use this command whenever the reply is missing.

```sh
PYTHONPATH="$PWD/python" "$run/venv/bin/python" -B examples/atomic-agents-report/demo.py check "$run/march.sqlite"
```

Only for `{"state":"pending"}`, have the operator run the worker once.
If the worker stops, check again before doing anything else.

```sh
PYTHONPATH="$PWD/python" "$run/venv/bin/python" -B examples/atomic-agents-report/demo.py work "$run/march.sqlite"
```

Repeat **check**. Expect `{"state":"succeeded","answer":2}`. The 50 and
75 cent invoices cover the payment. For `unavailable`, stop and check
access, the original disk, input and release. Never repeat approval or
initialize a new queue to recover a report.

## Wire the tool into your app

Use the [invoice worker](../../python/first_worker/app_jobs/README.md)
on one persistent local disk. In your dispatcher, construct
`InvoiceReportTool(jobs, select)` for the signed-in session. On every call,
`select()` must check current access to the selected report and return
`None` if denied. Otherwise return a `Selection` with the original owner,
request ID, calculation revision and input digest from the app's approval
record. Keep `share_answer=False` unless sharing the result is authorized.

Register only `tool.tool_name`, `tool.tool_description` and
`tool.input_schema.model_json_schema()` with your tool router. Validate
the arguments with `tool.input_schema.model_validate_json(arguments)`
and pass that object to `tool.run`. The only accepted JSON is `{}`.
Return just the status object's `model_dump_json(exclude_none=True)`.
An omitted answer means no count was shared. Only `no_match` means no
combination exists. Keep the database, approval and worker outside chat.

```sh
PYTHONPATH="$PWD/python" "$run/venv/bin/python" -B examples/atomic-agents-report/test_report_tool.py -v
```
