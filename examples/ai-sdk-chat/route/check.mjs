import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { Chat } from "@ai-sdk/react";
import { approvalTransport } from "../approval.ts";
import { demoModel, sample } from "../demo.mjs";
import { inventoryChat, setup } from "../inventory.ts";
import { createApprovalHandler, loadApprovalPage, workApproved } from "./handler.ts";

const api = "https://example.invalid/chats/warehouse/actions/month-one";
const scope = { owner: "alice", chat: "warehouse", action: "month-one" };
const originalAction = (proposal, input) => Object.freeze({
  ...scope, messageId: proposal.id, input: Object.freeze({ ...input }),
});
const decision = body => new Request(api, {
  method: "POST", headers: { "Content-Type": "application/json" }, body,
});

function expectStatus(response, status) {
  assert.equal(response.status, status);
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  return response;
}

const pageUrl = "https://example.invalid/reports/month-one";
const approvalPath = new URL(api).pathname;

async function pageProps(db, action, request = new Request(pageUrl)) {
  const headers = new Headers();
  const seen = [];
  const props = await loadApprovalPage(db, request, headers, async current => {
    seen.push(current);
    return action && { ...action, approvalPath };
  });
  assert.deepEqual(seen, request.method === "GET" ? [request] : []);
  assert.equal(headers.get("Cache-Control"), "private, no-store");
  return props;
}

