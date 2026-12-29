# My AI tool times out before the report is ready

When the report can take longer than the chat request, save the approved job and return its status. A separate worker can finish it after the user closes the tab.

## Pick one path

| Your app | Start here |
| --- | --- |
| React chat where your server records the decision | [AI SDK Chat route](../examples/ai-sdk-chat/route/README.md) |
| Server code resuming an approved tool with `generateText` | [AI SDK continuation](../examples/own-function/ai-sdk/README.md) |
| Mastra agent calling a native tool | [Mastra tool](../examples/own-function/mastra/README.md) |

## What belongs in the request

On your server, save the session's owner, an immutable report revision and its exact input. For `generateText` and Mastra, add a job key unique across owners. The model supplies no arguments to either tool. The Chat panel posts only the approval ID and decision.

## Did the lost reply save work?

Use the original app and storage. Check the owner's current access before returning a result. Don't approve again or create another key.

- **Chat** uses GET to read the saved message. `queued` means the approval was saved. `done` has the result.
- **AI SDK** lets you call `await report.read()` without a model.
- **Mastra** can submit on the first call. Check the original dispatch record before calling the tool again with that revision. If the record is missing or uncertain, stop and reconcile it first.

For the last two, `pending` means wait for the worker and `succeeded` has the result. Other statuses don't prove that nothing was saved.

## Try two callers

Use Node 24.24+ on 24.x and npm 11 on macOS or Linux. From the root of a fresh examples checkout, run

```sh
npm install --workspaces=false --ignore-scripts --no-save --package-lock=false ai@7.1.18 zod@4.6.7 &&
node --test examples/own-function/ai-sdk/replay.test.mjs
```

Look for `"controlCalls":2`, `"saves":1` and `"p95Ms":260`. The test discards both callers' replies, reopens the app database and runs one saved job in another process. Its provider is scripted.

## What happens if the app stops before sending the job?

Keep the app database and worker queue on one private persistent disk. These examples need the original files after a restart.

`generateText` and Mastra commit the attempt before dispatch. If the app stops between those steps, there may be no job in the queue. Later calls can only read it while the dispatch record is intact. Stop and reconcile the app row, queue, input and code before any new approval. Interrupted calculations can repeat, so keep them pure.
