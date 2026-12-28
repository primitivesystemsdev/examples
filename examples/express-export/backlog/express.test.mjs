import assert from "node:assert/strict";
import { once } from "node:events";
import http from "node:http";
import { text } from "node:stream/consumers";
import { test } from "node:test";
import express from "express";
import { backlogRouter } from "./express.mjs";

const origin = "https://support.example";
const cookie = "session=violet";
const review = { owner: "violet", id: "review-05", before: "2026-05-20" };
const input = JSON.stringify({ before: review.before });
const counts = { waiting: 3, urgent: 2, oldest: "2026-05-03" };
const saved = ["INSERT", review.owner, review.id, input];
const read = ["SELECT", review.owner, review.id];

async function setup(t) {
  const state = { approval: review, calls: [], actions: [], onSave() {}, onRead() {} };
  const pool = { async query(sql, values) {
    const verb = sql.split(" ")[0];
    state.calls.push([verb, ...values]);
    const [owner, id, data] = values;
    const match = state.row?.owner === owner && state.row.id === id;
    if (verb === "INSERT") {
      if (match) return { rows: [] };
      state.row = { owner, id, input: data, status: "pending" };
      state.onSave();
      return { rows: [{ status: "pending" }] };
    }
    state.onRead();
    return { rows: match ? [state.row] : [] };
  } };
  async function authorize(req, id, action) {
    state.request = req;
    state.actions.push(action);
    if (id !== review.id) return null;
    if (req.get("cookie") === cookie) return state.approval;
    if (req.get("cookie") === "session=mint" && action === "check") {
      return { ...review, owner: "mint" };
    }
    return null;
  }

  const app = express();
  app.use("/reports", backlogRouter(pool, origin, authorize));
  const server = app.listen(0, "127.0.0.1");
  t.after(() => new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections();
  }));
  await once(server, "listening");
  const { port } = server.address();

  // The owner and cutoff must come from the approval, even if the client sends both.
  state.send = async (method, headers = { cookie, origin }, id = review.id) => {
    const request = http.request({
      host: "127.0.0.1", port, method, agent: false,
      path: `/reports/${id}?owner=mint&before=2020-01-01`,
      headers: { host: "untrusted.example", ...headers },
    });
    request.end(method === "POST" ? JSON.stringify({ owner: "mint", before: "2020-01-01" }) : undefined);
    const [response] = await once(request, "response");
    const body = await text(response);
    assert.equal(response.headers["cache-control"], "private, no-store");
    assert.equal(response.headers["access-control-allow-origin"], undefined);
    if (response.statusCode === 405) assert.equal(response.headers.allow, "GET, POST");
    return [response.statusCode, body && JSON.parse(body)];
  };
  return state;
}

test("lose the POST reply, then check the same account, ID and cutoff with GET", async t => {
  const state = await setup(t);
  state.onSave = () => state.request.socket.destroy();
  await assert.rejects(state.send("POST"), { code: "ECONNRESET" });
  assert.deepEqual(state.calls, [saved]);

  assert.deepEqual(await state.send("GET", {}), [403, { status: "denied" }]);
  assert.deepEqual(await state.send("GET", { cookie }), [200, { status: "pending" }]);
  state.row.status = "succeeded";
  state.row.result = JSON.stringify({ ...counts, internal: "private" });
  assert.deepEqual(await state.send("GET", { cookie, "if-none-match": "*" }),
    [200, { status: "succeeded", ...counts }]);
  assert.deepEqual(state.calls, [saved, read, read]);

  // A second account can check this ID but has no request or start permission.
  const viewer = { cookie: "session=mint", origin };
  assert.deepEqual(await state.send("GET", viewer), [404, { status: "missing" }]);
  assert.deepEqual(await state.send("POST", viewer), [403, { status: "denied" }]);
  assert.deepEqual(state.calls, [saved, read, read, ["SELECT", "mint", review.id]]);
});

test("recovery rejects a changed cutoff and checks access again before replying", async t => {
  const state = await setup(t);
  state.onSave = () => { throw new Error("lost after commit"); };
  assert.deepEqual(await state.send("POST"), [503, { status: "unknown" }]);
  state.row.status = "succeeded";
  state.row.result = JSON.stringify(counts);

  state.approval = { ...review, before: "2026-05-21" };
  assert.deepEqual(await state.send("GET"), [409, { status: "conflict" }]);
  state.approval = review;
  state.onRead = () => { state.approval = null; };
  assert.deepEqual(await state.send("GET"), [403, { status: "denied" }]);
  assert.deepEqual(await state.send("GET"), [403, { status: "denied" }]);
  assert.deepEqual(state.calls, [saved, read, read]);
});

test("deny bad origins, unsupported methods and malformed IDs before authorization", async t => {
  const state = await setup(t);
  for (const from of [{}, { origin: "null" }, { origin: "https://untrusted.example" }]) {
    assert.deepEqual(await state.send("POST", { cookie, ...from }), [403, { status: "denied" }]);
  }
  for (const method of ["OPTIONS", "PUT", "DELETE"]) {
    assert.deepEqual(await state.send(method), [405, { status: "denied" }]);
  }
  assert.deepEqual(await state.send("HEAD"), [405, ""]);
  for (const id of ["%E0%A4%A", "-bad", "open%2F1"]) {
    assert.deepEqual(await state.send("POST", undefined, id), [403, { status: "denied" }]);
  }
  assert.deepEqual([state.calls, state.actions], [[], []]);

  assert.deepEqual(await state.send("GET"), [404, { status: "missing" }]);
  assert.deepEqual(await state.send("POST"), [202, { status: "pending" }]);
  assert.deepEqual(state.calls, [read, saved]);
  assert.deepEqual(state.actions, ["check", "check", "start", "check"]);
});