test("close the chat after approval and finish only that owner's action in a new process", async t => {
  const dir = mkdtempSync(join(tmpdir(), "chat-approval-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "inventory.sqlite");
  const db = new DatabaseSync(file);
  setup(db);
  const model = demoModel();
  const other = { ...scope, owner: "bob" };
  const earlier = inventoryChat(db, other);
  const before = await earlier.propose(demoModel(), sample);
  await earlier.decide({ id: before.parts[0].approval.id, approved: true }).text();

  const saved = await inventoryChat(db, scope).propose(model, sample);
  const action = originalAction(saved, sample);
  let allowed = true;
  // Test double for the app's session, permission and forgery checks.
  const authorize = async request => allowed && request.url === api ? action : null;
  const handle = createApprovalHandler(db, authorize);
  const original = expectStatus(await handle(new Request(api)), 200);
  const message = await original.json();
  assert.deepEqual(message, saved);
  let submitted;
  const chat = new Chat({
    id: message.id, messages: [message],
    transport: approvalTransport(api, async (url, init) => {
      const post = new Request(url, init);
      submitted = post.clone();
      const response = expectStatus(await handle(post), 200);
      assert.match(response.headers.get("Content-Type"), /^text\/event-stream/);
      assert.equal(response.headers.get("x-vercel-ai-ui-message-stream"), "v1");
      assert.equal(response.headers.has("Connection"), false);
      await response.body.cancel();
      throw new Error("Lost reply");
    }),
  });
  await chat.addToolApprovalResponse({ id: message.parts[0].approval.id, approved: true });
  await chat.sendMessage();
  assert.match(chat.error.message, /Lost reply/);
  assert.equal(chat.messages.at(-1).parts[0].state, "approval-responded");

  // A reload seeds a new Chat from GET, never from the abandoned client's decision.
  async function restore(get, connection) {
    const receipt = await expectStatus(await get(new Request(api)), 200).json();
    assert.equal(receipt.id, action.messageId);
    assert.deepEqual(receipt.parts[0].input, action.input);
    const page = await pageProps(connection, action);
    assert.deepEqual(page, { saved: receipt, api: approvalPath });
    let posts = 0;
    const restored = new Chat({
      id: page.saved.id, messages: [page.saved],
      transport: approvalTransport(api, async (url, init) => {
        posts++;
        return get(new Request(url, init));
      }),
    });
    // Even an old approval button firing again cannot send a decision for this receipt.
    await restored.addToolApprovalResponse({ id: message.parts[0].approval.id, approved: true });
    await restored.sendMessage();
    assert.equal(posts, 0);
    assert.deepEqual(restored.messages.at(-1), receipt);
    return receipt;
  }
  const queued = await restore(handle, db);
  assert.deepEqual(queued.parts[0].output, { state: "queued" });
  expectStatus(await handle(submitted), 409);
  db.close();

  execFileSync(process.execPath, ["--input-type=module", "-e", `
    import { DatabaseSync } from "node:sqlite";
    import { workApproved } from "./route/handler.ts";
    const db = new DatabaseSync(process.argv[1]);
    if (!workApproved(db, JSON.parse(process.argv[2]))) throw Error("No work");
    db.close();
  `, file, JSON.stringify(action)], { cwd: join(import.meta.dirname, ".."), env: {}, timeout: 15000 });

  const reopened = new DatabaseSync(file, { readOnly: true });
  t.after(() => reopened.close());
  const get = createApprovalHandler(reopened, authorize);
  const done = await restore(get, reopened);
  assert.deepEqual(done.parts[0].output, {
    state: "done", trials: 100000, stockouts: 49415, totalShortfall: 1319085,
  });
  assert.equal(inventoryChat(reopened, other).read().parts[0].output.state, "queued");
  assert.equal(model.doGenerateCalls.length, 1);
  allowed = false;
  expectStatus(await get(new Request(api)), 404);
  assert.equal(await pageProps(reopened, null), null);
});

test("the app controls access and the client can send only one decision", async t => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  setup(db);
  const panel = inventoryChat(db, scope);
  const saved = await panel.propose(demoModel(), sample);
  const action = originalAction(saved, sample);
  const id = saved.parts[0].approval.id;
  const body = JSON.stringify({ id, approved: false });
  for (const access of [null, { ...action, owner: "bob" }, { ...action, chat: "other" }, { ...action, action: "other" }]) {
    assert.equal(await pageProps(db, access), null);
    const denied = createApprovalHandler(db, async () => access);
    for (const request of [new Request(api), decision(body)]) {
      assert.equal(await expectStatus(await denied(request), 404).text(), "Not found");
    }
  }
  const handle = createApprovalHandler(db, async () => action);
  assert.deepEqual(await pageProps(db, action), { saved, api: approvalPath });
  assert.equal(await pageProps(db, action, decision(body)), null);
  const getOnly = createApprovalHandler(db, async r => r.method === "GET" ? action : null);
  expectStatus(await getOnly(decision(body)), 404);
  const unsupported = await handle(new Request(api, { method: "PUT" }));
  assert.equal(expectStatus(unsupported, 405).headers.get("Allow"), "GET, POST");
  expectStatus(await handle(new Request(api, { method: "POST", body })), 415);
  expectStatus(await handle(decision(" ".repeat(1025))), 413);
  for (const input of [
    null, "null", Uint8Array.of(0xff), body.replace("false", "false,\"approved\":true"),
    JSON.stringify({ id, approved: true, owner: scope.owner }),
  ]) expectStatus(await handle(decision(input)), 400);
  assert.deepEqual(panel.read(), saved);
  const response = expectStatus(await handle(decision(body)), 200);
  assert.match(await response.text(), /tool-output-denied/);
  expectStatus(await handle(decision(JSON.stringify({ id, approved: true }))), 409);
  assert.equal(panel.workSaved(), false);
  assert.equal(workApproved(db, action), false);
  const denied = await expectStatus(await handle(new Request(api)), 200).json();
  assert.equal(denied.parts[0].state, "output-denied");
  assert.deepEqual(denied, panel.read());
});

test("the same chat and action cannot substitute a different message or input", async t => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  setup(db);
  const panel = inventoryChat(db, scope);
  const input = { stock: 270, seed: 17, trials: 80 };
  const proposal = await panel.propose(demoModel(input), input);
  const action = originalAction(proposal, input);
  const handle = createApprovalHandler(db, async () => action);
  const body = JSON.stringify({ id: proposal.parts[0].approval.id, approved: true });
  const read = () => handle(new Request(api));
  const replace = db.prepare("UPDATE inventory_requests SET id=?, input=? WHERE approval=?");

  // Simulate a different copy of this row. Keep the approval ID valid.
  async function checkCopies() {
    const original = panel.read();
    for (const [id, parameters] of [
      ["different-message", input],
      [proposal.id, { ...input, stock: 271 }],
    ]) {
      replace.run(id, JSON.stringify(parameters), proposal.parts[0].approval.id);
      const before = panel.read();
      assert.equal(await pageProps(db, action), null);
      for (const response of [await read(), await handle(decision(body))]) {
        assert.equal(await expectStatus(response, 404).text(), "Not found");
      }
      assert.equal(workApproved(db, action), false);
      assert.deepEqual(panel.read(), before);
    }
    replace.run(proposal.id, JSON.stringify(proposal.parts[0].input), proposal.parts[0].approval.id);
    assert.deepEqual(await expectStatus(await read(), 200).json(), original);
  }

  await checkCopies();
  await expectStatus(await handle(decision(body)), 200).text();
  await checkCopies();
  assert.equal(workApproved(db, action), true);
  await checkCopies();
  const done = await expectStatus(await read(), 200).json();
  assert.equal(done.parts[0].output.state, "done");
  assert.equal(done.parts[0].output.trials, input.trials);
  expectStatus(await handle(decision(body)), 409);
  assert.equal(workApproved(db, action), false);
});

test("authorization runs after a slow decision body arrives", async t => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  setup(db);
  const panel = inventoryChat(db, scope);
  const proposal = await panel.propose(demoModel(), sample);
  let action = originalAction(proposal, sample);
  const handle = createApprovalHandler(db, async () => action);
  let stream;
  const pending = handle(new Request(api, {
    method: "POST", headers: { "Content-Type": "application/json" }, duplex: "half",
    body: new ReadableStream({ start(controller) { stream = controller; } }),
  }));
  action = null;
  stream.enqueue(new TextEncoder().encode(JSON.stringify({
    id: proposal.parts[0].approval.id, approved: true,
  })));
  stream.close();
  expectStatus(await pending, 404);
  assert.deepEqual(panel.read(), proposal);
});
