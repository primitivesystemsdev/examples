# Replay a Stockroom forecast in Python

How much stock covers 90% of the next four weeks’ simulated sales? The
[Stockroom demo](https://primitive-stockroom.vercel.app/) draws from 12
weeks of sample sales. The Python calculation uses the same draws. It
needs Python 3.11+ and the standard library. No Node install, account or
network connection is needed to run it.

To try this without cloning the repository, [download the worker ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/stockroom-weekly-v0.3.0)
and follow its [short guide](../stockroom-weekly.md). On macOS or Linux,
you can check the download from that folder with Python 3.11+.

```sh
python3 -I -c 'from pathlib import Path; import hashlib; print(hashlib.sha256(Path("stockroom-weekly.zip").read_bytes()).hexdigest())'
```

Compare the output with `646cdb317e86550ac6919cf38537be27c17ae74dffc9d6a542cf08903fcc0ba4`
before extracting it. Stop if they differ. The ZIP contains the Python
source, worker, sample, guide and license. Use the checkout for the notebooks
and the optional Streamlit app.

Have a CSV? [Try the weekly planner in your browser](https://primitive-stockroom.vercel.app/weekly/)
or [compare two delivery dates in Streamlit](#compare-an-on-time-delivery-with-a-delay-in-streamlit).
Both start with the same 12 weeks of sales.

Using Jupyter? [Check a saved batch](../PACKING.md#open-the-lesson) or [download the notebook and worker](https://github.com/primitivesystemsdev/examples/releases/tag/stockroom-packing-d3375a52) and
[check the ZIP](../PACKING.md#open-the-lesson). With a checkout you can
[compare four and ten weeks](../stockroom.ipynb) in a
local Python kernel. Change the available stock to see how each gap
changes. You can close Jupyter, run the optional batch in a terminal,
then use the last cell in a fresh kernel to convert the saved forecast
into whole cases. The synthetic ten-week sample needs 26 cases of 12
with 180 units available.

Tracking daily sales in Grist? [Check for missing days and save weekly
totals](grist/README.md) before running the forecast.

## Start with the sample

From the examples repository root in Bash or Zsh, run these commands.

```sh
cd python
python3 -EBS -m stockroom stockroom/weeks.csv
python3 -EBS -m stockroom stockroom/weeks.csv --horizon 10
```

Look for `p90` of **199 units** at four weeks and **484 units** at ten
weeks. These are the 90th percentiles of 5,000 simulated totals with
seed 7. Sampling weeks independently ignores seasonality and trends.

## Would the forecast have covered last week's sales?

For the week of February 9 the shop sold 55 units. The forecast from
the five earlier weeks put the 90th percentile at 51. Run a
[backtest](backtest.py) to see which weeks each forecast would have
covered and what four extra units would have changed.

Use `python/` in this checkout or `stockroom-weekly/` in the
[0.3.0 download](https://github.com/primitivesystemsdev/examples/releases/tag/stockroom-weekly-v0.3.0).
Older ZIPs can finish existing work. Keep those folders intact and
extract 0.3.0 separately for a new backtest. Use Python 3.11+ with
SQLite and a new private folder on local disk. The [worker](../first_worker/app_jobs/jobs.py)
and [model](model.py) run offline. Keep the generated folder private.
It holds the sales history, requests and results.

```sh
python3 -EBS -m stockroom.backtest stockroom/weeks.csv "$HOME/weekly-check" &&
  cd "$HOME/weekly-check" &&
  python3 -EBS -m backtest status
```

Expect eight unapproved weeks. Review `history.json` and the code in
`backtest/`. These commands approve all eight and finish the first two.

```sh
python3 -EBS -m backtest approve &&
  python3 -EBS -m backtest work --limit 2
```

Close the terminal. In a fresh one, check the two saved results.
Once the original worker has stopped, finish the six pending weeks.

```sh
cd "$HOME/weekly-check" &&
  python3 -EBS -m backtest status &&
  python3 -EBS -m backtest work &&
  python3 -EBS -m backtest status --interactive
```

Look for **7/8**. Type `4` and press Enter to see **8/8** without another
simulation. Enter alone refreshes the table. Type `q` to exit. For a
single comparison, run `python3 -EBS -m backtest status --reserve 4`.

After a lost reply, run `status` in the original folder. If approval
stopped partway, review the unchanged inputs before using `approve`
to queue only missing periods. Use one worker at a time. Restarting
`work` can repeat an unfinished calculation. It skips saved periods.
If the folder changed, restore the original files and database.

For your [own weekly CSV](#use-your-weekly-totals), end with a complete
week and choose a new folder. Add `--horizon 2` to the first command
for two-week periods. Use 1–12 weeks per period and at least four earlier weeks.
The test works back from the final week to pick complete, non-overlapping
periods. Each forecast draws 5,000 totals with seed 7 using only earlier
weeks. The table compares the simulated 90th percentile plus your reserve
with recorded sales. A handful of weeks can't establish future coverage.
Sales can also understate demand when stock runs out.

### Compare a four-week delivery

What would the shop have expected on March 2, before seeing March sales?
In a fresh terminal, return to `python/` or `stockroom-weekly/`. Use the
same sample with a four-week lead time and a fresh folder.

```sh
python3 -EBS -m stockroom.backtest stockroom/weeks.csv "$HOME/four-week-check" --horizon 4 &&
  cd "$HOME/four-week-check" &&
  python3 -EBS -m backtest status
```

Expect two unapproved periods. Review the weekly sales and horizon
in `history.json` and the code in `backtest/`. If you accept both
forecasts, run the worker in this folder.

```sh
python3 -EBS -m backtest approve &&
  python3 -EBS -m backtest work &&
  python3 -EBS -m backtest status
```

| Four weeks starting | Earlier weeks used | Simulated P90 | Recorded sales |
| --- | ---: | ---: | ---: |
| February 2 | 4 | 191 | 188 |
| March 2 | 8 | 197 | 190 |

The March forecast uses only January and February. The **199** in
[the original sample](#start-with-the-sample) uses all 12 weeks to
forecast a later period.

## Check a browser download

In Stockroom, choose the forecast period, run the simulation and select
**Download replay**. From the same `python/` directory, run this command
with your saved file.

```sh
python3 -EBS -m stockroom "$HOME/Downloads/forecast-replay.json"
```

The [download](https://github.com/primitivesystemsdev/nextjs-web-worker/blob/d20eaa2fff662dc99d7b9a5b12764626544741b4/lib/replay.ts)
contains the SDK revision, 12 synthetic counts, horizon, seed, trial count
and six expected fields. Python checks all six against a fresh calculation.
Compare with the **90th percentile** under **Run a forecast**. The chart
uses the exact distribution and can give a different answer. The stock
slider doesn't affect the download.

Keep the replay unchanged. To try another horizon, run the sample again
in the browser and save the new download. The [original Python inventory
example](../README.md) simulates daily demand over 100,000 months. Its
stockout count answers a different question.

## How many weeks can you wait for a delivery?

[Try the marimo notebook](https://molab.marimo.io/github/primitivesystemsdev/examples/blob/main/python/stockroom/lead_time.py/wasm)
or [read the source](lead_time.py). The browser loads the notebook and
runtime. The sliders use 12 precomputed sample forecasts.

With 180 units available, the shop can cover three weeks at the 90th
percentile. Change stock to 199 to cover four weeks or 484 to cover ten.
Choose **Download replay** to take the selected forecast into Python.
Use the browser download command above to recalculate it, or [save a
request for a separate worker](#finish-in-another-python-process).
Only the lead time changes the download.

## Use your weekly totals

Keep a private `.csv` outside the checkout. Follow [weeks.csv](weeks.csv)
with the exact header `week,units`, then 4–520 consecutive Mondays in
`YYYY-MM-DD` order, oldest first. Use whole counts from 0 to 1,000,000
without spaces, leading zeros, quotes or blank rows. Record a zero only
for a known zero. Include only completed weeks. Both file types need UTF-8
and a regular file of at most 16,384 bytes.

The [SDK converter](https://github.com/primitivesystemsdev/typescript-sdk/blob/eb05ca440bdd3fa66c356e2449219ffe247e791e/examples/forecast/weekly-counts.mts)
uses the same settings for CSV files. Use `--horizon` from 1 to 104, `--trials`
from 100 to 20,000 and `--seed` from 0 to 4294967295. Nothing is uploaded.

## Hand a weekly forecast to FastAPI

From `python/` in this checkout or `stockroom-weekly/` in the new ZIP,
create a private project with one command. Staging uses the standard
library. It copies the validated counts
and settings, without starting a server, approving work or opening a queue.

```sh
python3 -EBS -m stockroom stockroom/weeks.csv --horizon 10 --fastapi "$HOME/weekly-api"
```

Replace `stockroom/weeks.csv` with the path to [your CSV](#use-your-weekly-totals),
such as `"$HOME/private/weeks.csv"`. For a browser replay, use the JSON path
and omit `--horizon 10`. Use a new folder for each new request.

Open `$HOME/weekly-api/README.md` for the [approval and restart steps](FASTAPI.md).
Only the server needs FastAPI and Uvicorn. If you have the original v0.1.0
ZIP, use [`--batch`](#finish-in-another-python-process). For a new FastAPI
project, use a 0.2.0 or newer ZIP or this checkout.
Each folder has its own queue. Resume approved work in the original folder.

## Reopen a finished forecast in Streamlit

After the API and worker have stopped, you can still display the result.
Check that `python3 -EBS -m first_worker receipt` in the original project
shows `succeeded` and the revision you approved. Stop if either differs.

From `python/` in this checkout, replace `SAVED_REVISION` with that original
revision. The project can come from the ZIP. For a [CLI batch](#finish-in-another-python-process),
substitute its folder for `$HOME/weekly-api`.

```sh
python3 -EBS -m stockroom.result "$HOME/weekly-api" SAVED_REVISION "$HOME/weekly-view"
```

The [exporter](result.py) checks the receipt in read-only mode and writes
just six numbers to `result.json` in a new private folder. Save the reviewed
[Streamlit viewer as `main.py`](https://github.com/primitivesystemsdev/pythonguis-examples/blob/fbf05f698140394955043e863c3c79556e487f44/streamlit/demos/background-result/main.py)
beside that file. Keep the database, model and CSV in their original
locations. Using the Streamlit 1.69.0 environment [below](#compare-an-on-time-delivery-with-a-delay-in-streamlit), run

```sh
cd "$HOME/weekly-view" &&
python3 -m streamlit run main.py --server.address 127.0.0.1 \
  --browser.gatherUsageStats false --server.enableAgentApi false --server.headless true
```

Open the local URL. The ten-week sample shows `p90` 484 and
`meanHundredths` 46294, a mean of 462.94 units. Anyone who reaches the
page sees this snapshot. Keep it local. A new forecast needs a new export.

## Compare an on-time delivery with a delay in Streamlit

[The planner](planner.py) runs on a Streamlit server. Use your own machine
for both the server and browser. Widget values go to that server and
anyone who can reach it can see results from the same file. Keep the port
private. Avoid shared machines, tunnels and hosted deployments.

From `python/` with Python 3.11+ in a virtual environment, start with the
synthetic sample. The command binds to loopback and disables usage
reporting and the agent API.

```sh
python3 -m pip install streamlit==1.69.0 &&
python3 -m streamlit run stockroom/planner.py --server.address 127.0.0.1 \
  --browser.gatherUsageStats false --server.enableAgentApi false --server.headless true
```

Open the printed local URL. With 180 available, pushing delivery from four
to ten weeks changes the shortfall from 19 to 304 units. Set availability
to 200 and compare again. The shortfalls become 0 and 284. Check incoming
orders before using the estimate.

To use [your weekly totals](#use-your-weekly-totals), stop Streamlit with
Ctrl+C. Choose an absolute path on local disk outside the checkout. The
server reads it on each rerun. There is no upload widget.

```sh
weekly_csv="$HOME/private/weeks.csv"
python3 -m streamlit run stockroom/planner.py --server.address 127.0.0.1 \
  --browser.gatherUsageStats false --server.enableAgentApi false --server.headless true \
  -- --csv "$weekly_csv"
```

For your CSV, enter available stock after commitments. Enter `0` if none
is available. Changing the delivery times keeps your entry. Changing the
file path or contents clears it on the next rerun.

To save the later forecast, copy the displayed command and stop Streamlit.
Run it once in the same terminal with the file and `weekly_csv` unchanged.
If that folder already exists, choose a fresh destination.
The [CLI](__main__.py) reads the file again and writes a private copy of
the counts and settings. In that new folder review `first_worker/model.py`,
then continue at `prepare` [below](#finish-in-another-python-process).
Skip the sample staging command. Nothing runs automatically.

Run the [app tests](test_planner.py) with
`python3 -m unittest stockroom.test_planner` from `python/`.

## Finish in another Python process

For a saved request, use one private folder per input on a machine with
persistent local disk and Python's SQLite support. Start in `python/`.
This command creates a new folder without approving work.

```sh
python3 -EBS -m stockroom stockroom/weeks.csv --horizon 10 --batch "$HOME/stockroom-ten" &&
  cd "$HOME/stockroom-ten"
```

To use a browser replay instead, replace `stockroom/weeks.csv --horizon 10`
with the path to your JSON download. The replay check runs before staging.
The folder contains the [existing batch worker](../first_worker/BATCH.md).
Only the counts and settings go into `first_worker/model.py`. Keep it
private. Review that file, then prepare once.

```sh
revision=$(python3 -EBS run_batch.py prepare) &&
  echo "$revision" &&
  python3 -EBS run_batch.py status "$revision"
```

Save the revision and folder. Expect `ready`. Only if you approve this
exact calculation and input, run the following command once.

```sh
python3 -EBS run_batch.py approve "$revision"
```

Expect `pending`. You can close this terminal. In a fresh shell, return to
the same folder and set `revision=SAVED_REVISION` using your saved value.
Run one worker at a time.

```sh
python3 -EBS run_batch.py work "$revision" &&
  python3 -EBS run_batch.py status "$revision"
```

Expect `succeeded`. The worker stores whole numbers. The ten-week sample
returns `p90` of 484 and `meanHundredths` of 46294, a mean of 462.94.
If a reply disappears, run `python3 -EBS -m first_worker receipt` in the
same folder. Follow the recovery steps in `BATCH.md` before trying again.
