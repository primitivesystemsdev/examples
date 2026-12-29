import assert from "node:assert/strict";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Readable } from "node:stream";
import test from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { Chat } from "@ai-sdk/react";
import { approvalTransport } from "../approval.ts";
import { demoModel, sample } from "../demo.mjs";
import { inventoryChat, setup } from "../inventory.ts";
import { createApprovalHandler } from "./handler.ts";

const port = Number(process.env.PORT);
assert(Number.isInteger(port) && port >= 49152 && port <= 65535);
const host = "127.0.0.1";
const origin = "http://" + host + ":" + port;
const api = origin + "/chats/warehouse/actions/month-one";
const scope = owner => ({ owner, chat: "warehouse", action: "month-one" });
const key = message => message.parts[0].approval.id;
const payload = (message, approved) => JSON.stringify({ id: key(message), approved });

// A server-side fixture controls access. No browser, session or owner in request data.
const app = { owner: "alice", drop: false, headers: null, actions: new Map() };
async function listen(db) {
  const handle = createApprovalHandler(db, async request => {
    if (!app.owner || request.url !== api) return null;
    if (request.method === "POST" && request.headers.get("origin") !== origin) return null;
    return app.actions.get(app.owner) ?? null;
  });
  const server = createServer(async (req, res) => {
    assert.equal(req.socket.remoteAddress, host);
    const post = req.method === "POST";
    const request = new Request(origin + req.url, {
      method: req.method, headers: req.headers,
      ...(post && { body: Readable.toWeb(req), duplex: "half" }),
    });
    if (post) app.headers = req.headers;
    const response = await handle(request);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.equal(response.headers.has("connection"), false);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    if (post && response.ok) {
      assert.match(response.headers.get("content-type"), /^text\/event-stream/);
      assert.equal(response.headers.get("x-vercel-ai-ui-message-stream"), "v1");
      if (app.drop) {
        const reader = response.body.getReader();
        const { value } = await reader.read();
        res.write(value.subarray(0, 5)); // An incomplete SSE record, then a broken socket.
        await reader.cancel();
        await wait(25);
        res.destroy();
        return;
      }
    }
    Readable.fromWeb(response.body).pipe(res);
  });
  server.listen(port, host);
  await once(server, "listening");
  assert.deepEqual(server.address(), { address: host, family: "IPv4", port });
  return async () => {
    const closed = once(server, "close");
    server.close();
    server.closeAllConnections();
    await closed;
    db.close();
  };
}

async function request(status, body, url = api) {
  const r = await fetch(url, body === undefined ? {} : {
    method: "POST", headers: { "Content-Type": "application/json", Origin: origin }, body,
  });
  assert.equal(r.status, status);
  assert.equal(r.headers.get("cache-control"), "private, no-store");
  return r.ok ? r.json() : r.text();
}

// Native Node fetch has no page origin. Supply only the expected Origin for this fixture.
function withOrigin(url, init) {
  assert.equal(url, api);
  assert.equal(init.credentials, undefined);
  const headers = new Headers(init.headers);
  assert.deepEqual([...headers], [["content-type", "application/json"]]);
  headers.set("Origin", origin);
  return fetch(url, { ...init, headers });
}
async function decide(saved, approved, send = withOrigin) {
  const transport = approvalTransport(api, send ? (url, init) => {
    assert.equal(init.body, payload(saved, approved));
    return send(url, init);
  } : undefined);
  const chat = new Chat({ id: saved.id, messages: [saved], transport });
  await chat.addToolApprovalResponse({ id: key(saved), approved });
  await chat.sendMessage();
  const { headers } = app;
  assert.equal(headers["content-type"], "application/json");
  assert.equal(headers.origin, send ? origin : undefined);
  return chat;
}

