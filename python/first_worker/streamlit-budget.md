# Run a Streamlit report after the app stops

Which budget is less sensitive to a drop in ad revenue? Save two
plans in Streamlit. Close the app, let a Python worker check 1,771,561
combinations for each plan, then reopen the app to download each CSV.

This exercise extends Streamlit’s [slow calculations tutorial](https://docs.streamlit.io/develop/tutorials/execution-flow/slow-calculations-and-buffered-inputs).
A fragment can keep the page responsive while the app is open. Here the
calculation needs to finish even if the app exits. The button saves a
snapshot in SQLite. Only the worker computes the report.

**Already queued a report?** Keep your original folder and database.
[Check the original name](#find-a-saved-report) before doing anything else.

## Start with a local copy

Use a private development folder on one Mac or Linux machine with
persistent storage, Python 3.11 or later, Bash or Zsh and [uv](https://docs.astral.sh/uv/).
Use only synthetic data. Anyone with access to this demo sees the same reports.
A shared app needs authentication and an owner check on every read and write.

Start with the full `app.py` in the [tutorial summary at the tested revision](https://github.com/streamlit/docs/blob/d0d6339270678138a3c8cf3e854b64d45b396696/content/develop/tutorials/execution-flow/slow-calculations-and-buffered-inputs.md#summary).
Check that it defines `optimize_budget`, stores `committed_A` and
`committed_B` and runs locally. This example used Streamlit 1.69.0,
pandas 3.1.2 and Python 3.14.5.

Stop Streamlit. From the folder containing `app.py`, check you have no
`report_jobs/` or `~/.budget-reports/` yet. Review the [generator and worker](https://github.com/primitivesystemsdev/examples/tree/2e3e4c09c2f1ddcb82bc335e30d9d1f4d9dda5b2/python/first_worker/app_jobs)
and approve the download before running it. Stop if any step fails.
The generator runs in an isolated environment. The generated worker uses
the standard library.

```bash
wheel="https://github.com/primitivesystemsdev/examples/releases/download/python-worker-2e3e4c09/primitive_fastapi_forecast_demo-0.0.16-py3-none-any.whl"
uvx --isolated --from "$wheel#sha256=c02e301f318820bef9e0cbbb15515dc0b2dd9b968dc98a6ba8503e3ad09492dc" primitive-forecast-init report_jobs --app-jobs
```

In the **new** `report_jobs/calculation.py`, replace the sample calculation
with this code. For each of six channels it tries 11 revenue levels
between 75% and 125% of the estimate. A case passes the 3.0 target if total
revenue reaches at least $3 for every dollar spent. Each combination counts
once. Treat the counts as a sensitivity check. They don’t estimate probabilities.

```python
import csv
from io import StringIO
from itertools import product


def calculate(batch):
    # Scale both sides by 100 to compare integer cents at each percentage.
    factors = range(75, 126, 5)
    levels = [[value * p for p in factors] for value in batch["revenue_cents"]]
    spend_cents = 100 * batch["spend_usd"]
    hits = {200: 0, 250: 0, 300: 0}
    for case in product(*levels):
        revenue = sum(case)
        for target in hits:
            if revenue >= spend_cents * target:
                hits[target] += 1

    output = StringIO()
    writer = csv.writer(output)
    writer.writerow(
        ["scenario", "spend_usd", "target_roas", "cases_meeting_target", "total_cases"]
    )
    total = len(factors) ** len(levels)
    for target, count in hits.items():
        writer.writerow([batch["scenario"], batch["spend_usd"], target / 100, count, total])
    return {"csv": output.getvalue()}
```

Create the private database once.

```bash
mkdir -m 700 "$HOME/.budget-reports" &&
  python -m report_jobs init "$HOME/.budget-reports/jobs.sqlite"
```

## Queue a snapshot

Append this to `app.py` at the end, outside the existing fragments.
**Queue report** records the last committed plan. Moving a slider alone
doesn’t change it. While a report is pending, a [fragment](https://docs.streamlit.io/develop/concepts/architecture/fragments)
checks its status every two seconds. When the worker finishes, the app
reruns to replace the status with a [download button](https://docs.streamlit.io/develop/api-reference/widgets/st.download_button).

```python
from io import StringIO
from pathlib import Path

from report_jobs.jobs import Conflict, Jobs

st.header("Scenario reports")
jobs = Jobs(Path.home() / ".budget-reports" / "jobs.sqlite")
owner = 1  # One local demo user.
name = st.text_input("Report name", value="baseline", max_chars=48).strip()
if not name:
    st.info("Enter a name to create or reopen a report.")
    st.stop()

receipt = jobs.read(owner, name)
if receipt is None:
    scenario = st.radio("Use the optimized plan from scenario", ["A", "B"], horizontal=True)
    if st.button("Queue report"):
        saved = st.session_state[f"committed_{scenario}"]
        plan = optimize_budget(saved["budget"], saved["caps"])
        spend = int(plan["spend"].sum())
        if spend == 0:
            st.warning("Allocate some spend before calculating ROAS.")
            st.stop()
        batch = {
            "scenario": scenario,
            "spend_usd": spend,
            "revenue_cents": [round(100 * float(v)) for v in plan["expected_revenue"]],
        }
        try:
            jobs.submit(owner, name, batch)
        except Conflict:
            st.error("Another tab saved a different plan. Reopen the report by name.")
        else:
            st.rerun()
elif receipt["revision"] != jobs.revision:
    st.error("Reopen this report with its original calculation.")
elif receipt["state"] == "pending":

    @st.fragment(run_every=2)
    def wait_for_report():
        current = jobs.read(owner, name)
        if current is None:
            st.error("Check the original database before continuing.")
        elif current["state"] == "succeeded":
            st.rerun()
        else:
            st.info("Waiting for the worker to save the report.")

    wait_for_report()
else:
    report = receipt["result"]["csv"]
    st.dataframe(pd.read_csv(StringIO(report)), hide_index=True)
    st.download_button(
        "Download report",
        report,
        file_name="scenario.csv",
        mime="text/csv",
        on_click="ignore",
    )
```

## Close the app before running the worker

1. Start Streamlit in the environment you used for the tutorial.

   ```bash
   python -m streamlit run app.py --server.address 127.0.0.1
   ```

2. Keep the defaults, click **Optimize Scenario A**, leave the report name
   as `baseline` and click **Queue report** with **A** selected.
3. Once the app says it’s waiting, stop Streamlit with Ctrl+C. From the
   same folder, run one worker.

   ```bash
   python -m report_jobs work "$HOME/.budget-reports/jobs.sqlite"
   ```

4. Expect `Saved a result.` Start Streamlit again and choose **Download report**.
   Change a cap and optimize again. The `baseline` report stays the same.
5. To compare, enter `second`, select **B** with its default plan and
   click **Queue report**. Repeat steps 3 and 4. Enter `second` to reopen B.

| Report | Spend | Combinations reaching 3.0 | Total |
| --- | ---: | ---: | ---: |
| `baseline` | $150,000 | 755,161 | 1,771,561 |
| `second` | $200,000 | 248,171 | 1,771,561 |

Scenario A reaches the target in more of the tested cases. Enter either
name to switch back. A blank name hides the previous download.

## Find a saved report

Start the original app and enter the same name. Leave **Queue report**
alone. A download means the result was saved. If you see the queue button
instead, check the database, user account and exact name before continuing.
If it’s still waiting, check the worker output and count pending jobs.

```bash
python -m report_jobs pending "$HOME/.budget-reports/jobs.sqlite"
```

The counts cover the whole database. Use the original calculation and
only one worker at a time. Each `work` picks up the oldest pending request
for its revision. If a worker stopped midway, the same calculation may run
again. Keep it free of side effects such as sending emails.
