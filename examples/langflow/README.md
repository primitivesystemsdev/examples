# Check a saved job from a later Langflow conversation

An operator approves an inventory forecast once. A second flow lets an agent
check that run without permission to start another one.

## Try it offline

Use a self-hosted Langflow environment with the [LFX seed directory loader](https://github.com/langflow-ai/langflow/blob/badde20ae2e47fcd2ad691f10e6ac1fd1fd652a4/src/lfx/src/lfx/extension/loader/_startup.py#L114).
Tested with that LFX 1.15.0 source revision, Python 3.12 and HTTPX 0.28.1.
Review this directory first. Langflow imports Python code from its seed directories.

Run this from the examples repository root in a fresh shell with that environment active.

```sh
cd examples/langflow
export LANGFLOW_SEED_DIR="$PWD"
export PYTHONPATH="$PWD/primitive-jobs${PYTHONPATH:+:$PYTHONPATH}"
python -m lfx extension validate ./primitive-jobs
python check.py
```

Expect 2 loaded components and 11 simulated requests.

| Step | GET | POST |
| --- | ---: | ---: |
| Approved submission | 2 | 1 |
| Status tool, `running` then `succeeded` | 4 | 0 |
| Status from a reloaded JSON receipt | 2 | 0 |
| Receipt from the wrong project | 0 | 0 |
| Active version changed | 2 | 0 |

The simulated result contains 49,415 stockouts in 100,000 trials. The tool
asks for output without operator permission. The reloaded flow has permission
but asks for status alone. Both withhold the count. The check uses in-memory HTTP and
needs no server, model, Primitive account or key.

## Mount it on a self-hosted instance

Mount this directory read-only, for example at `/opt/primitive-langflow`.
Set `LANGFLOW_SEED_DIR=/opt/primitive-langflow` and add
`/opt/primitive-langflow/primitive-jobs` to `PYTHONPATH` in the Langflow
process. The first path contains the extension. The second lets Python import
its shared HTTP helper. Preserve any existing paths (colon-separated on Linux),
including `/opt/langflow/bundles` if you use the default seed directory.
Restart the instance and look for **Primitive Submit Job** and **Primitive Run
Status**. To remove them, restore the previous paths and restart.

## Optional development run

Use an [existing development job](../../python/README.md#connect-a-development-project).
Store separate server keys as Langflow secret variables.

The operator chooses the project, holds the keys and approves each submission.
Your app decides which callers may load a receipt. The status component checks
that the receipt matches its project. It does not identify the caller.

1. Keep **Primitive Submit Job** outside the agent flow. Provide a read-and-run
   key, project ID, job name, reviewed active version ID and non-sensitive
   JSON input. For `inventory`, try `{"seed":41,"stock":300,"trials":100000}`.
   Save a unique request key with the approved input revision in your app.
2. Submission can spend credits. Check the budget, enable **Allow Submission**
   for one execution and turn it off again. Every execution with it enabled
   can submit. A deployment can still race the active version check.
3. Save the **Receipt** JSON alongside the owner and revision. In a separate
   flow, check the caller's access before loading it into **Saved Receipt**.
   Give **Primitive Run Status** a read-only key and the same project ID.
   Connecting the submission flow directly could submit another run.
4. Enable Tool Mode on the status component. Each call checks the saved run
   once. If `pending` is true, check the same receipt later. The only tool
   argument is **Include Output**. A successful inline result also requires
   the operator to enable **Allow Inline Output**. Validate results in your app.

## Restart or recover

Never submit to check a run.

- **Flow restarted.** Load the saved receipt into the status flow. Plain JSON
  objects and Langflow `Data` both work. Do not assume a restart keeps or
  clears approval. Confirm **Allow Submission** is off before running the
  submission flow for any other reason.
- **Reply lost.** Open Runs in the original project. Use the app’s records to
  match the run to the owner and approved request. Other exports can share
  the same job and version. If you can confirm the exact run, save its IDs
  as shown below. If the match is uncertain, stop and reconcile it with the
  operator. A missing row alone does not justify another submission.
- **Active version changed.** Check for the earlier request before doing
  anything else. An existing receipt still identifies its original run.
  A new version needs a new review and fresh approval.

```json
{"project_id":"prj_...","job":"inventory","version_id":"ver_...","run_id":"run_..."}
```
