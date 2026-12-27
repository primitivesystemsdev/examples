# Recover two invoices after node-cron loses the replies

Both `execute()` calls rejected. Is it safe to send the invoices again?
Check each ID with the original input first. The scheduler can die after
SQLite has already saved both requests.

## Run the check

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. From
`examples/invoice-node-cron/`, install node-cron 4.6.2 and first-worker
0.36.0, then run the local test with synthetic amounts. No account,
server or credentials required.

```sh
npm ci --ignore-scripts --no-audit --no-fund &&
npm test
```

Expect both calls to reject on daemon exit 42. The test confirms each
request, finishes both jobs and checks for two totals of 250. It removes
its temporary directory.

## Recover the two invoices yourself

Use a fresh demo for these commands. If your original handoff printed
`confirm october < sample.json`, keep that worker and follow the steps for
[0.36.0](https://github.com/primitivesystemsdev/examples/blob/fe91b056adfc8f9671bb5a97c66f366ca162f89f/examples/invoice-node-cron/README.md#recover-the-two-invoices-yourself)
or [0.19.2](https://github.com/primitivesystemsdev/examples/blob/26e55150799d4cc28ff22d24e3ad23490a224fd5/examples/invoice-node-cron/README.md#recover-the-two-invoices-yourself).

In terminal 1, run the same [handoff](./handoff.mjs) and stop before
either calculation runs. The [demo task](./submit.mjs.fixture) deliberately
exits after saving October and November. Only the two manual calls submit
work. Keep the forced exit out of your real task.

```sh
npm run handoff &&
cd billing-demo/invoice-worker && pwd -P
```

Copy the printed path and close terminal 1. The demo refuses to reuse
an existing `billing-demo` folder. To resume, return to your original
worker instead of submitting again.

In terminal 2, substitute that path. Before each request the task saves
a private copy of that invoice's input. Even if `sample.json` changes,
you can check the original bytes. A copy alone doesn't prove the request
reached the queue. Run `confirm` for each ID without submitting it again.

```sh
cd '/PASTE/THE/PRINTED/PATH' &&
node first-job/worker.mjs confirm october < october.input.json &&
node first-job/worker.mjs confirm november < november.input.json
```

**Read each status before continuing.**

- `pending` means this exact input is saved. Continue for this ID.
- `succeeded` means the job already finished. Skip to `result-checked`.
- `conflict` means the saved input or job definition differs. Stop here,
  even though the command exits with code 0. Check the original request
  before choosing a new ID for a separate job.
- If the command fails, the save is still unknown. Leave `request` and
  `work-checked` alone for that ID. Restore any missing original input or
  queue, then confirm again. Never recreate the copy from a changed source.

After `pending` for October, finish just that invoice. Both commands
check the original bytes and job definition again. If someone edited
`october.input.json` after you checked, the worker will refuse to run
the job or print the total. Stop on any error and find the original file.

```sh
node first-job/worker.mjs work-checked october < october.input.json &&
node first-job/worker.mjs result-checked october < october.input.json &&
node first-job/worker.mjs summary
```

Expect `{"count":3,"total":250}`. November is still pending. If its
input also matched, finish it separately.

```sh
node first-job/worker.mjs work-checked november < november.input.json &&
node first-job/worker.mjs result-checked november < november.input.json &&
node first-job/worker.mjs summary
```

The summary now shows two completed jobs and none pending. You can
reopen either result after closing the terminal. The local demo keeps
the queue under `billing-demo` until you remove that folder.

## What changed in node-cron

[node-cron 4.6.2](https://github.com/node-cron/node-cron/releases/tag/v4.6.2)
includes [the fix for outstanding calls](https://github.com/node-cron/node-cron/pull/654).
Both callers now get the daemon error. The five-second `executeTimeout`
remains a fallback. The [test](./recover.test.mjs) fails if either call
hits that timeout. It changes one amount by a cent and checks that
October stays pending. After the original request finishes, the changed
input still can't retrieve the total.

The [original reproduction in #654](https://github.com/primitivesystemsdev/examples/tree/4f9d846e4912e445488f8c42814065349f2a14f5/examples/invoice-node-cron)
uses node-cron 4.6.0 and first-worker 0.8.1. To see the same issue on
4.6.1, run the install and test in the
[4.6.1 example pinned before the fix shipped](https://github.com/primitivesystemsdev/examples/tree/8a39bad837d649c8550605461152f8693b97733f/examples/invoice-node-cron).
One call can wait until the timeout. Neither rejection nor timeout
cancels an invoice already on disk.

## Use it with your node-cron task

Before calling `request`, save the job ID and exact input bytes privately. Scope
each ID to an account, year and month, such as `acct42-2026-10`. If a call
rejects or times out, pass those stored bytes to `confirm`. Rebuilding the
JSON can change its whitespace and cause a conflict.

Use one host with persistent private storage shared by the scheduler and
worker. Workers generated before 0.11.0 lack `confirm`. The checked
work and result commands need a worker generated by 0.20.0 or later.
Keep the original worker and instructions for existing queues.

Keep external side effects out of the calculation because a worker can
repeat it after an interruption. This checks manual calls only. Handle
real scheduling and payment recovery separately.

For a quick sum, call the function directly. Use this handoff when the
caller needs to leave and another process will finish the work.
[Adapt the worker to your own function](../first-worker-package/README.md#run-a-function-from-your-app).
