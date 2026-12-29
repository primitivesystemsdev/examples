# Resume an inventory report with Cloudflare Queues and D1

A store has 300 units on hand. How often does demand exceed stock across 100,000 simulated months? Each delivery computes at most 25,000 months. If the consumer saves the first chunk but fails to send the next message, the retry starts at month 25,001.

## Do you need a queue?

Try one stock count before provisioning anything. From the root of a [full checkout](../../) with Node 24.20+ on 24.x or Node 26, run

```sh
node examples/cloudflare-queues/compare.mjs 300
```

Expect **49,415 stockouts** and **1,319,085 units short** in both results. Try 353 and 354 units to see stockouts fall from 5,287 to 4,965 across the same 100,000 months.

[The comparison](compare.mjs) runs the producer and consumer with in-memory SQLite and four simulated deliveries. It reads the finished row and checks its JSON against [one local forecast](../bring-a-job/forecast.ts) with seed 41. A mismatch exits with status 1. This checks the numbers only. It needs no install, account or network. It makes no hosted request.

Measure one full calculation in your target runtime. If it fits the request budget and the caller can wait, keep it inline. If the caller needs a quick reply, try one delivery on an existing queue. [Save checkpoints](#choose-a-work-budget) when the full run exceeds the consumer budget or repeating it would cost too much.

Run `node --test examples/cloudflare-queues/compare.test.mjs` to check the comparison.

### What if the queue accepts a message but the reply is lost?

From a [full checkout](../../) with Node 24.20+ on 24.x or Node 26, try the same 300 units. No install is needed.

```sh
node examples/cloudflare-queues/compare.mjs 300 --lost-reply
```

The first delivery saves 25,000 months and sends the next message. The simulated queue accepts it, but the consumer sees an error and requests a retry. Here the retry arrives first. Check the saved count after each delivery.

```text
25000 -> 50000 -> 75000 -> 100000 -> 100000
```

The fifth delivery finds the report finished. The command checks that SQLite recorded one write of the final result and that the numbers still match the single forecast. This tests one delivery order locally. It doesn't predict how often retries happen.

**Could a Node worker do it in one pass?** On Node 24.24+ (24.x) or 26.15.1+ (26.x), review [the calculation](../bring-a-job/forecast.ts) before running it with your permissions. Try the same input in a temporary First Worker queue from Bash or Zsh.

```sh
printf '%s\n' '{"seed":41,"stock":300,"trials":100000}' |
  node examples/first-worker.mjs --try-function './examples/bring-a-job/forecast.ts#forecast' --run-trusted
```

Expect `succeeded`, `49415` stockouts and `1319085` units short. This trial discards its queue. A single worker can repeat the whole calculation after a crash. Keep checkpoints if that would cost too much.

## Did the first message arrive?

Try a lost send with Node 24.20+ on 24.x or Node 26. From the repository root, run

```sh
node --test examples/cloudflare-queues/producer.test.mjs
```

These seven checks use Node SQLite and a simulated queue. No install or Cloudflare account is needed. In the first case, the report saves but no message arrives. Looking up the report leaves it at zero trials. Only an explicit requeue starts delivery. Another case delivers the same message twice. Both finish with one result and **49,415 stockouts**.

## Try the Worker with local D1 and Queues

For the standalone Miniflare test, [download the ZIP and checksum](https://github.com/primitivesystemsdev/examples/releases/tag/cloudflare-queues-a1619713). Verify the ZIP, extract it into a fresh directory and follow `START.md` in the extracted folder.

Use Node 24.20+ on 24.x and npm 11. In a fresh checkout, run

```sh
cd examples/cloudflare-queues &&
npm ci --ignore-scripts --no-fund --no-audit &&
npm test
```

The install downloads Miniflare and its platform binary. Five tests run the [producer](producer.mjs) and [consumer](worker.mjs) in local workerd. All outbound requests use a test handler. No deployment, account or key is needed.

This time the send succeeds, but the caller gets HTTP 503. A GET checks the saved row without sending another message. The consumer saves 25,000 trials before its next send fails. The retry reads that checkpoint and continues. Even with a duplicate delivery the owner sees one finished report.

```json
{"stock":300,"trials":100000,"stockouts":49415,"totalShortfall":1319085}
```

## Choose a work budget

Cloudflare documents a [default 30 seconds of consumer CPU time and a 15-minute wall limit](https://developers.cloudflare.com/queues/platform/limits/). Measure a representative batch before splitting it. If it fits, one delivery saves extra queue operations and D1 writes. The sample uses a deliberate chunk size and a failed send to test recovery. It does not measure a CPU timeout.

With [at-least-once delivery](https://developers.cloudflare.com/queues/reference/delivery-guarantees/), two consumers can read the same checkpoint. The update compares the saved trial count and phase, so only one writer advances the random seed and totals. That writer awaits the continuation before acknowledging. If CPU runs out before the update, the retry repeats the same chunk. Reduce the chunk size if one chunk alone exceeds the budget.

## Connect your producer

In a Farm.js app, [use the approved revision ID as the job handle](farmjs/README.md).
The example covers both a lost reply and a message that never arrived.

Use [schema.sql](schema.sql) in a private D1 database bound as `DB`. Bind `REPORTS` to the queue this Worker consumes. Save the approved revision in your app before the first request. Give it a unique ID such as `crypto.randomUUID().replaceAll("-", "")`. Keep the ID, owner and stock together.

After authenticating the caller, load the revision they’re allowed to use. Take `owner` from the session. For a new report that runs entirely in the queue, use [saveAndSend](producer.mjs) once.

```js
import { saveAndSend } from "./producer.mjs";

const { id, stock } = revision;
const outcome = await saveAndSend(env, { id, owner, stock });
```

`sent` means the queue accepted the message. `exists` means the same local request was already saved. It says nothing about delivery. A throw can also follow a successful send.

### Check the original request

In a separate status handler, recheck access to the original revision. This lookup only takes the database.

```js
import { checkReport } from "./producer.mjs";
import { readReport } from "./worker.mjs";

const progress = await checkReport(env.DB, owner, revision.id);
if (progress?.stock === revision.stock && progress.phase === "done") {
  const result = await readReport(env.DB, owner, revision.id);
  // Return the result only to this owner.
}
```

Stop on a missing row or a different stock count. A `ready` row might already have a message in flight. If reconciliation shows a stalled local request, a separate recovery action can call `requeue(env, { id, owner, stock })` from [producer.mjs](producer.mjs) with the original values. It sends only the ID and can duplicate a delivery. The consumer checks the checkpoint before advancing the report.

Mark a replaced or withdrawn row `revoked`. Never recycle its ID or edit its inputs in place. These helpers exclude [hosted reports](#optional-hosted-calculation).

For a real queue, start with one message per batch. Configure [delayed retries](https://developers.cloudflare.com/queues/configuration/batching-retries/) and monitor a [dead letter queue](https://developers.cloudflare.com/queues/configuration/dead-letter-queues/). For example, in your Wrangler configuration use these queue settings.

```json
{
  "queues": {
    "producers": [{ "binding": "REPORTS", "queue": "reports" }],
    "consumers": [{
      "queue": "reports", "max_batch_size": 1, "max_retries": 20,
      "retry_delay": 15, "dead_letter_queue": "reports-review"
    }]
  }
}
```

## Optional hosted calculation

If the calculation needs one uninterrupted attempt, keep Queues for delivery and D1 for authorization and results. [hosted.mjs](hosted.mjs) can send just the stock, seed and trial count to the [inventory job](../../jobs/inventory.ts). This calculation uses synthetic stock and has no network access. The tests simulate all Jobs responses.

Real runs may use credit. Review the [job settings](../../docs/inventory.md), [limits](https://primitivesystems.dev/limits) and [pricing](https://primitivesystems.dev/pricing) before enabling them. Use a dedicated development project with a spending limit, a reviewed active `inventory` version and no deployments during submission. The API selects the active version at submission time. A preflight check cannot lock it.

1. Set `ALLOW_HOSTED` to the string `"true"` and store a development key scoped to `read` and `run` as the Worker secret `PRIMITIVE_API_KEY`.
2. Only after cost approval, have trusted server code also set `workspace`, `project` and `version` to the approved IDs and `approved_until` to a Unix timestamp within the next hour when inserting the row. Leave all four null for the local calculation. Keep these fields out of messages and browser inputs.
3. A submission first claims the row as `unconfirmed`. If a reply is lost, check Runs before doing anything else. Redelivery cannot submit that row again. If the project and version still match, reconcile the verified run ID into the row, set `waiting` and requeue the same ID. Never invent a new ID to recover a receipt.
4. After a validated receipt, each retry checks the saved run once. Pending checks and transient failures share the retry budget. Inspect exhausted messages and stale rows, including expired approvals and missing results. Requeue `waiting` rows to check again. Revocation prevents publication but cannot undo a submitted job.
