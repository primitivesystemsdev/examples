# Finish a forecast after closing marimo

Would 30 more units let a shop meet demand in 80% of months? What if you
need 85%? Compare stock counts over the same 100,000 simulated months.
The notebook saves each request in SQLite. A separate terminal command
does the calculation, even when the notebook server is stopped.

## Try it

Use [uv](https://docs.astral.sh/uv/), Git and Python 3.11+ with SQLite.
Save [`forecast.py`](forecast.py) in a new private folder outside your project.
It's the only file you need. On macOS or Linux you can fetch it with

```sh
mkdir -m 700 stock-notebook && cd stock-notebook &&
  curl -fsS https://raw.githubusercontent.com/primitivesystemsdev/examples/main/python/marimo_stock/forecast.py -o forecast.py
```

Stop if the download fails. Review the script and its dependency list.
The first launch downloads marimo and the
[pinned Python starter](https://github.com/primitivesystemsdev/examples/tree/708ae8403abca45acf64bc3fa5983c0482e46424/python).
The calculation uses synthetic data on your computer and needs no account.

1. Save the folder path from `pwd -P`. In that folder, run
   `uvx marimo==0.26.1 run --sandbox --host 127.0.0.1 --token forecast.py`.
2. Choose **Approve 300**. Wait for **pending**, then stop marimo with Ctrl+C.
3. From the same folder, run `uv run forecast.py --work 300`.
4. Run the command from step 1 again. The saved result shows **50.585%**
   of months without a stockout.
5. Choose **Approve 330**. In a second terminal in the same folder run
   `uv run forecast.py --work 330`, then choose **Refresh results**.
   At **82.244%**, 330 units meet the target. Move the target to 85%.
   Neither option qualifies. The saved results stay the same.

## Try your own stock count

Set **Compare with** to a whole count from 0 to 10,000. Only an approval
click saves a request. Try **335** and wait for the button to say
**Approve 335**. Click once. When the row says **pending**, you can stop
marimo. From the saved folder, run

```sh
uv run forecast.py --work 335
```

For a different count, use the command beside its row. Each command picks
up only that count, even with several forecasts pending. Reopen marimo
and move the target back to 85%. The saved 335 row remains even if the
input shows 330 again. The worker reports 14,135 stockouts and a total shortfall
of 246,766 units. That leaves **85.865%** of months without a stockout,
enough to meet the new target.

## If the terminal closed before you saw the answer

Return to the saved folder and check that `stock-notebook.sqlite` is there.
If the folder or count is wrong, stop and find the original files. Reopen
the notebook and choose **Refresh results**. This can save a finished
worker answer to the notebook's table. It never submits or runs a job.

- A percentage means the answer is saved. Repeating the worker command reads it.
- For **pending**, make sure the previous worker has stopped, then run the
  command beside that count and refresh again.
- For **unconfirmed**, the notebook has no run ID. If you approved this
  exact count within the past hour, selecting and approving it again reuses
  the same request key. After an hour, keep the original files and use a
  new folder only for a fresh comparison.

Use one local user and one worker at a time. Keep `stock-notebook.sqlite`
private. Anyone with access can see or change the requests.
