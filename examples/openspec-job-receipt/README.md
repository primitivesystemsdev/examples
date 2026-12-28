# Can a worker finish after the app loses a reply?

A bookkeeper starts a report and closes the page. The app has committed
the request, but the receipt never reaches the browser. The first worker
then exits after calculating the answer. Can a new session find the same
job, and can another worker finish it?

This [OpenSpec schema](openspec/schemas/job-receipt/schema.yaml) from
Primitive Systems adds a [receipt](openspec/changes/add-invoice-match/receipt.md)
between the proposal and the specification. It asks how the caller can
recover one approved calculation before the team chooses infrastructure.
If work can stop when the request ends and fits the time limit, keep it
inline. Keep a queue you already run if it meets the deadline.

## Try the two failures offline

**No checkout?** [Download the project ZIP and check its SHA-256](https://github.com/primitivesystemsdev/examples/releases/tag/openspec-receipt-9ca65a1b).
Extract it into a new folder and open `examples/openspec-job-receipt`.
Keep the hidden `.openspec.yaml` file if you move the project.

From this directory, review [the drill](openspec/schemas/job-receipt/drill/rehearse.py)
and the [worker](openspec/schemas/job-receipt/drill/app_jobs/jobs.py).
Use Python 3.11+ with SQLite. No package install, OpenSpec, account,
network or model is needed. Run only with permission to create a temporary
queue and start three local processes.

```sh
python3 -I -S -B openspec/schemas/job-receipt/drill/rehearse.py --demo
```

The sample uses a 125-cent payment and invoices for 50, 75 and 100 cents.
The first process exits after saving. The next exits after computing.
Its replacement finishes the same job. A second owner can't see it,
and changing the payment under the same ID fails. Expect **one saved
job, two calculations and one stored answer**. The minimum is two invoices.
The drill removes its own temporary queue. It accepts no app or database path.

This tests a pure calculation and a SQLite store. Sign-in, retry limits,
production latency and external effects still need their own tests.
A payment or email could happen twice even if only one result is stored.

## Inspect the example change

Use [OpenSpec 2.4.2](https://github.com/Fission-AI/OpenSpec/releases/tag/v2.4.2)
with Node.js 22.20+ in this directory. OpenSpec schema commands are
experimental. The following Bash or Zsh commands inspect the example
without running an agent. Keep the hidden
[.openspec.yaml](openspec/changes/add-invoice-match/.openspec.yaml) with it.

```sh
(
  set -e
  export OPENSPEC_TELEMETRY=0 DO_NOT_TRACK=1 CI=true
  openspec schema validate job-receipt
  openspec validate add-invoice-match --type change --strict
  openspec status --change add-invoice-match
  openspec instructions apply --change add-invoice-match --json
)
```

Expect five planning artifacts complete and all seven implementation tasks
open. The apply output includes the receipt alongside the proposal, specs,
design and tasks. Check `instructions apply` even when strict validation
passes. A missing `receipt.md` blocks apply but can still pass the spec
check. A file can also exist with every observation unchecked. Compare
the receipt with your application tests before checking off tasks.

## Use it on one change

In your initialized OpenSpec project, check `openspec schema which job-receipt`.
Only proceed if that name is absent. Use a clean, reviewed source folder
without links or generated files.
After approval, replace the absolute path in this block. It copies one
schema into the current project and stops if the destination exists.

```sh
(
  set -eu
  src="/absolute/path/to/examples/openspec-job-receipt/openspec/schemas/job-receipt"
  test -f "$src/schema.yaml"
  test -d openspec
  test ! -L openspec
  test ! -L openspec/schemas
  mkdir -p openspec/schemas
  mkdir openspec/schemas/job-receipt
  cp -R "$src/." openspec/schemas/job-receipt/
)
```

Verify the path is the project copy. Use a new change name.

```sh
openspec schema which job-receipt &&
openspec schema validate job-receipt &&
openspec new change plan-month-end --schema job-receipt &&
openspec instructions proposal --change plan-month-end --json
```

The project default stays in place. For example, give your coding agent
this request.

> Plan the existing change `plan-month-end`. Check the request limit and
> whether the report must survive a disconnect. Read each ready artifact's
> instructions. Ask before writing files or running tests. Stop before
> implementation and show me how to recover after a lost reply.

After the proposal, use `openspec instructions receipt --change plan-month-end --json`.
Fill in the receipt before writing specs, design and tasks. Use
`openspec status --change plan-month-end` to see what comes next.
Record observations from your application in the receipt. Leave untested
cases open even if the reference drill passed.

## Build the worker

With a checkout, [test the FastAPI route](../../python/first_worker/README.md#test-a-lost-202)
against the same five cases. The app exits before the client receives
the 202. A new app checks the original ID before any worker runs.

For one machine with persistent storage, [connect this worker to FastAPI](../../python/first_worker/app_jobs/README.md).
On separate machines with an existing database, [use the PostgreSQL example](../../python/postgres_reports/README.md).
If a real reply has already gone missing, [check the original save](../../python/first_worker/app_jobs/README.md#check-a-saved-report-after-a-500)
before doing anything that could create work.

[MIT license](LICENSE). The three Python files in
[app_jobs](openspec/schemas/job-receipt/drill/app_jobs) are unchanged from
[the reviewed worker](https://github.com/primitivesystemsdev/examples/tree/5ea4d232906c3a6794bdf3f0a977c5c3f95e3c36/python/first_worker/app_jobs)
and include their [original notice](openspec/schemas/job-receipt/drill/app_jobs/LICENSE).
