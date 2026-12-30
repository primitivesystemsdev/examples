# Check the exact forecast saved by Streamlit against one hosted run

A one-unit error disappears when the app rounds the average shortfall.
Both 1,319,085 and 1,319,086 units over 100,000 trials display as **13.19**.
Compare all three integer totals before relying on the hosted answer.

Use this optional operator check for the [300-unit Streamlit demo](README.md#can-a-streamlit-forecast-finish-after-the-tab-closes)
on one Mac or Linux host. The demo uses synthetic stock. Keep the shop
and the comparison file on a private persistent disk. Leave the calculation
local if it already meets your needs.

## Read the original result offline

Wait for **49.415%** and **13.19** in a reopened tab, then stop Streamlit.
The worker can finish before the app has saved its answer. From the original
`python/` folder keep the exact revision printed by `prepare` and run

```sh
shop="$(pwd -P)/first-worker.sqlite"
```

If you lost `$revision`, [check the saved receipt](README.md#what-if-the-approval-reply-never-arrives)
before continuing. From the root of a current [examples checkout](https://github.com/primitivesystemsdev/examples),
in that same shell with Python 3.11+ and SQLite, run

```sh
python3 -ESB python/compare_streamlit.py show "$shop" "$revision"
```

`show` reads the original file without changing it. This also works when
you made the shop with the 0.0.5 wheel. Expect 300 units, 100,000 trials,
49,415 stockouts and 1,319,085 units of total shortfall. A pending answer,
a changed calculation or disagreement between the worker’s copy and the
app’s copy stops the check.

[Run the local TypeScript comparison](README.md#compare-the-forecast-before-uploading-anything).
Check all three integers against `show` before uploading any code.
The signed tools and the TypeScript dependencies are only needed for
local job verification and deployment. To rehearse the handoff, including
a lost reply, with a fake service and no credentials, run

```sh
python3 -ESB python/test_compare_streamlit.py
```

## Review one development run

A local approval covers only the local calculation. With separate permission
to deploy, [upload the reviewed inventory job](README.md#deploy-the-reviewed-job-in-development).
Stop when the active version is verified. Use a private operator shell
with `INVENTORY_WORKSPACE`, `INVENTORY_PROJECT`, `INVENTORY_VERSION` and
a separate development **Read and run** key injected as `JOBS_API_KEY`.
Keep that key out of Streamlit, commands and project files.

If you already tried to submit, skip to [read the original run](#read-the-original-run).
From the checkout root with the same `$shop` and `$revision`, run

```sh
python3 -ESB python/compare_streamlit.py quote "$shop" "$revision"
```

This creates a separate `first-worker.sqlite.primitive.sqlite` beside the
shop and asks for an estimate. It sends no forecast. Review the workspace,
project, version, saved answer, 360 reserved seconds and maximum credit in
micro-US dollars. At 100 micro-US dollars per second the maximum is 36,000
micro-US dollars ($0.036). Use the actual quote.

Only with approval for that exact run and amount, replace `APPROVAL` with
the returned approval string. Run this once.

```sh
python3 -ESB python/compare_streamlit.py submit "$shop" "$revision" --approve APPROVAL
```

This checks the estimate again, records intent and submits the fixed
`inventory` input (300 units, seed 41, 100,000 trials). The shop database
and the original answer stay on your machine.

## Read the original run

After submission, even if you lost the response, keep **both** files in
place and run only

```sh
python3 -ESB python/compare_streamlit.py read "$shop" "$revision"
```

- `pending` means a run ID was recorded. Repeat the read later.
- `unconfirmed` means the request may already have been accepted. Check
  [Runs](https://primitivesystems.dev/console/runs) in the same project.
  The same advice applies if either file is missing or the target changed.
  Don’t start over or copy the shop to a different folder.
- `succeeded` includes both sets of totals. Look for `"matched": true`.
  A mismatch, failed run or uncertain receipt exits with an error. Investigate
  the deployed version and the original receipt before authorizing more work.

`read` never submits a job. It saves a terminal answer in the comparison
file so later reads can use it. A missing match is never an instruction
to rerun a job.
