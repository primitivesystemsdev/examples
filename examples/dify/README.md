# How many workers does a batch of reports need?

Six reports arrive in ten seconds. Each is due 60 seconds after the request. With two workers, the last report takes 62 seconds including its wait. A third worker gets every report in on time. A fourth makes no difference to the slowest result.

Have a log with arrival, start and finish times? [Replay it locally with Python](CLI.md) and compare the observed wait with the estimate.

## Try it in Dify

1. Review [plan-workers.yml](workflows/plan-workers.yml) and [download the raw file](https://raw.githubusercontent.com/primitivesystemsdev/examples/f59b282d005b58afa67a73714960697d5b918018/examples/dify/workflows/plan-workers.yml). It contains the calculation. The three nodes take input, run Python and return the result. No plugin, model, API key or external request is needed for this workflow.
2. In your private Dify workspace, import the file as a workflow. Check that the graph has just those three nodes. Use the sample below for **Queue timings (JSON)** and run it.
3. Look for `decision` equal to `fits` and `minimum_workers` equal to `3`. Reduce `maxWorkers` to 2 and try again.

```json
{"source":"example","deadlineMs":60000,"maxWorkers":4}
```

| Deadline | Worker limit | Decision | Minimum workers | What to try |
| --- | --- | --- | --- | --- |
| 60,000 ms | 4 | `fits` | 3 | Test three workers under load. |
| 60,000 ms | 2 | `add_workers` | 0 | Raise the limit or spread out arrivals. |
| 44,000 ms | 4 | `shorten_job` | 0 | One report takes 45 seconds even with no wait. Shorten it first. |

Check the decision before using the number. Zero means no tested count met every deadline. For `invalid`, ignore the count and check the input. An empty or oversized input may stop at the form.

## Replay your own timings

Use synthetic timings first. Each job needs a relative arrival time from a common zero and a run time excluding queue wait. Leave out job IDs, timestamps, payloads and credentials. Dify may keep the input in its history.

```json
{"source":"timings","deadlineMs":5000,"maxWorkers":3,"jobs":[{"arrivalMs":0,"runMs":4000},{"arrivalMs":0,"runMs":4000},{"arrivalMs":1000,"runMs":2000},{"arrivalMs":9000,"runMs":1000}]}
```

Two workers take the first two jobs. The third waits 3 seconds, runs for 2 and finishes exactly on time. Change the deadline to 4,999 ms and the estimate rises to three workers.

Use whole milliseconds, 1 to 128 jobs in arrival order, and 1 to 64 workers. Arrival times can range from 0 to 86,400,000. Run times and the deadline range from 1 to 86,400,000. The input limit is 8,192 characters. Use just the fields shown.

The replay starts with an empty queue. Equally fast workers take one job at a time in arrival order, breaking ties in input order. A deadline includes both waiting and running. Include a full busy period and watch every job finish. Startup, interruptions, retries, shared CPU and database limits can change the answer. The workflow does not start workers.

[Walk through the six reports](../../docs/how-many-background-workers.md) or [try the calculation locally](../worker-planner/README.md). For repeated use in a Dify tool node, see [Worker Planner](worker_planner/README.md). To read an existing Primitive receipt, use the [separate status workflow](../../dify/workflows/README.md).

## What was checked

The Dify [1.21.1 workflow engine dependency](https://github.com/langgenius/dify/blob/08a0c35ed107b59bcab589e9bef4e2e77f081825/api/uv.lock) is Graphon 0.10.0. Its loader and engine ran 18 offline cases, including the examples, tied arrivals, 128 jobs and invalid inputs. The test ran the Code node’s Python locally in place of the Dify sandbox service. Import and execution in a live Dify workspace remain unverified.
