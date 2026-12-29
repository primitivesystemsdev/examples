import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { resultStatus } from "./status.mjs";

const ticket = "approval-17";
const summary = { status: "succeeded", rows: 100_000, bytes: 2_377_880, sha256: "a".repeat(64) };

async function read(GET, id = ticket) {
  const request = new Request("https://app.invalid/api/exports/" + id + "?owner=alice");
  const response = await GET(request, { params: Promise.resolve({ ticket: id }) });
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  return [response.status, await response.json()];
}

test("a new handler can read a completed ticket only for its current approved owner", async t => {
  const dir = mkdtempSync(join(tmpdir(), "report-status-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "app.sqlite");
  const update = (sql, ...params) => {
    const db = new DatabaseSync(file);
    try { db.prepare(sql).run(...params); } finally { db.close(); }
  };
  update("CREATE TABLE reports (ticket TEXT PRIMARY KEY, owner TEXT, approvedOwner TEXT, summary TEXT)");
  update("INSERT INTO reports VALUES (?, ?, ?, NULL)", ticket, "alice", "alice");
  const store = {
    readForOwner(id, owner) {
      const db = new DatabaseSync(file, { readOnly: true });
      try {
        const row = db.prepare(`SELECT ticket, owner, approvedOwner, summary FROM reports
          WHERE ticket = ? AND owner = ? AND owner = approvedOwner`).get(id, owner);
        return row && { ...row, summary: row.summary === null ? null : JSON.parse(row.summary) };
      } finally { db.close(); }
    },
  };
  let viewer = "alice";
  const reopen = () => resultStatus({ currentUserId: async () => viewer, store });
  const GET = reopen();
  assert.deepEqual(await read(GET), [202, { status: "awaiting_verification" }]);
  viewer = null;
  assert.deepEqual(await read(GET), [401, { error: "sign_in" }]);
  viewer = "alice";

  // Stand in for the callback's committed summary, then reopen from disk.
  update("UPDATE reports SET summary = ?", JSON.stringify({ ...summary, internal: "private" }));
  const restarted = reopen();
  assert.deepEqual(await read(restarted), [200, summary]);
  const missing = [404, { error: "not_found" }];
  assert.deepEqual(await read(restarted, "missing"), missing);
  viewer = "bob";
  assert.deepEqual(await read(restarted), missing);
  update("UPDATE reports SET owner = 'bob'");
  assert.deepEqual(await read(restarted), missing);
  viewer = "alice";
  assert.deepEqual(await read(restarted), missing);
});

test("failed lookups and invalid summaries never report a successful or pending job", async () => {
  const row = { ticket, owner: "alice", approvedOwner: "alice", summary };
  const get = readForOwner => read(resultStatus({ currentUserId: () => "alice", store: { readForOwner } }));
  const unavailable = [503, { error: "status_unavailable" }];
  assert.deepEqual(await get(() => { throw Error("private"); }), unavailable);
  assert.deepEqual(await get(() => ({ ...row, summary: {} })), unavailable);
  assert.deepEqual(await get(() => ({ ...row, ticket: "another" })), [404, { error: "not_found" }]);
});
