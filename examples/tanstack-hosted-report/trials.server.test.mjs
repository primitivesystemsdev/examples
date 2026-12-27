// Run beside trials.server.mjs with the same server SDK. No database or network.
import assert from "node:assert/strict";
import test from "node:test";
import { handleTrial } from "./trials.server.mjs";

const reportOrigin = "https://app.example";
const check = { id: "report-1", action: "check" };
const approve = { ...check, action: "approve", reviewSha256: "a".repeat(64) };

function request(data, origin = reportOrigin, type = "application/json") {
  return new Request(reportOrigin + "/api/report-trials", {
    method: "POST", headers: { origin, "content-type": type },
    body: typeof data === "string" ? data : JSON.stringify(data),
  });
}

test("reject invalid requests before looking up a session or using credit", async () => {
  const calls = [];
  const server = { reportOrigin, authorize: () => calls.push("auth"), query: () => calls.push("db") };
  for (const [req, code] of [
    [new Request(reportOrigin + "/api/report-trials"), 405],
    [request(check, "null"), 403], [request(approve, "https://other.example"), 403],
    [request(check, reportOrigin, "text/plain"), 415], [request(" ".repeat(513)), 413],
    [request({ ...check, id: "other/id" }), 400], [request({ ...check, owner: "other" }), 400],
    [request({ ...approve, reviewSha256: "A".repeat(64) }), 400],
    [request({ ...check, action: "approve" }), 400], [request({ ...approve, action: "check" }), 400],
    [request('{"id":"one","id":"two","action":"check"}'), 400],
  ]) {
    const response = await handleTrial(req, server);
    assert.equal(response.status, code);
    assert.equal(response.headers.get("cache-control"), "no-store");
    if (code === 405) assert.equal(response.headers.get("allow"), "POST");
    assert.deepEqual(await response.json(), { status: "unverified" });
  }
  assert.deepEqual(calls, []);
});

test("checking permission never grants approval or reveals the owner", async () => {
  const actions = [], reads = [];
  const server = {
    reportOrigin,
    async authorize(req, id, action) {
      actions.push([id, action]);
      return action === "check" ? { owner: "alice", apiKey: "unused" } : null;
    },
    async query(sql, args) {
      reads.push([sql.split(" ")[0], args]);
      return { rows: [] };
    },
  };
  for (const body of [check, approve]) {
    const response = await handleTrial(request(body), server);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.deepEqual(await response.json(), { status: "missing" });
  }
  assert.deepEqual(actions, [[check.id, "check"], [check.id, "approve"]]);
  assert.deepEqual(reads, [["SELECT", ["alice", check.id]]]);
});
