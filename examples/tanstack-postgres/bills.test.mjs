import assert from "node:assert/strict";
import { test } from "node:test";
import { checkBills, startBills } from "./bills.ts";

const origin = "https://app.example.com";
const checkPath = "/api/bills/due-1";
const startPath = `${checkPath}/start`;
const input = '{"before":"2026-12-01"}';

function setup({ loseReply = false } = {}) {
  const rows = [];
  const calls = [];
  const checks = [];
  // Both users have a statement with the same ID.
  const statements = {
    alice: { id: "due-1", owner: "alice", before: "2026-12-01" },
    bob: { id: "due-1", owner: "bob", before: "2026-12-01" },
  };
  const pool = {
    async query(sql, [owner, id, body]) {
      const verb = sql.split(" ")[0];
      calls.push([verb, owner, id]);
      if (verb === "INSERT") {
        rows.push({ owner, id, input: body, status: "pending" });
        if (loseReply) throw new Error("lost reply after saving private billing data");
        return { rows: [{ status: "pending" }] };
      }
      return { rows: rows.filter((row) => row.owner === owner && row.id === id) };
    },
  };
  const access = {
    pool,
    origin,
    async authorize(request, id, action) {
      checks.push([id, action]);
      const statement = statements[request.headers.get("cookie")];
      return statement?.id === id ? statement : null;
    },
  };
  return { access, statements, rows, calls, checks };
}

function request(method, path, { user = "alice", headers = {}, ...init } = {}) {
  return new Request(origin + path, {
    method,
    headers: { cookie: user, ...(method === "POST" && { origin }), ...headers },
    ...init,
  });
}
const start = (access, options) => startBills(request("POST", startPath, options), access);
const check = (access, options) => checkBills(request("GET", checkPath, options), access);

async function expectReply(pending, status, body) {
  const response = await pending;
  assert.deepEqual([response.status, await response.json()], [status, body]);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.match(response.headers.get("content-type"), /^application\/json/);
  return response;
}

test("after a lost first reply, checking finds the saved request without another INSERT", async () => {
  const { access, rows, calls } = setup({ loseReply: true });
  await expectReply(start(access), 503, { status: "unknown" });
  await expectReply(check(access), 202, { status: "pending" });
  assert.equal(rows[0].input, input);

  Object.assign(rows[0], { status: "succeeded", result: '{"overdue":2,"private":"hidden"}' });
  await expectReply(check(access), 200, { status: "succeeded", overdue: 2 });
  assert.deepEqual(calls, [
    ["INSERT", "alice", "due-1"], ["SELECT", "alice", "due-1"], ["SELECT", "alice", "due-1"],
  ]);
});

test("checking a missing request never starts it", async () => {
  const { access, calls } = setup();
  await expectReply(check(access), 404, { status: "missing" });
  assert.deepEqual(calls, [["SELECT", "alice", "due-1"]]);
});

test("a second user with the same statement ID cannot see the first user's request", async () => {
  const { access, calls } = setup();
  await expectReply(start(access), 202, { status: "pending" });
  calls.length = 0;
  await expectReply(check(access, { user: "bob" }), 404, { status: "missing" });
  assert.deepEqual(calls, [["SELECT", "bob", "due-1"]]);

  await expectReply(check(access, { user: "mallory" }), 403, { status: "denied" });
  assert.equal(calls.length, 1);
});

test("a check must match the exact saved cutoff", async () => {
  const { access, statements, rows } = setup();
  await start(access);
  assert.equal(rows[0].input, input);
  statements.alice = { ...statements.alice, before: "2026-12-02" };
  await expectReply(check(access), 409, { status: "conflict" });
  assert.equal(rows.length, 1);
});

