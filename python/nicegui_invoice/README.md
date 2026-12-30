# Reopen a NiceGUI job after the server stops

A customer wants to know how many invoices add up to $1.25. Save the request, close the app and run the calculation in a separate process. When the customer returns, the page reads the answer from SQLite.

This [NiceGUI](https://nicegui.io/) starter uses [Primitive’s Python worker](https://github.com/primitivesystemsdev/examples/tree/python-worker-94b13c8f/python/first_worker/app_jobs) on **one machine with a private, persistent disk**. The example is small so the arithmetic is easy to check. For work that can stop with the app, [NiceGUI’s built-in background tasks](https://nicegui.io/documentation/section_action_events) may be enough.

**Already saved a request or missed the reply?** Skip setup. Reopen the same account with the original queue and choose **Check again**. Opening the page never submits work.

## Save the match

Use macOS or Linux, Python 3.14 and [uv](https://docs.astral.sh/uv/). Start in this directory in a fresh, private copy. Review [the dependencies](pyproject.toml) and [lockfile](uv.lock) before installing. The worker wheel comes from [this release](https://github.com/primitivesystemsdev/examples/releases/tag/python-worker-94b13c8f). Use only the supplied synthetic data.

```sh
uv sync --locked --no-build --python 3.14
```

For a **new queue only**, run the following once. Stop if the file already exists.

```sh
.venv/bin/python invoice.py init matches.db
```

Open North’s page.

```sh
.venv/bin/python invoice.py serve matches.db north
```

Visit [127.0.0.1:8080](http://127.0.0.1:8080/). Choose **Save request** and wait for **Request saved**. Close the tab and stop the server with Ctrl+C. The app has saved the three invoice amounts and a request called `match-125`. The calculation is still pending.

## Run the worker with the app stopped

From the same directory, run

```sh
.venv/bin/python invoice.py work matches.db north
```

Expect `Saved the match.` Start the North page again using the same `serve` command. The minimum is **two invoices** because 50¢ and 75¢ match the payment. Choose **Download CSV**. The final line is

```csv
7,125,50 75 35,2
```

If the worker stopped before saving its answer, check the same request. For a pending match, stop the old worker before running the same `work` command again. If the answer is already there, it prints `Match already saved.` A calculation can run twice after an interruption. Keep it free of external writes.

## Try another account

Stop the server. Replace `north` with `south` in the `serve` command. Keep the same database. The first visit should show **No saved request**, even though both accounts use `match-125`.

Save South’s request. In another terminal in the same directory, run the worker with `south`. Choose **Check again**. This time 25¢, 40¢ and 60¢ are all needed. North’s saved answer stays at two.

## Adapt it to your app

- [The page](invoice.py) runs a local demo. Anyone who can reach that port acts as the selected account. Keep it on loopback. In an app, authenticate the session and check current access on every read, save and download. Derive the owner on the server.
- [The adapter](match.py) binds a request to its owner, approved input and calculation revision. Allocate a stable ID per approved request. A mismatch needs review. If a queue goes missing, restore the original database and its sidecar files together before checking again.
- Only the operator starts the worker. The page moves short SQLite calls off the UI event loop. It never schedules a calculation in a tab, timer or startup hook. If the app and worker run on different machines, use shared storage designed for that setup, such as [this PostgreSQL example](https://github.com/primitivesystemsdev/examples/tree/main/python/postgres_reports).

## Run the checks without a browser

```sh
uv run --locked --no-build --group test --python 3.14 python -m pytest -q
```

[NiceGUI’s test user](https://nicegui.io/documentation/user) opens the page, clicks the controls and checks the CSV bytes. Tests use temporary databases and leave `matches.db` alone.
