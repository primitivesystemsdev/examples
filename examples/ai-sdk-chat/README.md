# Approve a background job in AI SDK Chat

The assistant proposes a 30-day inventory simulation. Close the chat as soon as you approve it. A separate Node process can finish the calculation and the next page load can show the result from SQLite. The demo uses a scripted provider, real AI SDK tool approval and the React chat transport. It needs no keys, network or running server after installation.

## Return to a saved request or lost reply

Skip setup. From the original app root, read the saved demo action. This opens SQLite read-only.

```sh
node inventory-chat/demo.mjs read
```

Check the message ID and the first tool part in `parts[0]`.

- `approval-requested` means the decision is still open. Review the input before choosing.
- `output-denied` means the action is closed.
- For `output-available`, look at `output.state`. If it's `queued`, skip approval. If nobody has started the demo worker, use the `work` command below. Otherwise check again later. For `done`, read the result.
- If the read fails or the ID is wrong, stop. Locate the original `inventory-chat/chat-demo.sqlite`. Running `ask` in a fresh copy can create a different request.

In your app, use **Check saved request**. The chat can still show a local decision after the reply is lost. [Check the original message and input on the server](#wire-the-panel-into-a-chat) before showing a result or retrying. If either is missing or different, stop and check the saved action and database path.

Serve the panel on an uncached GET page that reopens the same action when reloaded. Keep the decision POST separate. Each panel transport sends at most one decision. After an error, reload before deciding again. If the request is still open, check for an in-flight decision first. Give a new proposal its own message ID and transport.

To check a refresh in your app, open the same proposal in two tabs. Approve it in one and refresh the saved message in the other. The second panel should show `queued` or the result without asking you to approve again. Once you see the result, a late `queued` reply should leave it in place.

## Add it to an existing app

Use Node 24.20 or later on 24.x, npm, Git and a React app with a `tsconfig.json`. Tested with React 19.3.1, TypeScript 5.9.3, Node types 24.19.5, `ai@7.1.18`, `@ai-sdk/react@4.0.214` and `zod@4.6.7`. Use `@types/react` and `@types/node` in TypeScript apps. If the SDK and Zod are missing and these versions fit your app, install them explicitly.

```sh
npm install --ignore-scripts --save-exact ai@7.1.18 @ai-sdk/react@4.0.214 zod@4.6.7
```

Review the [files](https://github.com/primitivesystemsdev/examples/tree/main/examples/ai-sdk-chat) and [registry](https://github.com/primitivesystemsdev/examples/blob/main/registry.json). Choose one installation method. In Bash or Zsh from the app root, keep the `mkdir` guard. It stops before the installer if the name is taken. The CLI can otherwise write part of an item before prompting about a conflict.

**With shadcn** use a TypeScript project with `"tsx": true` in `components.json`. With `false`, the installer can rename files that the demo imports as `.ts`. Use the manual copy for that case.

```sh
mkdir -m 700 inventory-chat &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add primitivesystemsdev/examples/ai-sdk-chat --yes &&
node inventory-chat/demo.mjs ask
```

The [GitHub installer](https://ui.shadcn.com/docs/registry/github) reads the default branch. Append `#` followed by a reviewed full commit SHA to the item address to pin it. This item puts files in `inventory-chat/` and leaves your app’s routes, scripts and dependencies alone. Inspect that directory before retrying a failed install.

**Without shadcn**, set `src` to a reviewed checkout of the examples. Keep the original filenames and copy just the eight files in this item.

```sh
src='/absolute/path/to/examples-checkout' &&
mkdir -m 700 inventory-chat &&
cp "$src/LICENSE" "$src"/examples/ai-sdk-chat/{.gitignore,README.md,InventoryApproval.tsx,approval.ts,inventory.ts,demo.mjs,check.mjs} inventory-chat/ &&
node inventory-chat/demo.mjs ask
```

## Close the chat and finish the job

Check the proposed seed (41), starting stock (300 units) and trial count (100,000). To run it, choose `approve`. To decline, substitute `deny`. A declined request stays closed.

```sh
node inventory-chat/demo.mjs approve
```

Switch terminals. `read` shows `queued` after approval, even if you missed the reply. `work` saves one result. Each command starts a new process.

```sh
node inventory-chat/demo.mjs read
node inventory-chat/demo.mjs work
node inventory-chat/demo.mjs read
```

Look for the same message ID and `done` with 49,415 stockouts and a total shortfall of 1,319,085 units. These are synthetic draws from the [inventory example](https://github.com/primitivesystemsdev/examples/blob/main/jobs/inventory.ts). The demo worker picks up only this action. A second `work` leaves other chats alone. `ask` reopens this one saved action. Keep `inventory-chat/chat-demo.sqlite` private.

To rehearse a lost reply without touching the demo database, run the tests from the app root. The recovery test drops the reply after approval, opens a fresh Chat with the saved request and checks the result after a restart.

```sh
node --test inventory-chat/check.mjs
```

## Wire the panel into a chat

For a working GET and POST handler and a separate worker, [add the approval route](https://github.com/primitivesystemsdev/examples/tree/main/examples/ai-sdk-chat/route). It uses the action record from steps 1–4 and implements the decision and pickup checks in steps 5–6. Copy it separately from the same revision. The registry item includes only the panel and demo.

1. On your Node server, call `setup(db)` from `inventory.ts` once on a private persistent `node:sqlite` database. Use the same local file for the worker. Leave autocommit on.
2. Get the owner from the authenticated session. Check access to the chat and its saved action on every request. Allocate the action ID once per deliberate request. Use a new one for changed inputs. Create the scoped `panel` as below.
3. Only on a new explicit request, call `const proposal = await panel.propose(model, input)`. Before showing it, save `proposal.id` as `action.messageId` and a copy of the validated seed, stock and trials as `action.input` in your app’s own action record. Never refill those fields from the chat on recovery. The demo uses `demoModel()` and `sample` from `demo.mjs`. A live model can send parameters to a provider and incur charges.
4. On each page load, read that original action and compare it with the saved message on the server. Import `isDeepStrictEqual` from `node:util`. Skip response caching and keep the panel separate from the conversation’s normal transport.

```tsx
const panel = inventoryChat(db, { owner: session.user.id, chat: chat.id, action: action.id });
const saved = panel.read();
const part = saved?.parts[0];
if (!saved || saved.id !== action.messageId || part?.type !== "tool-simulateInventory" ||
    !isDeepStrictEqual(part.input, action.input)) {
  return <p>Could not confirm this request. Check the original saved action.</p>;
}
return (
  <InventoryApproval key={saved.id} saved={saved} api={action.approvalPath} />
);
```

5. In the app’s protected POST handler at that path, enforce your usual request forgery protections. Parse the body, then recheck access and the same message and input before calling `panel.decide(body)`. Return its response. The panel sends only `{ id, approved }`. Return a generic error for invalid or stale decisions. On a lost response, reload the saved request before taking any further action.
6. In a separate process, repeat the access, message and input checks before calling `panel.workSaved()` for that one action. It returns `false` if nothing was saved by this call. Use `workNext(db)` only for a general worker that should take the oldest queued row across chats. Check the saved request again to see the result. The worker can repeat interrupted arithmetic, and only the first completion updates the row. This assumes a single host, persistent storage and a calculation without external effects.

For the separate hosted-job pattern, see [save a run ID and recover a missing response](https://github.com/primitivesystemsdev/examples/tree/main/ai-sdk-worker).
