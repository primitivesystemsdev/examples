# Reopen an inventory approval after a lost reply

[Set up the panel](https://github.com/primitivesystemsdev/examples/tree/main/examples/ai-sdk-chat#add-it-to-an-existing-app). The eight-file panel omits this optional route. If you already have the matching `inventory-chat/route/`, skip the copy and run only the offline test below. Otherwise, from your app root in Bash or Zsh, point `src` at the same reviewed checkout.

```sh
src='/absolute/path/to/examples-checkout' &&
mkdir -m 700 inventory-chat/route &&
cp "$src"/examples/ai-sdk-chat/route/{README.md,handler.ts,check.mjs,loopback.mjs} inventory-chat/route/ &&
node --test inventory-chat/check.mjs inventory-chat/route/check.mjs
```

The offline test drops the response after SQLite commits the decision. A fresh Chat reads `queued`. A separate process saves the result. A second reload shows `done`. Neither reload sends another approval. The provider is scripted.

## Connect your app

Open one persistent private SQLite file with autocommit on. Call this once at startup from your app root. For these `.ts` imports, enable `allowImportingTsExtensions` with `noEmit` or use TypeScript 5.7+ with `rewriteRelativeImportExtensions`.

```ts
import type { DatabaseSync } from "node:sqlite";
import { setup } from "./inventory-chat/inventory.ts";
import { createApprovalHandler, type Scope } from "./inventory-chat/route/handler.ts";

export function approvalEndpoint(
  db: DatabaseSync,
  authorize: (request: Request) => Promise<Scope | null>,
) {
  setup(db);
  return createApprovalHandler(db, authorize);
}
```

Mount the returned function for GET and POST at the same-origin `action.approvalPath` you pass to the panel. Keep [the original page checks](https://github.com/primitivesystemsdev/examples/tree/main/examples/ai-sdk-chat#wire-the-panel-into-a-chat) on every reload. **Check saved request** reloads the page without polling.

1. At proposal time, keep `proposal.id` as `messageId` and an immutable copy of the validated `{ seed, stock, trials }` as `input` in the app’s own action record. Use a new action for changed inputs.
2. In `authorize`, get the owner from the session. Use the route to look up the chat and action. Check current access to both. Return `{ owner, chat, action, messageId, input }` using the original app record. Use string IDs. Never recover these fields from the client or the row being checked. Return `null` on any denial.
3. On POST, also check `Origin` against your configured app origin and enforce your CSRF policy. Use headers and cookies because the handler has consumed the body. For a CSRF token header, pass a fetch wrapper as the second argument to `approvalTransport` in your copy of the panel. Preserve the other request options.

The panel posts only `JSON.stringify({ id, approved })` as UTF-8 JSON, up to 1,024 bytes. Here `id` is the approval ID. A successful POST returns a UI message stream. GET returns the saved message. Missing access or a mismatched action returns 404. A stale decision returns 409.

## Reload the panel after a lost reply

Serve the HTML page on its own GET route. Pass the incoming request and the actual outgoing page headers to this server-side render step. Skip framework caching. A reload reads SQLite directly, without calling a model or sending a decision.

```tsx
import type { DatabaseSync } from "node:sqlite";
import { InventoryApproval } from "./inventory-chat/InventoryApproval";
import { loadApprovalPage } from "./inventory-chat/route/handler.ts";

export async function renderPanel(
  db: DatabaseSync,
  request: Request,
  responseHeaders: Headers,
  authorizePage: Parameters<typeof loadApprovalPage>[3],
) {
  const props = await loadApprovalPage(db, request, responseHeaders, authorizePage);
  if (!props) return <p role="alert">Could not confirm the original request.</p>;
  return <InventoryApproval key={props.saved.id} {...props} />;
}
```

In `authorizePage`, recheck the signed-in user's access to this page, chat and action on every read. Return the same trusted `Scope` as above plus the action’s `approvalPath`, a same-origin path starting with `/` without a query or fragment. Return `null` if unavailable. Keep the POST checks in `authorize`. Only `saved` and `api` go to the panel. If the read fails, stop and locate the original action.

## Finish just this action

After an interrupted POST or a 500, reopen the original request. Never replay the POST. If the request is still open, check for an in-flight decision and review the input before deciding. A declined request stays closed. If the record is missing or differs, stop and check the original database and app record.

For `queued`, have a separate worker recheck permission and load the same trusted scope. Open the original file for writing with autocommit on. Call the helper from your worker at the app root.

```ts
import { workApproved } from "./inventory-chat/route/handler.ts";

const saved = workApproved(db, scope);
```

`false` means this call saved nothing. Check the same request again. Once it’s `done`, the sample shows 49,415 stockouts and 1,319,085 units of total shortfall. Interrupted arithmetic may repeat. Keep the original storage path and immutable inputs. Copies with matching IDs and parameters can still disagree about the decision.

For an optional HTTP test, use a free high port on an isolated development machine. This [local fixture](loopback.mjs) simulates identity and Origin, cuts a stream after five bytes and closes its listener. It has no real authentication. Never mount it as your app server.

```sh
PORT=58931 node --test inventory-chat/route/loopback.mjs
```