test("losing access during a start hides the answer but keeps the saved request", async () => {
  const { access, rows, checks } = setup();
  const { authorize } = access;
  access.authorize = async (...args) => {
    const statement = await authorize(...args);
    return args[2] === "start" ? statement : null;
  };
  await expectReply(start(access), 403, { status: "denied" });
  assert.deepEqual(checks, [["due-1", "start"], ["due-1", "check"]]);

  access.authorize = authorize;
  await expectReply(check(access), 202, { status: "pending" });
  assert.equal(rows.length, 1);
});

test("an account change during a check withholds the count", async () => {
  const { access, statements, rows } = setup();
  rows.push({ owner: "alice", id: "due-1", input, status: "succeeded", result: '{"overdue":2}' });
  let reads = 0;
  access.authorize = async () => (reads++ === 0 ? statements.alice : statements.bob);
  await expectReply(check(access), 403, { status: "denied" });
  assert.equal(reads, 2);
});

test("read permission alone cannot start work", async () => {
  const { access, statements, calls } = setup();
  access.authorize = async (_request, _id, action) => (action === "check" ? statements.alice : null);
  await expectReply(start(access), 403, { status: "denied" });
  assert.deepEqual(calls, []);
});

test("invalid requests stop before authorization and the queue", async () => {
  const { access, calls, checks } = setup();
  const other = { headers: { origin: "https://other.example.com" } };
  const noOrigin = new Request(origin + startPath, { method: "POST", headers: { cookie: "alice" } });

  for (const [handler, req, status, body] of [
    [startBills, request("GET", startPath), 405, { error: "method_not_allowed" }],
    [checkBills, request("POST", checkPath), 405, { error: "method_not_allowed" }],
    [checkBills, request("HEAD", checkPath), 405, { error: "method_not_allowed" }],
    [startBills, request("POST", checkPath), 404, { error: "not_found" }],
    [checkBills, request("GET", startPath), 404, { error: "not_found" }],
    [checkBills, request("GET", `${checkPath}/`), 404, { error: "not_found" }],
    [startBills, request("POST", "/api/bills/due%2D1/start"), 403, { status: "denied" }],
    [checkBills, request("GET", `/api/bills/${"a".repeat(65)}`), 403, { status: "denied" }],
    [startBills, request("POST", `${startPath}?owner=bob`), 400, { error: "query_not_allowed" }],
    [checkBills, request("GET", `${checkPath}?`), 400, { error: "query_not_allowed" }],
    [startBills, noOrigin, 403, { error: "origin_not_allowed" }],
    [startBills, request("POST", startPath, other), 403, { error: "origin_not_allowed" }],
    [checkBills, request("GET", checkPath, other), 403, { error: "origin_not_allowed" }],
    [startBills, request("POST", startPath, { headers: { "content-length": "-0" } }), 400, { error: "body_not_allowed" }],
    [startBills, request("POST", startPath, { body: '{"owner":"bob"}' }), 400, { error: "body_not_allowed" }],
    [checkBills, request("GET", checkPath, { headers: { "content-length": "2" } }), 400, { error: "body_not_allowed" }],
  ]) {
    const response = await expectReply(handler(req, access), status, body);
    assert.ok(!req.body?.locked);
    if (status === 405) assert.equal(response.headers.get("allow"), handler === startBills ? "POST" : "GET");
  }
  assert.deepEqual([calls, checks], [[], []]);
});

test("an empty POST returns the read-only receipt URL", async () => {
  const { access } = setup();
  const response = await expectReply(start(access, { body: "" }), 202, { status: "pending" });
  assert.equal(response.headers.get("location"), checkPath);
  const pending = await expectReply(check(access), 202, { status: "pending" });
  assert.equal(pending.headers.get("location"), null);
});

test("a missing or non-canonical configured origin fails closed", async () => {
  const { access, calls } = setup();
  for (const configured of [undefined, "", "null", `${origin}/`, "https://APP.example.com", "ftp://app.example.com"]) {
    await expectReply(
      start({ ...access, origin: configured }, { headers: { origin: String(configured) } }),
      500, { error: "invalid_origin_config" },
    );
  }
  assert.deepEqual(calls, []);
});
