# Did my support report save?

You clicked Start and the page timed out. The request may already be saved. This AI SDK 7 chat tool checks the original support backlog report. It can’t start another one.

Use it with the [Next.js backlog route](../../next-postgres/backlog/README.md#connect-the-route) you already have. Keep the original worker, database, account, report ID and cutoff. For a check button outside chat, [use GET directly](../../next-postgres/backlog/README.md#check-the-request).

## Try it without a provider

Use Node 24.24+ on 24.x and npm 11. In a fresh examples checkout, run these commands from the root.

```sh
npm install --workspaces=false --ignore-scripts --no-save --package-lock=false ai@7.1.18 zod@4.6.7 &&
node --test examples/ai-sdk-chat/backlog/tool.test.mjs
```

After installation the tests run offline. A scripted model calls the tool and the test checks what the AI SDK sends back on the next step. The database replies are simulated. You don’t need a key or a running server.

## Connect an existing chat

Use the original approval linked to the chat on your server. It must include `{ owner, id, before }` with the original cutoff as a `YYYY-MM-DD` string. Two accounts can use the same ID. For new reports, save this link before the first Start attempt.

In your Next.js 16 chat app with `ai` 7 and `zod` 4, copy [tool.mts](tool.mts) to `lib/backlog-tool.ts` beside `lib/backlog-route.ts`. Replace its three imports with these four.

```ts
import "server-only";
import { tool } from "ai";
import { z } from "zod";
import { backlogRoute } from "./backlog-route";
```

Use the Node.js runtime. In `app/api/chat/route.ts`, add these imports if needed.

```ts
import { streamText } from "ai";
import { checkBacklog } from "../../../lib/backlog-tool";
import { approvedBacklog, pool } from "../../../lib/support";
```

When the user asks to check, authenticate them and verify access to the chat. Load its saved approval as `chat.backlog`. Never take these fields from messages or a request body. If the chat has no trusted link to the approval, leave the tool out and check from the original report page.

Inside your POST handler, use an existing model that supports a named tool choice for this turn. A real provider call can cost money.

```ts
const result = streamText({
  model,
  prompt: "Check my saved support backlog report.",
  tools: { checkReport: checkBacklog(pool, chat.backlog, approvedBacklog) },
  toolChoice: { type: "tool", toolName: "checkReport" },
});
return result.toUIMessageStreamResponse();
```

Keep this turn separate from tools that can submit work or run SQL. The tool takes `{}` and calls the GET handler in memory. `approvedBacklog(id, "check")` must recheck the current session, membership and permissions on each call, including during streaming. The handler checks before reading and again before returning a result.

## Show the answer

For the current `tool-checkReport` part in state `output-available`, show `part.output.message`. Earlier chat answers can be stale.

| Status | What to do |
| --- | --- |
| `pending` | The request is saved. Check again later. |
| `ready` | Open the signed-in report to see the counts. |
| `failed` | Inspect the original request. |
| `cannot_confirm` | Check access and the original approval. A missing row, changed input or database error gives the same answer as denial. |

A failed chat turn tells you nothing about the save. Use GET to check. Skip raw SDK errors, which can repeat invalid model arguments. Keep the report link in the app and build it from the saved ID. Keep ticket data, counts and customer details out of model prompts and chat history.
