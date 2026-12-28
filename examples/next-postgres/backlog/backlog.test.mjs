import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { buildReport } from "./backlog.mts";
import { backlogRoute } from "./handler.ts";

const origin = "https://support.example";
const review = { owner: "blue", id: "open-1", before: "2026-05-20" };
const input = { before: review.before };
const counts = { waiting: 2, urgent: 1, oldest: "2026-05-03" };

test("the cutoff excludes replied, closed and other accounts' tickets", async t => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  // Exercise the SELECT against ISO date strings. Only the date formatter is stubbed.
  db.function("to_char", (day, format) => {
    assert.equal(format, "YYYY-MM-DD");
    return day;
  });
  db.exec(`
    ATTACH ':memory:' AS public;
    CREATE TABLE public.support_tickets(owner, opened_on, priority, first_reply_on, closed_on);
    INSERT INTO public.support_tickets VALUES
      ('blue','2026-05-03','normal',NULL,NULL),
      ('blue','2026-05-12','urgent',NULL,NULL),
      ('blue','2026-05-20','urgent',NULL,NULL),
      ('blue','2026-02-12','urgent','2026-02-15',NULL),
      ('blue','2026-01-12','urgent',NULL,'2026-02-01'),
      ('red', '2026-01-10','urgent',NULL,NULL);
    PRAGMA query_only = ON;
  `);
  const reader = { async query(sql, [owner, before]) {
    return { rows: db.prepare(sql).all({ $1: owner, $2: before }) };
  } };
  const run = (owner, data = input) => buildReport(reader, { owner, input: data });
  assert.deepEqual({ ...await run("blue") }, counts);
  assert.deepEqual({ ...await run("green") }, { waiting: 0, urgent: 0, oldest: null });
  await assert.rejects(run("blue", { ...input, owner: "red" }));
  await assert.rejects(run("blue", { before: "2026-02-30" }));
});

test("after a lost POST, GET confirms the same input and projects only verified counts", async () => {
  let row, current = review, revokeOnRead = false;
  const calls = [];
  const pool = { async query(sql, [owner, id, data]) {
    assert.deepEqual([owner, id], [review.owner, review.id]);
    calls.push(sql.split(" ")[0]);
    if (sql.startsWith("INSERT")) {
      row = { input: data, status: "pending" };
      throw new Error("lost after commit");
    }
    if (revokeOnRead) current = null;
    return { rows: [row] };
  } };
  const route = backlogRoute(pool, origin, async () => current);
  async function run(method, status, from = origin) {
    const request = new Request(origin + "/api/backlog/open-1", { method, headers: { origin: from } });
    const response = await route(request, { params: Promise.resolve({ id: review.id }) });
    assert.equal(response.status, status);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    return response.json();
  }
  await run("POST", 403, "https://wrong.example");
  assert.deepEqual(await run("POST", 503), { status: "unknown" });
  assert.equal(row.input, JSON.stringify(input));
  assert.deepEqual(await run("GET", 200), { status: "pending" });
  row.status = "succeeded";
  row.result = JSON.stringify({ ...counts, internal: "private" });
  assert.deepEqual(await run("GET", 200), { status: "succeeded", ...counts });
  row.result = JSON.stringify({ ...counts, urgent: 9 });
  await run("GET", 503);
  current = { ...review, before: "2026-05-21" };
  await run("GET", 409);
  current = review;
  row.result = JSON.stringify(counts);
  revokeOnRead = true;
  await run("GET", 403);
  await run("GET", 403);
  assert.deepEqual(calls, ["INSERT", "SELECT", "SELECT", "SELECT", "SELECT", "SELECT"]);
});
