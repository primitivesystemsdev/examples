# Resume an approved AI SDK tool without queuing another report

Two callers can load the same chat just after a person approves a report.
Both can reach `execute` when they resume with `generateText`. [The adapter](report.mjs)
lets one caller save the work. The other can only check it.

## Try the lost reply

In a fresh examples checkout, use Node 24.24+ on 24.x and npm 11 on macOS
or Linux. From the repository root run

```sh
npm install --workspaces=false --ignore-scripts --no-save --package-lock=false ai@7.1.18 zod@4.6.7 &&
node --test examples/own-function/ai-sdk/replay.test.mjs
```

Look for `"controlCalls":2`, `"saves":1` and `"p95Ms":260`. The [test](replay.test.mjs)
uses a scripted provider, two SQLite connections and a [TypeScript report](../src/report.ts).
It discards both replies, reopens the app database and runs the selected job
in another process. Only installation uses the network. The test deletes its
temporary directory.

## Connect your own function

Use a pure calculation and one private persistent disk. [Generate the worker](../quick-report.md#choose-your-function)
and stop after `check-module`. Copy `report.mjs` beside `first-job/` on your
server. The code below uses the npm guide's `overBudget` example.

1. Start with `generateText({ model, messages, ...propose })`. Save the
   returned messages on the server. Require one local `report` approval
   request. Show its owner the exact report revision and input.
2. On an authenticated yes, check the session, revision and CSRF protection.
   Use `approvalId` and `toolCall.toolCallId` from that saved request.
   Store one globally unique `key` per owner and immutable revision. Preserve
   the original JSON bytes as `input`, even if a retry changes the call ID.
3. Call `recordApproval` once with your app's SQLite connection. Keep the
   row on duplicate decisions. Commit before resuming. End the server's saved
   history with the single approved `tool-approval-response`.

```js
import { generateText } from "ai";
import { createJobHandler } from "./first-job/route.mjs";
import { propose, recordApproval, reportAction } from "./report.mjs";

recordApproval(db, { owner, key, approvalId, toolCallId, input });
```

Supply a live permission check for the owner, code and revision. It can run
more than once for `save` and `read`. Select only fields the model may see.

```js
const report = reportAction({
  db, owner, key, approvalId, createJobHandler,
  authorize: action => canAccessThisRevision(owner, key, action),
  selectResult({ overBudget }) {
    if (!Number.isSafeInteger(overBudget) || overBudget < 0) throw new Error("Invalid count");
    return { overBudget };
  },
});
await generateText({ model, messages: approvedHistory, ...report.settings });
```

**Lost a reply?** Reopen the same database, reconstruct `reportAction`
and call `await report.read()` without a model. Skip registration and
`generateText`. For `pending`, if no worker is active, set `job_key` to the
stored key and put the exact saved bytes in `approved.json`. Run
`node first-job/worker.mjs work-checked "$job_key" < approved.json`, then
read again. For `succeeded`, use the returned `result`.

Otherwise stop and check the original app row, queue, input and code.
The attempt is committed before dispatch. A crash between those steps can
leave an approval with no queued job. Keep both databases together and
reconcile the outcome before any new approval. Interrupted arithmetic can repeat.
