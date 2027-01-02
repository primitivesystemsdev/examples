# Reopen a Panel dashboard after the server stops

Did a new renderer save time across 24 paired traces? Save the measurements
in Panel, stop the server, then let a separate Python process check all
16,777,216 ways of swapping the old and new labels. Reopen the dashboard
to see the result without starting another calculation.

For I/O that can stop with the server, try a [Panel async callback](https://panel.holoviz.org/how_to/callbacks/async.html).
For work that has to outlive it, use your existing queue if you have one.
This example uses [Primitive's local First Worker](../../python/first_worker/app_jobs/jobs.py)
on one machine with persistent SQLite storage. It runs a small synthetic
benchmark to make the restart easy to check. No account or queue service is needed.

## Check the handoff without installing Panel

From this checkout's root, use Python 3.11+ with SQLite.

```sh
python3 -EBS examples/dashboard-reopen/trial.py --check
```

A process saves the input and exits without printing a receipt. Another
reads the pending job. A worker finishes it, a fresh reader checks the
answer and the temporary directory is removed.

```text
Saved 560 ms across 24 traces. 28 of 16,777,216 assignments matched or beat that saving.
```

## Stop Panel before starting the worker

Use a private development machine with Python 3.12+ and an isolated
environment containing `panel==1.12.0`. The dashboard serves one synthetic
owner on loopback. Anyone with local access can act as that owner.
Use Bash or Zsh and stop if a command fails.

Already clicked **Save benchmark**, or unsure? Skip setup. Go directly to
[the original folder](#check-the-original-folder).

For a new trial only, run these commands from the checkout root. The first
checks real Panel widgets in separate processes without opening a port.
The second creates a new private folder, copies the worker and calculation
there and initializes the database once. It refuses an existing path.

```sh
python3 -EB examples/dashboard-reopen/trial.py --check-panel
python3 -EBS examples/dashboard-reopen/trial.py "$HOME/renderer-trial"
cd "$HOME/renderer-trial"
python3 -EB dashboard.py
```

1. Open [the dashboard](http://127.0.0.1:5006/) and click **Save benchmark**
   once for `renderer-24`. Wait for **Pending**.
2. Close the tab and press Ctrl+C in the terminal to stop Panel.
3. Follow the steps below in that same terminal.

## Check the original folder

Keep the same folder, disk, files and Python environment. If a reply was
lost, check the receipt first. Reading it never submits a job.

```sh
cd "$HOME/renderer-trial"
python3 -EBS benchmark.py status
```

If the answer is saved, skip the worker. If a request you expected is
missing, the database changed or a command failed, stop and check the
original folder. Don't initialize a new queue or click Save again.

Only for **Pending** with no worker running, run this once.

```sh
python3 -EBS benchmark.py work
```

Restart Panel and reopen the same URL.

```sh
python3 -EB dashboard.py
```

The saved answer should appear
with **Save benchmark** disabled. **Check result** reads the receipt if
the page stayed open. The worker checks the owner, ID, calculation revision
and inputs before running. Interrupted work can repeat from the beginning,
so keep the calculation free of side effects.

## Why 28?

The [paired differences](benchmark.py) sum to 560 ms. Under the assumption
that the two labels are independently exchangeable within each pair, each
assignment is equally likely. The [one-sided test](calculation.py) counts
ties. Making every difference positive gives 600 ms. Negating a 10 ms
difference loses 20 ms, so at most 40 ms can be lost.

There are six 10 ms pairs and six 20 ms pairs. Count the all-positive
case, any one or two 10 ms pairs, or one 20 ms pair. That gives
**1 + 6 + 15 + 6 = 28**. Even with matching values, the 24 traces are
distinct. The worker enumerates the assignments so you can check its
answer against this short count.