test("approval over loopback survives a truncated stream, server shutdown and a separate worker", async t => {
  const dir = mkdtempSync(join(tmpdir(), "inventory-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "requests.sqlite");
  const db = new DatabaseSync(file);
  setup(db);
  const saved = {};
  const model = demoModel();
  for (const owner of ["carol", "bob", "dave", "alice"]) {
    saved[owner] = await inventoryChat(db, scope(owner)).propose(owner === "alice" ? model : demoModel(), sample);
    app.actions.set(owner, Object.freeze({
      ...scope(owner), messageId: saved[owner].id, input: Object.freeze({ ...sample }),
    }));
  }
  const alice = saved.alice;
  const body = payload(alice, true);
  async function checkBinding() {
    const original = app.actions.get("alice");
    for (const action of [
      { ...original, messageId: saved.bob.id },
      { ...original, input: { ...sample, stock: sample.stock + 1 } },
    ]) {
      app.actions.set("alice", action);
      assert.equal(await request(404), "Not found");
      assert.equal(await request(404, body), "Not found");
    }
    app.actions.set("alice", original);
  }
  let close = await listen(db);
  try {
    app.owner = null;
    assert.equal(await request(404), "Not found");
    assert.equal(await request(404, body), "Not found");
    app.owner = "alice";
    await request(404, undefined, api + "/other");
    await checkBinding();
    const absent = await decide(alice, true, null);
    assert.match(absent.error.message, /Not found/);
    console.log("SDK native POST header names", Object.keys(app.headers).sort().join(","));
    await request(409, payload(saved.bob, true));
    await request(400, body.replace("true", 'false,"approved":true'));
    await request(400, JSON.stringify({ ...JSON.parse(body), owner: "bob" }));
    assert.deepEqual(await request(200), alice);
    console.log("Denied 404, unmatched saved ID 409, duplicate and extra fields 400, original still pending");
    app.owner = "carol";
    const earlier = await decide(saved.carol, true);
    assert.ifError(earlier.error);
    assert.deepEqual(earlier.messages.at(-1).parts[0].output, { state: "queued" });
    app.owner = "dave";
    const denied = await decide(saved.dave, false);
    assert.ifError(denied.error);
    assert.equal(denied.messages.at(-1).parts[0].state, "output-denied");
    console.log("SDK set only application/json, application fixture supplied Origin; queue and decline streamed to Chat");
    await request(409, payload(saved.dave, true));
    app.owner = "alice";
    app.drop = true;
    const dropped = await decide(alice, true);
    assert.equal(dropped.error?.name, "TypeError");
    assert.match(dropped.error.message, /terminated/);
    app.drop = false;
    await checkBinding();
    const queued = await request(200);
    assert.equal(queued.id, alice.id);
    assert.deepEqual(queued.parts[0].output, { state: "queued" });
    await request(409, body);
    await request(409, payload(alice, false));
    console.log("Real stream interrupted", dropped.error.name, dropped.error.message, "GET queued, both repeats 409");
  } finally { await close(); }

  // Keep the test event loop free to close HTTP sockets while the worker runs.
  await promisify(execFile)(process.execPath, ["--input-type=module", "-e", [
    'import { DatabaseSync } from "node:sqlite";',
    'import { workApproved } from "./route/handler.ts";',
    'const db = new DatabaseSync(process.argv[1]);',
    'const action = JSON.parse(process.argv[2]);',
    'if (workApproved(db, { ...action, messageId: "stale" })) throw Error("Unexpected pickup");',
    'if (workApproved(db, { ...action, input: { ...action.input, stock: 1 } })) throw Error("Unexpected pickup");',
    'if (!workApproved(db, action) || workApproved(db, action)) throw Error("Expected exactly one completion");',
    'db.close();',
  ].join("\n"), file, JSON.stringify(app.actions.get("alice"))], {
    cwd: join(import.meta.dirname, ".."), env: {}, timeout: 10000,
  });
  close = await listen(new DatabaseSync(file, { readOnly: true }));
  try {
    await checkBinding();
    console.log("Mismatched original message ID and input refused at pending, queued and done");
    const done = await request(200);
    assert.equal(done.id, alice.id);
    assert.deepEqual(done.parts[0].output, {
      state: "done", trials: 100000, stockouts: 49415, totalShortfall: 1319085,
    });
    app.owner = "bob";
    assert.deepEqual(await request(200), saved.bob);
    app.owner = "carol";
    assert.deepEqual((await request(200)).parts[0].output, { state: "queued" });
    app.owner = "dave";
    assert.equal((await request(200)).parts[0].state, "output-denied");
    app.owner = null;
    await request(404);
    assert.equal(model.doGenerateCalls.length, 1);
    console.log(process.version, "read-only restart", JSON.stringify(done.parts[0].output), "Bob pending, Carol queued, Dave declined");
  } finally { await close(); }
});
