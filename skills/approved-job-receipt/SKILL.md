---
name: approved-job-receipt
license: MIT
description: Add a first long-running calculation to Vercel AI SDK Chat with human approval and a result the owner can read after closing the tab. Try a local Node and SQLite worker, adapt an existing queue, or recover a missing approval or submission reply.
---

# Finish an approved calculation after the chat closes

**Already clicked?** A lost or partial reply can hide a saved decision. Skip setup. Don’t replay the POST or call `sendMessage()` again. In the app, use **Check saved request** as the [signed-in owner](#connect-an-existing-app), even if Chat still shows `approval-responded`. Only in the original demo folder, run `node inventory-chat/demo.mjs read`. For a [remote submission](#did-the-job-start), also read the attempt and receipt.

## Run one local forecast

On a single host with persistent private storage, try the [AI SDK Chat example](https://github.com/primitivesystemsdev/examples/tree/5b8f932d59ef3b677dc0ce80eba417338d32afb4/examples/ai-sdk-chat). It uses a scripted model, the real Chat approval transport and a SQLite row. A separate Node process calculates 30 days of simulated demand. No account, API key, web server or paid worker is needed.

For a new trial, get permission for downloads, local files and execution. [Set up the verified copy](references/acceptance.md#start-in-a-clean-folder), keep its path, then run this from the new folder.

```sh
node inventory-chat/demo.mjs ask
```

Keep the message `id` and check `parts[0]`. Expect `approval-requested` with seed 41, 300 units in stock and 100,000 trials. Stop for the person's decision. If they approve this input, run the next command. It hides the reply so you can practice recovery.

```sh
node inventory-chat/demo.mjs approve >/dev/null
```

If they decline, use `node inventory-chat/demo.mjs deny` instead. Reopen the original folder in another terminal. Even if the decision command failed, check first.

```sh
node inventory-chat/demo.mjs read
```

Match the message ID and input. On a failed read or mismatch, stop. Locate the original `inventory-chat/chat-demo.sqlite` and keep its journal or WAL files with it. A new copy cannot recover a missing request.

- For `approval-requested`, rule out an in-flight decision and review the input before asking again. `output-denied` is final.
- For `output-available`, check `parts[0].output.state`. If `done`, read the result. If `queued`, skip approval.

Run the worker only for this queued action, with permission and no other worker active.

```sh
node inventory-chat/demo.mjs work &&
node inventory-chat/demo.mjs read
```

Expect `Saved one forecast`, the same ID and `done` with 49,415 stockouts and 1,319,085 units of total shortfall. [Verify the saved row](references/acceptance.md#check-the-saved-result). Report the state after reopening, what was saved and anything unverified.

## Connect an existing app

**Recovering?** Check access to the saved chat and action. Skip to step 3 using `new DatabaseSync(path, { readOnly: true })` on the original app file. Never run setup or propose on reload.

Inspect the app's tool, sign-in, database and queue first. Keep short, safely cancellable work inline. Keep a working queue and check its deduplication and retry rules. For a React app with Node and local SQLite, [copy the panel and worker](references/acceptance.md#use-the-files-in-your-app) without replacing the app's normal chat transport.

1. Open a private, persistent `DatabaseSync` file with `node:sqlite`. With permission, call `setup(db)` from `inventory-chat/inventory.ts` once to create `inventory_requests`. Keep autocommit on. The server and worker must open the same file.
2. Check chat and action access on every request. Use the authenticated owner. Save a stable action ID and validated input. Only for a new explicit request, use `const proposal = await panel.propose(model, input)` and save `proposal.id` as `action.messageId`. A live model can receive the input and incur charges. Changed input needs a new action and approval. For a new test use `await panel.propose(demoModel(), sample)` with the exports from `demo.mjs`.
3. Compare with the original `action.messageId` and `action.input` on the server. If missing, stop. Never take them from the client or the row being checked. Import `{ isDeepStrictEqual }` from `node:util`. Render on an uncached GET page. **Check saved request** reloads that same action.

```tsx
const panel = inventoryChat(db, { owner: session.user.id, chat: chat.id, action: action.id });
const saved = panel.read();
const part = saved?.parts[0];
if (!saved || saved.id !== action.messageId || part?.type !== "tool-simulateInventory" ||
    !isDeepStrictEqual(part.input, action.input)) {
  throw new Error("Check the original saved request");
}
return (
  <InventoryApproval key={saved.id} saved={saved} api={action.approvalPath} />
);
```

4. In the protected POST handler, read and validate the JSON body first. Reject more than 1,024 actual bytes. Accept only `{ id, approved }` with no duplicate fields. Here `id` is `parts[0].approval.id`, distinct from `proposal.id`. Then recheck the session, chat and action access, and CSRF headers. With no further `await`, repeat step 3’s check on a writable connection and return the stream from `panel.decide(body)`. One write queues or denies a matching pending action. Return a generic error for stale or invalid decisions. Keep one transport per proposal across renders. It sends once. Another tab can still send, so keep the server check.
5. In a separate process, repeat that check on the same writable file for the authorized action. Only for `output-available` with `output.state === "queued"`, call `panel.workSaved()`. If it returns `false`, this call saved nothing. Read again. Reserve `workNext(db)` for a general worker allowed to take the oldest job across chats. Interrupted or overlapping workers can repeat this pure arithmetic. Only the first matching completion saves.

## Keep an existing queue or provider

If the host cannot keep a worker running, compare costs, limits and data access. [Primitive](https://primitivesystems.dev/limits) is one paid option for bounded TypeScript calculations on non-sensitive JSON without outbound network. Keep live reads and network calls in the app or a worker that supports them.

- Bind the saved approval and server transcript to the owner and original action. Show and check input, target, project, environment, version, cost, timeout and attempt limit. Require fresh approval for changes. Require explicit permission for the scope and cost before submitting. Model output or client messages alone cannot authorize a run.
- Consume approval and claim an unstarted job conditionally. Commit the queue entry in that transaction if possible. For remote submission commit the claim first, disable automatic submission retries, use the request ID as the idempotency key and save the provider run ID privately.
- For a retrying worker, resume queued work and expired leases within the deadline and attempt limit. Run only the approved version. Save only if the attempt still holds its lease. Protect emails, payments and other external effects separately.
- On each status read check owner, project and environment without a model turn. Verify run ID, job and approved version. Withhold mismatches, validate output and save before notifying. Show final failures to the owner. A new job needs new approval.

## Did the job start?

Read the decision and the attempt together. A yes gives permission. It cannot tell you whether a paid run exists.

| Saved evidence | What to do |
| --- | --- |
| Pending or denied | Never launch. A repeated click cannot reverse a denial. |
| Approved, unclaimed | Check the signed-in owner and the original terms. Use the conditional claim before dispatch. |
| Claimed, neither a receipt nor a definitive refusal | Report `submission_unknown`. Reconcile with the provider and hold off on sending. |
| Explicit rejection and no unresolved attempt | Report `submission_rejected`. Require a new action and decision to try again. |
| Receipt | Check the original run by ID. Keep the ID private. |

A submission timeout can hide a successful launch. Reconcile using the saved request. Resend only with explicit permission for a possible first launch, the same target, key and payload, and within the provider's deduplication window.

## Simulate a remote submission offline

The [four-process example](https://github.com/primitivesystemsdev/examples/tree/3d57975dd4b72f6430b445cda3bc326e1e162a0c/ai-sdk-worker) uses Vercel AI SDK 7, SQLite and a simulated provider. [Run it with synthetic input](references/acceptance.md#optional-example-check) before connecting a paid worker.

In `inventory-tools.ts`, use `prepareOnce` with the owner and original action ID. Save the server transcript. Register its approval ID with `request.offer(approvalId)` before asking the person. Call `request.decide(approvalId, approved)` only after verifying their response. Reopening the chat must reuse that ID.

With a recorded yes and matching terms, resume the saved messages using `request.settings(id, approvalId)`. An earlier continuation cannot bypass a registered offer. Stop if the approval ID is missing. Never fall back to `settings(id)` in this flow. Check `request.status()` without a model turn.

Use SQLite autocommit. An open transaction could let the caller undo a claim after sending. Several app servers need a shared database. The app supplies sign-in, private chat storage, spending controls and result delivery. `verify-target.ts` uses a real key for live checks. Skip it in the offline demo.

Run the [acceptance checks](references/acceptance.md). Report changed files, submission count, state after reopening and anything unverified.
