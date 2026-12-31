import assert from "node:assert/strict";
import test from "node:test";
import { nextStatementDownload } from "./next-download.mjs";

const account = "AC-00102";
const revision = "r1";
const context = { params: Promise.resolve({ account, revision }) };
const session = { accountId: account, viewerId: "reader", sessionId: "session" };
const url = "https://app.example/portal/api/statements/AC-00102/r1/pdf";

test("the mounted GET keeps the original request and returns the private response untouched", async () => {
  const request = new Request(url);
  const visits = [];
  const keys = [];
  const pdf = new Response("synthetic bytes", { headers: {
    "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="statements.pdf"',
  } });
  const get = nextStatementDownload({
    client: { query(_sql, args) {
      keys.push(args);
      return { rows: [{ page: 1, page_count: 1, allowed: true, code: "WHX-001" }] };
    } },
    readSession(original) { visits.push(original); return session; },
    async statementResponse(method, load, target) {
      assert.equal(method, "GET");
      assert.deepEqual(target, { account, revision });
      if (!await load() || !await load()) return new Response(null, { status: 404 });
      return pdf;
    },
  });
  const result = await get(request, context);
  assert.equal(result, pdf);
  assert.equal(result.bodyUsed, false);
  assert.equal(result.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(keys, Array(2).fill(["reader", account, revision]));
  assert.equal(visits.length, 3);
  assert.ok(visits.every(original => original === request));
});

test("no submission, cross-account lookup or download after a session change", async () => {
  let current = { ...session, accountId: "AC-00001" };
  let lookups = 0;
  const get = nextStatementDownload({
    readSession: () => current,
    async statementResponse(_method, load) {
      lookups++;
      current = null;
      return new Response(null, { status: await load() ? 200 : 404 });
    },
  });
  const post = new Request(url, { method: "POST", body: "unused" });
  assert.equal((await get(post, context)).status, 405);
  assert.equal(post.bodyUsed, false);
  assert.equal((await get(new Request(url), context)).status, 404);
  assert.equal(lookups, 0);
  current = session;
  const denied = await get(new Request(url), context);
  assert.equal(lookups, 1);
  assert.equal(denied.status, 404);
  assert.equal(denied.body, null);
  assert.equal(denied.headers.get("cache-control"), "private, no-store");
});
