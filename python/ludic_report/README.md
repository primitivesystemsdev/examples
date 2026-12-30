# Keep a Ludic report after the server stops

[Ludic's progress bar](https://github.com/getludic/ludic/blob/974230f2b3e887dadbcbae621d0a1cbcd4b550d2/examples/progress_bar.py)
counts four sales batches in memory. At $10 per unit those batches give four
invoices of $80, $60, $40 and $80. How few could explain a $140 payment?

Here the start button saves one approved calculation to local SQLite. The
web process can exit before the worker starts. The page shows **Pending**
until the answer is saved. A small calculation like this can usually run
inline. Use the separate process when the request must survive a restart.

## Try the restart without a server

Use CPython 3.14 with SQLite, Git, Bash or Zsh and `shasum`. In a fresh
private folder, put [report.py](report.py), [check.py](check.py) and the
[0.0.5 worker wheel](https://github.com/primitivesystemsdev/examples/releases/download/python-worker-fbc17a67/primitive_fastapi_forecast_demo-0.0.5-py3-none-any.whl).
Review the [worker source](https://github.com/primitivesystemsdev/examples/tree/fbc17a674e4bcd4b91c9e3557eeb8e1e9454e32c/python/first_worker/app_jobs).
Run setup once. The dependency install uses the network. Stop on errors.

```sh
python3.14 -m venv .venv
. .venv/bin/activate
python -m pip install 'ludic[starlette] @ git+https://github.com/getludic/ludic.git@974230f2b3e887dadbcbae621d0a1cbcd4b550d2' \
  starlette==1.11.2 httpx==0.29.0 uvicorn==0.58.0

wheel=primitive_fastapi_forecast_demo-0.0.5-py3-none-any.whl
printf '%s  %s\n' 'b98ca667c48d3000dc0000b0ea98b3fd9a1c6f4d82e5fd43765f811a21327ea4' "$wheel" |
  shasum -a 256 -c - &&
  env -u PYTHONHOME PYTHONPATH="./$wheel" python -BPS -c 'from first_worker.scaffold import main; main()' report_jobs --app-jobs
```

```sh
python -EB check.py
```

Expect `Recovered after restart. Minimum invoices: 2`. The check discards
the POST reply and checks that an old tab cannot start work in a different
queue. It reopens the original queue, runs the worker and reads the answer.
It uses temporary files and in-process HTTP requests. No account, port,
FastAPI install or hosted run is needed.

## Try the page locally

One user, synthetic data only. Anyone with access to the page can start
and read this report. Use a new dedicated queue on one local disk. Keep
the same absolute path and run one worker at a time.

```sh
export REPORT_DB="$PWD/settlement.sqlite"
python -EBS -m report_jobs init "$REPORT_DB"
python -EB -m uvicorn report:app --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000/` and choose **Start report**. If the reply
is lost, reopen `/`. Both `GET /` and `GET /job` only check the receipt.
If it is pending, stop the server with Ctrl+C. In the same terminal run

```sh
python -EBS -m report_jobs work "$REPORT_DB"
python -EB -m uvicorn report:app --host 127.0.0.1 --port 8000
```

Keep the original `REPORT_DB` and skip `init` on restart. Reopen `/` to see
the result. Old forms, refresh links and automatic polls stop when the server
changes. If you see **Server changed**, check the original queue path before
reopening `/`. Repeated clicks during one server session use the same key.
A worker interruption can repeat this pure calculation.

The form works without JavaScript. For automatic updates, place a reviewed
local copy of htmx 2 at `htmx.min.js` beside `report.py` before starting
the app. Each pending response schedules one check two seconds later.
If the server stops, reopen `/` after restarting it. If you see **Receipt
uncertain**, verify that the original queue is available, then choose
**Check again** or reopen `/`. Do not run `init` again.

## Finish the second request first

[Ludic’s May restock example](https://github.com/getludic/ludic/blob/b73e3e8e16f3c04e6aa3b13f77e5a21ff4b3ff8f/examples/update_other_content.py)
uses one folder for one fixed report. Run `python -m examples.update_other_content`
from the same directory after requesting it, then check for **Order 14 units**.
That example works on its own.

The settlement page above also fixes one input. To try two batches with
the same payment, run this beside the generated `report_jobs/` folder.
It uses a temporary queue and leaves the page’s database alone.

```sh
python -EBS - <<'PY'
from pathlib import Path
from tempfile import TemporaryDirectory
from report_jobs.jobs import Jobs

with TemporaryDirectory() as folder:
    jobs = Jobs(Path(folder).resolve() / "demo.sqlite")
    jobs.init()
    jobs.submit(1, "a", {"payment": 125, "invoices": [50, 75]})
    jobs.submit(1, "b", {"payment": 125, "invoices": [50, 75, 125]})
    jobs.work_request(1, "b")
    print(jobs.read(1, "a")["state"], jobs.read(1, "b")["result"])
    jobs.work_request(1, "a")
    print(jobs.read(1, "a")["result"])
PY
```

Expect `pending {'minimumInvoices': 1}`, then `{'minimumInvoices': 2}`.
The terminal’s `work` command takes the oldest pending job for this
calculation. `work_request` selects one owner and ID. Keep both for recovery.
After a lost reply, call `read` on the original queue. Changing the batch
or calculation under the same owner and ID raises `Conflict` on submission.
