# Start an approved report from a Mastra tool

The first tool call hands an approved report to a local Node worker and can return `pending` before the calculation starts. When the person comes back, call the same tool again to read the result. The model supplies no arguments. The app chooses the owner, revision and exact input.

## Lose both replies

From a fresh examples checkout on Node 24.24+ on 24.x or 26.15.1+ on 26.x, run

```sh
npm install --prefix examples/own-function/mastra --workspaces=false --ignore-scripts --no-save --package-lock=false @mastra/core@1.91.0 zod@4.6.7 &&
node --test examples/own-function/mastra/report.test.mjs
```

The [test](report.test.mjs) uses Mastra’s [createTool](https://mastra.ai/reference/tools/create-tool) directly. Two calls share one approved revision and lose both replies. Expect one in-process POST. Competing calls can only read. A separate process runs the [latency report](../src/report.ts). The tool returns only `{ "status": "succeeded", "result": { "p95Ms": 260 } }`. Setup downloads dependencies. The test needs no model, account or network.

## Wire it into your app

[Generate a worker](../quick-report.md#choose-your-function) for a pure calculation and copy [report.mjs](report.mjs) beside `first-job/`. Keep your app’s SQLite database and worker queue on one private persistent disk. Use an autocommit connection. Configure one tool at startup.

```js
import { MASTRA_RESOURCE_ID_KEY, RequestContext } from "@mastra/core/request-context";
import { createJobHandler } from "./first-job/route.mjs";
import { reportTool } from "./report.mjs";

const approvedReport = reportTool({
  db, createJobHandler, loadApproved,
  selectResult({ p95Ms }) {
    if (!Number.isFinite(p95Ms) || p95Ms < 0) throw Error("Invalid result");
    return { p95Ms };
  },
});
```

The app must approve and store an immutable revision first. Give it a unique worker key across all owners. Use 1–64 letters, digits, dots, underscores or hyphens, starting with a letter or digit. Implement `loadApproved(owner, key)` to check the current session and permission for this exact revision on every call. Return its original validated JSON bytes as a Buffer or return `null` to deny. The context IDs alone grant no access. Select only fields the model may see.

Register `tools: { approvedReport }` on your agent. For each turn, build the context on the server and pass it as `requestContext` to the agent. To exercise the same tool directly, use

```js
const requestContext = new RequestContext();
requestContext.set(MASTRA_RESOURCE_ID_KEY, session.user.id);
requestContext.set("reportRevision", approved.key);
const receipt = await approvedReport.execute({}, { requestContext });
```

On `pending`, end the turn. In another process, use `node first-job/worker.mjs work-checked KEY < original.json` with the approved key and exact bytes. Return later with the same revision. Keep authorization current when reading the result.

The tool commits a dispatch record before calling the [generated handler](../../first-job.md). Only the first call can POST. A concurrent read can arrive too early. An interruption before dispatch can leave no queue entry at all. On `unknown` or `conflict`, stop and reconcile the original files. Never delete the dispatch record or mint another key to retry. Interrupted calculations may repeat.

Already have an app that submits work? The [Mastra MCP tools](../../mcp-tasks/mastra/README.md) only read saved jobs.
