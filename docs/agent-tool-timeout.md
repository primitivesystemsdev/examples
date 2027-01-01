# My AI tool times out before the report is ready

When the report can take longer than the chat request, save the approved job and return its status. A separate worker can finish it after the user closes the tab.

## Pick one path

| Your app | Start here |
| --- | --- |
| React chat where your server records the decision | [AI SDK Chat route](../examples/ai-sdk-chat/route/README.md) |
| Server code resuming an approved tool with `generateText` | [AI SDK continuation](../examples/own-function/ai-sdk/README.md) |
| Mastra agent calling a native tool | [Mastra tool](../examples/own-function/mastra/README.md) |
| OpenAI Agents SDK approval pause in TypeScript | [OpenAI Agents forecast](../examples/openai-agents-forecast/README.md) |
| Python 3.11+ callbacks or OpenAI Agents SDK 0.30.0 `FunctionTool` | [Offline Python forecast trial](../examples/openai-agents-forecast/README.md#python-tools-for-a-local-forecast) |
| A Python tool runs again after the chat lost the reply | [Replay the call before and after a save](../python/INVOICE-CHAT.md#what-if-the-agent-repeats-the-call) with Python alone or Pydantic AI |
| LangGraph.js graph using an interrupt | [LangGraph.js tool](../examples/own-function/langgraph/README.md) |
| AgentOS tool that needs a first worker | [AgentOS stock forecast](#try-a-first-worker-with-agentos) |
| Claude Agent SDK reading a saved CSV on a private disk | [Check one authorized report from a new session](../examples/claude-agent-report/README.md) |
| TypeScript MCP client that needs the report after reconnecting | [Save once and read from a new process](../examples/mcp-tasks/README.md#call-it-from-typescript) |
| Coding agent checking status only through MCP | [Approved status check](../examples/agent-job/WALKTHROUGH.md#recover) |
| A second agent reading the stockout percentage over A2A 1.0 | [A2A `GetTask`](../examples/a2a-forecast/README.md) |

**Already sent a request or unsure?** [Check the original job](#did-the-lost-reply-save-work) before setup. For a new job, [check where it can run](first-worker.md#where-should-a-90-second-report-run). A local queue needs one private, persistent directory that the app and worker share on the same machine.

**Did the poll and webhook both say the response finished?** [Queue one approved forecast](../examples/openai-agents-forecast/README.md#queue-one-forecast-after-a-responses-api-completion). From the repository root, run `node --test examples/openai-agents-forecast/after-response.test.mjs` to replay both deliveries locally. Expect one saved job. Your app still has to check the owner's approval.

## Try a first worker with AgentOS

[Save a stock forecast](../examples/agentos-forecast/README.md), close the session and run the job separately. A later session can read the answer. The demo runs on your machine without a model or API key.

Once `check` succeeds, [review the same forecast for a hosted worker](../examples/agentos-forecast/README.md#review-the-same-forecast-for-a-hosted-worker). Compare it locally and check the estimate before you decide whether to deploy.

If your disk disappears between requests, save the request and owner in a database. If the forecast needs live tables, use a worker with database access. A Primitive job can only use the snapshot you send.

## What belongs in the request

On your server, save the session's owner, an immutable report revision and its exact input. Outside Chat, add a job key or ID unique across owners. The tools take no arguments from the model. The Chat panel posts only the approval ID and decision.

SDK approval only resumes the tool call. Your server must check its own approval before saving.

## Did the lost reply save work?

Resuming a run or thread doesn't prove the job was saved. The job is stored separately, so read it directly.

Use the original app, storage, job ID and exact input. Check the owner's current access before returning a result. Don't approve again or create another key.

- **Chat** uses GET to read the saved message. `queued` means the approval was saved. `done` has the result.
- **AI SDK** lets you call `await report.read()` without a model.
- **Mastra** can submit on the first call. Check the original dispatch record before calling the tool again with that revision. If the record is missing or uncertain, stop and reconcile it first.
- **OpenAI Agents in TypeScript** can [check the original job](../examples/openai-agents-forecast/README.md#check-the-original-job) with a fresh agent. `not_found` can also mean access was denied.
- **Python** exposes only `forecast_status` by default. [Read the original selection](../examples/openai-agents-forecast/README.md#python-tools-for-a-local-forecast) once. Your app supplies the original SQLite database, shop and stock revision and rechecks session permission. Don't set up, approve or start again. `unconfirmed` means stop and check the operator record.
- **LangGraph.js** calls `readJobStatusChecked` with the [original ID and bytes](../examples/own-function/langgraph/README.md#when-a-check-stops). Rerun the demo only if `latency-1.input.json` remains.
- **AgentOS** forecast users can run `node forecast.mts check` in the original folder. `unknown` can also mean the queue is missing or unreadable.
- **MCP** returns no percentage, even for `succeeded`. [Repeat the check](../examples/agent-job/WALKTHROUGH.md#recover) only if already approved. Otherwise, the trusted owner reads the job directly.
- **A2A 1.0** [`GetTask`](../examples/a2a-forecast/README.md) reads only the existing synthetic `route-demo-1` forecast. The reader checks the user and approved request again before replying. `TASK_STATE_SUBMITTED` has no result. The only figure in `TASK_STATE_COMPLETED` is `stockoutPercent`. This handler can't submit or run jobs.

Outside Chat, `pending` means the job is saved. Let the worker finish and don't resubmit. `succeeded` has the result. Other statuses don't prove that nothing was saved. After a worker timeout, wait for it to stop, then check before rerunning.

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
