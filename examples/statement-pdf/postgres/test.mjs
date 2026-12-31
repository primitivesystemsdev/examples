import assert from "node:assert/strict";
import test from "node:test";
import { postgresStatementLoader } from "./load.mjs";
import { postgresStatementRoute } from "./route.mjs";

const origin = "https://billing.example";
const url = origin + "/statements/AC-00102/r1";
const session = { sessionId: "session", viewerId: "reader", accountId: "AC-00102" };
const access = { account: session.accountId, revision: "r1", viewerId: session.viewerId };

function pages() {
  return ["WHX-002", "WHX-001"].map((code, i) => ({
    code, received: 10, picked: 9, returns: 0, month: "2026-11",
    page_count: 2, page: i + 1, allowed: true,
  }));
}

test("the loader needs every approved page in order with current access", async () => {
  const client = { async query() { return { rows: pages() }; } };
  const load = postgresStatementLoader(client, access);
  assert.deepEqual((await load()).sites.map(site => site.code), ["WHX-002", "WHX-001"]);
  const [first, last] = pages();
  for (const rows of [
    [], [first], [last], [first, first], [last, first],
    [first, { ...last, allowed: false }], [{ ...first, allowed: "false" }, last],
  ]) {
    client.query = async () => ({ rows });
    assert.equal(await load(), null);
  }
  client.query = async () => { throw new Error("Read unavailable"); };
  await assert.rejects(load(), /Read unavailable/);
  for (const revision of ["", undefined, "r1\0"]) {
    assert.equal(await postgresStatementLoader(client, { ...access, revision })(), null);
  }
});

test("a changed session, account or rejected approval never reaches the queue", async () => {
  let calls = 0;
  for (const [method, current, from, permission, expected] of [
    ["GET", null, origin, false, 401],
    ["GET", { ...session, accountId: "AC-00002" }, origin, true, 404],
    ["POST", session, "https://other.example", true, 403],
    ["POST", session, origin, false, 403],
    ["POST", session, origin, "yes", 403],
    ["DELETE", session, origin, true, 405],
  ]) {
    const handle = postgresStatementRoute({
      origin, readSession: async () => current, canSubmit: async () => permission,
      statementResponse: async () => { calls++; return new Response(); },
    });
    const reply = await handle(new Request(url, { method, headers: { origin: from } }));
    assert.equal(reply.status, expected);
    assert.equal(reply.body, null);
    assert.equal(reply.headers.get("cache-control"), "private, no-store");
  }
  assert.equal(calls, 0);
});

test("check the current session and all site grants again before releasing the PDF", async () => {
  for (const revoke of ["sessionId", "accountId", "viewerId", "site", "database"]) {
    let user = session;
    let rows = pages();
    let reads = 0;
    const handle = postgresStatementRoute({
      origin, readSession: async () => user,
      client: { async query(sql, values) {
        reads++;
        assert.deepEqual(values, ["reader", "AC-00102", "r1"]);
        if (rows === null) throw new Error("Read unavailable");
        return { rows };
      } },
      statementResponse: async (method, load) => {
        assert.equal(method, "GET");
        assert.equal((await load()).sites.length, 2);
        if (revoke === "site") rows[1].allowed = false;
        else if (revoke === "database") rows = null;
        else user = { ...session, [revoke]: "changed" };
        return await load() ? new Response("unexpected PDF") : new Response(null, { status: 404 });
      },
    });
    const reply = await handle(new Request(url));
    assert.equal(reply.status, revoke === "database" ? 503 : 404);
    assert.equal(reply.body, null);
    assert.equal(reads, ["site", "database"].includes(revoke) ? 2 : 1);
  }
});
