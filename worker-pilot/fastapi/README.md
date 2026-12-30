# What survives a FastAPI restart after HTTP 202?

A client can read `202 Accepted` and still lose the work. FastAPI’s [BackgroundTasks](https://fastapi.tiangolo.com/tutorial/background-tasks/) runs a callback [inside the app process](https://starlette.dev/background/). An abrupt stop can interrupt it.

[Move the stop point in the replay](https://primitivesystemsdev.github.io/examples/fastapi/), or run the same two apps locally. Both forecast how often demand exceeds a stock of 300. Only one saves the request in SQLite before replying.

**Try a callback crash after 202.** [Recover one CSV in a fresh FastAPI checkout](https://github.com/primitivesystemsdev/examples/blob/dda84d396db470d98535420c7660cadd59888095/python/first_worker/README.md#test-a-lost-202). Both customers requested `march`. The test checks their receipts separately, finishes only the second request and prints `125,yes,2`. The first stays pending until the temporary queue is removed. This example runs from source and takes no database argument.

Did the caller lose the 202 itself? [Try recovering just their invoice match](#recover-one-invoice-match-after-a-lost-202) while someone else has the same report ID. Try the offline ZIP for a new example. For an existing request, check the original receipt.

**Did the worker finish but the download stop?** [Resume the last row in your browser](https://primitivesystemsdev.github.io/examples/fastapi/resume/). Watch the live data change or revoke access without setting up a database.

## Run it without cloning

Use macOS or Linux with [uv](https://docs.astral.sh/uv/guides/scripts/). We tested uv 0.11.21 with Python 3.14.

1. Open [background_stop.py](../../python/background_stop.py) on GitHub. Choose **Raw**, read the script and save it as `background_stop.py` in a new, private directory.
2. In that directory, run the command below. Setup can download Python, our demo wheel and the FastAPI and Uvicorn dependencies. The script pins the wheel by URL and SHA-256. The test starts two local apps in turn on private Unix sockets and deliberately stops one of its own Uvicorn processes per case.

```sh
uv run --no-build --python 3.14 --script background_stop.py
```

The first app returns 404 after the stop. The second still has a pending request. Allow two five-second waits before you see the final line.

```text
Only the saved request survived the stop. A separate worker finished it.
```

## Recover one invoice match after a lost 202

**For a real lost reply**, sign in as the original owner and GET the original report URL. Match the ID, revision and input digest to the server approval. If the receipt is missing or different, stop. Never POST again to check.

**Copied `run_worker.py` into your app?** Check `python3 -EBS run_worker.py --help` in the original folder. If it lists `--check-approved`, [check one invoice report](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/a97edf9c0cfdb3d38cf0616bfecfac47c74b7b35/README.md#finish-one-approved-report) with the original server approval. Leave older runners in place. A waiting worker can take a different customer’s report even with `--max-jobs 1`.

In the [FastAPI starter](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/3646f7a892179470db00db6da1d6851201538e70/README.md#finish-one-approved-report), use its own read-only receipt check. Stop after checking. Picking up a pending job requires a separate decision by the operator, the matching calculation and no other worker running.

For the Full Stack template, [check the saved report from the dashboard](../../python/postgres_reports/full_stack/README.md#check-a-saved-report-from-the-dashboard) with the original account and database. The SQLite demo can return an identical receipt. Match the ID, revision and input digest to the approval before using the result.

**Using the FastAPI starter?** Restore the original `REPORT_DB` in the same project and [check the March receipt](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/3646f7a892179470db00db6da1d6851201538e70/README.md#check-the-original-receipt). Don’t approve again. Once the 125-cent sample succeeds, [save the full GET response](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/3646f7a892179470db00db6da1d6851201538e70/README.md#compare-the-completed-march-match) alongside the private queue.

```sh
uv run --locked --group demo python -B demo.py receipt march --save-receipt "$REPORT_DB.march.json"
```

This starts no work and won’t overwrite a file. In the [March ZIP](../../examples/fastapi-match/README.md#download-the-march-example), use **Check a saved receipt** with that file. The replay below and the temporary `recover` trial have no receipt to keep.

Two owners approved reports named `march` with the same 125-cent payment and invoices for 50 and 75 cents. Owner 2 queued first. FastAPI sent both replies, but owner 1 never received theirs. [Try the replay](https://primitivesystemsdev.github.io/examples/fastapi/#lost-202). Pick **Take the next job**, then **Pick owner 1**. Each choice starts from the same two pending reports.

In the separate reuse check, pick **Changed amounts**. Both pairs need two invoices, but only one pair matches the approval. Pick **Changed worker**. The new version has no answer yet.

**For a new offline example**, [download and verify the March ZIP](../../examples/fastapi-match/README.md#download-the-march-example). Follow **Try March without an account** in the included README. Python saves a synthetic invoice match in SQLite and TypeScript checks it. Expect `"matchesSavedResult":true`. Use macOS or Linux, Python 3.11+ with SQLite and Node 24.24+ on 24.x or 26.15.1+ on 26.x. No package installs or server needed.

For the real FastAPI test on macOS or Linux, [review the v1.7.1 example](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/6f191e4610bb060353eecd8ae3aa384805eccc94/README.md#recover-one-report-after-a-lost-202). In an empty private directory with Git and uv, run the following. Setup may download Python, the pinned project and dependencies.

```sh
uvx --isolated --python 3.14 --from "git+https://github.com/primitivesystemsdev/gh-fastapi-worker@6f191e4610bb060353eecd8ae3aa384805eccc94" --with fastapi==0.168.3 primitive-fastapi-worker recover
```

Already using GitHub CLI? Check `gh extension list` for `primitivesystemsdev/gh-fastapi-worker` v1.4.0 through [v1.12.0](#check-a-short-commit-id) and confirm `gh fastapi-worker --help` lists `recover`. With FastAPI and Pydantic 2 on a trusted `python3` (3.11–3.14 with SQLite), run `gh fastapi-worker recover`. For any other source or version, leave it in place and use the pinned uvx command.

The trial approves two synthetic requests. It calls FastAPI over ASGI, discards owner 1’s reply and exits the submitting process before any worker runs. It needs no account, credentials or listening port. It never loads your app. The command takes no queue or owner arguments and removes its temporary SQLite queue on exit. Expect these fields.

```json
{
  "id": "march",
  "lostStatus": 202,
  "owner": 1,
  "before": "pending",
  "after": "succeeded",
  "minimumInvoices": 2,
  "otherOwner": 2,
  "otherBefore": "pending",
  "otherAfter": "pending"
}
```

The worker checks the original owner, ID, calculation revision and input digest before pickup. A fresh FastAPI process reads both receipts. Owner 1 gets a match with two invoices, without a second POST. Owner 2 must still be pending. A queue-wide worker limited to one job would have finished owner 2 first.

**Need the CSV after a restart?** With [v1.12.0](#check-a-short-commit-id), [try `gh fastapi-worker init-invoice-csv`](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/d05e0dd3f2b34780061a9a15c0b0a8937310ab74/README.md#try-an-invoice-csv-download) in a fresh private folder outside your app. Review the copied files first. The separate test checks two `march` downloads in memory. One customer gets `125,yes,2` and the other gets `126,no,`.

### Check a short commit ID

For `primitivesystemsdev/gh-fastapi-worker`, `gh extension list` can show a short ID instead of a tag. For v1.12.0, check the tag on GitHub.

```sh
gh api repos/primitivesystemsdev/gh-fastapi-worker/commits/refs/tags/v1.12.0 --jq .sha
```

Expect `d05e0dd3f2b34780061a9a15c0b0a8937310ab74`. For v1.9.0 (`a97edf9c`), use this lookup instead.

```sh
gh api repos/primitivesystemsdev/gh-fastapi-worker/commits/refs/tags/v1.9.0 --jq .sha
```

Expect `a97edf9c0cfdb3d38cf0616bfecfac47c74b7b35`. For another supported version, look up its own tag. The installed ID must match the start of the verified commit for that release. If the source or ID is uncertain, leave the extension in place and use the pinned uvx trial in a fresh directory.

## Compare BackgroundTasks with a saved request

How few invoices explain a 125-cent payment when the invoices are 50 and 75 cents? Choose one way to compare two FastAPI routes on macOS or Linux. Neither opens a port.

**With Git and uv**, [review the invoice example](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/6f191e4610bb060353eecd8ae3aa384805eccc94/README.md#what-happens-if-the-process-stops-after-fastapi-sends-202) and run this in an empty private directory. uvx can download the pinned project, Python and dependencies into an isolated environment. No GitHub CLI extension is needed.

```sh
uvx --isolated --python 3.14 --from "git+https://github.com/primitivesystemsdev/gh-fastapi-worker@6f191e4610bb060353eecd8ae3aa384805eccc94" --with fastapi==0.168.3 primitive-fastapi-worker compare
```

**With GitHub CLI**, check `gh extension list` first. For `compare`, use `primitivesystemsdev/gh-fastapi-worker` v1.1.0 through [v1.12.0](#check-a-short-commit-id). Leave other versions and sources in place and use uvx above. If the extension is absent and you want to keep it, [review the v1.12.0 install steps](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/d05e0dd3f2b34780061a9a15c0b0a8937310ab74/README.md#install).

With FastAPI and Pydantic 2 available to a trusted `python3` (3.11–3.14 with SQLite) on PATH, run

```sh
gh fastapi-worker compare
```

If you need the packages, uv can supply them for one run of the installed extension. Setup may download Python and dependencies.

```sh
uv run --isolated --no-project --python 3.13 --with fastapi==0.168.3 -- gh fastapi-worker compare
```

The command calls FastAPI directly through ASGI. After confirming that the app sent a complete 202 response, it deliberately stops its own temporary processes in the two interrupted cases. It uses a fresh queue and synthetic data.

| Case | What a separate process finds |
|---|---|
| Callback runs normally | `2` invoices |
| Process stops after 202, before the callback calculates | `null` |
| Request is saved before 202, then the process exits | `pending`, then `succeeded` with `minimumInvoices` of 2 |

Only one owner submitted a report in this comparison. A different owner gets 404. The trial removes its temporary queue on success. For the stock forecast over a real socket, use the Uvicorn tests on this page.

If you need the request to survive a restart, [try the editable FastAPI starter](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/3646f7a892179470db00db6da1d6851201538e70/README.md#try-a-restart) or [keep your existing invoice handlers](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/3646f7a892179470db00db6da1d6851201538e70/README.md#already-have-the-invoices-on-your-server). Both need one persistent disk. For a short callback you can afford to lose, keep `BackgroundTasks`.

## Keep a worker waiting for requests

For a stock forecast, [wait for one approval](../../python/first_worker/README.md#start-the-worker-before-approval). The invoice worker below uses a different queue.

The `recover` trial removes its temporary queue. To keep a new invoice result, create `report_jobs/` and `run_worker.py` together. Already sent a request from the two-terminal example? [Read the original receipt](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/6f191e4610bb060353eecd8ae3aa384805eccc94/README.md#read-the-sample-receipt) and skip setup.

**Does the app already import `report_jobs`?** A new `report_jobs/` directory can change what Python imports. Version 1.7.1 stops when it finds a matching module beside the new directory. Check other import paths separately.

If the name is taken, skip the waiting runner below. It imports `report_jobs` by name. [Give a new, checked copy an unused name](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/6f191e4610bb060353eecd8ae3aa384805eccc94/README.md#add-the-worker-to-your-app), such as `settlement_jobs`, before creating a queue. Leave any existing worker and queue in place.

On macOS or Linux, use Bash or Zsh with Python 3.11–3.14 and SQLite available as `python3`. Start in an empty private directory. Pick one setup method. Neither starts a worker or creates a queue.

**With Git and uv**, [review v1.7.1](https://github.com/primitivesystemsdev/gh-fastapi-worker/tree/6f191e4610bb060353eecd8ae3aa384805eccc94) first. Setup can download Python, the project and build dependencies. No GitHub CLI extension is needed.

```sh
(
  for step in init check add-runner check-runner; do
    uvx --isolated --python 3.14 --from "git+https://github.com/primitivesystemsdev/gh-fastapi-worker@6f191e4610bb060353eecd8ae3aa384805eccc94" primitive-fastapi-worker "$step" || exit 1
  done
)
```

**With GitHub CLI**, if `gh extension list` shows `primitivesystemsdev/gh-fastapi-worker` v1.6.1 through [v1.12.0](#check-a-short-commit-id), review the installed release and run this instead. Leave older installations and existing projects alone.

```sh
gh fastapi-worker init &&
gh fastapi-worker check &&
gh fastapi-worker add-runner &&
gh fastapi-worker check-runner
```

Stop on any error. Review the copied files. In that same directory, [try one payment in two terminals](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/6f191e4610bb060353eecd8ae3aa384805eccc94/README.md#try-it-in-two-terminals). Save the printed `cd` line to restore both the folder and the queue path. Expect `succeeded minimumInvoices=2` when you read the receipt.

Use one worker per private queue on persistent local disk. It can take approved jobs from every owner in that queue. With `--max-jobs 1` it can wait indefinitely for new work.

## Run the abrupt-stop test

From a checkout of this repository on macOS or Linux, use uv and CPython 3.14. Setup downloads packages to a new environment. The [test](../../python/background_stop.py) uses temporary directories and private Unix sockets. It starts its own Uvicorn processes and deliberately kills one child per case. No account, API key or hosted worker is involved.

```sh
trial=$(mktemp -d "$HOME/fastapi-test.XXXXXXXX") &&
uv venv --python 3.14 "$trial/env" &&
uv pip install --python "$trial/env/bin/python" --only-binary :all: fastapi==0.168.3 uvicorn==0.58.0 &&
"$trial/env/bin/python" -EB python/background_stop.py
```

The client reads a complete 202. The test waits until the callback reaches the calculation, stops the process there, restarts the app and reads the original URL. It runs the two cases separately. Expect two five-second waits for the saved request.

| App | First GET after restart | Can another process finish it? |
|---|---|---|
| Callback that saves only the answer | 404, no saved result | No record of the request |
| `first_worker serve --background-tasks` | 200, `pending` | Yes, from the same SQLite file |

The 404 is how this example reports a missing result. Restarting alone starts no work. With FastAPI stopped, the test runs `python -m first_worker work` once. After another restart the same URL returns `succeeded`, with 49,415 stockouts and a total shortfall of 1,319,085 units in 100,000 trials. The client sent just one POST per case.

We also tried stopping each app **after** it saved its answer, and sending a single interrupt **before** letting the callback finish. Both apps kept their answers in those separate tests on macOS. [Uvicorn can wait for background tasks during graceful shutdown](https://uvicorn.dev/server-behavior/#graceful-process-shutdown). A forced stop or a shutdown timeout can cut that wait short.

## Recover your own local forecast

Follow the [FastAPI example](../../python/first_worker/README.md#can-fastapi-backgroundtasks-pick-up-the-job) to approve one forecast. After a restart, check the original status URL first. A saved receipt can still say `pending` when the answer is already on disk.

If the status endpoint still reports `pending` and no callback or worker is running, use the original code and database. From `python/` in the checkout, run the worker once.

```sh
.venv/bin/python -m first_worker work
```

With the API running again, observe the retry interval and read the same request.

```sh
.venv/bin/python -m first_worker status
```

Keep the old request. Approving again is unnecessary. A new worker starts an interrupted calculation from the beginning. Here the calculation is pure and repeatable. Protect any external effect, such as sending an email or charging a card, against duplicate attempts.

## Pick the simplest option

- If the caller can wait, keep the calculation in the request.
- For a short task you can afford to lose, use a callback.
- For a repeatable calculation on one persistent disk, save the request first and arrange for a worker to pick it up. For a forecast, [start the worker before approval](../../python/first_worker/README.md#start-the-worker-before-approval). For invoices, [keep a worker waiting](#keep-a-worker-waiting-for-requests).
- On separate machines with a shared PostgreSQL primary, [try a new invoice report](../../python/postgres_reports/README.md#try-the-calculation-without-a-database) and [check worker shutdown offline](../../python/postgres_reports/SERVICE.md#check-shutdown-offline). The service keeps polling. The one-shot worker checks once. Both hold a row lock during the calculation, so keep it short.
- If you already have a queue that meets your retry needs, keep it.
- No queue or persistent disk yet? [Try a hosted export on Primitive](https://primitivesystems.dev/try) or [check it from Python](../../python/README.md#verify-a-free-hosted-export-from-python). The worker saves a CSV, crashes and retries. Check for one write and 200 synthetic rows. This is a separate sample. Your FastAPI app and invoice data stay local.

## Build the replay offline

The browser models three stop points, the two-owner invoice queue and a separate check for reusing an answer. It runs no Python and sends no requests. From the repository root with Node.js installed, check the replay against the expected `recover` fields, including owner 2’s unchanged state. The tests also show who finishes if the worker simply takes the next job.

```sh
node --test worker-pilot/fastapi/restart.test.mjs worker-pilot/fastapi/page.test.mjs
```

Build one file in a fresh directory and open the printed path.

```sh
out=$(mktemp -d) &&
node worker-pilot/fastapi/build.mjs > "$out/index.html" &&
printf '%s\n' "$out/index.html"
```
