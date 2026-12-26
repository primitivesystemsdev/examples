// Send the skill's own JSON request through the real handler. No database needed.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { handleReportRequest } from "../postgres-worker/route.mjs";

const guide = await readFile(new URL("../../skills/first-postgres-worker/SKILL.md", import.meta.url), "utf8");
const fences = [...guide.matchAll(/^```json\r?\n([\s\S]*?)^```/gm)];
assert.equal(fences.length, 1, "The guide needs exactly one JSON request.");
const body = fences[0][1];
const job = JSON.parse(body);
const saved = "/reports/" + job.id;
const confirm = "/reports/requests/confirm";

// Commit an insert before optionally losing the database reply.
function fakePool({ loseSaveReply = false } = {}) {
  const jobs = new Map();
  const calls = [];
  return {
    jobs,
    calls,
    async query(sql, [owner, id, input]) {
      const verb = sql.trim().split(/\s/, 1)[0];
      const key = JSON.stringify([owner, id]);
      calls.push(verb);
      if (verb === "SELECT") return { rows: jobs.has(key) ? [{ ...jobs.get(key) }] : [] };
      assert.equal(verb, "INSERT");
      if (jobs.has(key)) return { rows: [] };
      jobs.set(key, { input, status: "pending", result: null });
      if (loseSaveReply) throw new Error("connection lost after commit");
      return { rows: [{ status: "pending" }] };
    },
  };
}

function send(pool, path, { owner = "demo-alice", text } = {}) {
  const init = text === undefined ? {} : {
    method: "POST", headers: { "content-type": "application/json" }, body: text,
  };
  return handleReportRequest(new Request("https://app.example" + path, init), owner, pool);
}

async function expect(response, code, status) {
  const reply = await response;
  assert.equal(reply.status, code);
  assert.deepEqual(await reply.json(), { status });
  return reply;
}

for (const loseSaveReply of [false, true]) {
  const lost = loseSaveReply ? "database" : "HTTP";
  test(`confirm finds a committed save after a lost ${lost} reply`, async () => {
    const pool = fakePool({ loseSaveReply });
    const reply = await send(pool, "/reports", { text: body });
    // The caller never sees a 202. A lost database reply becomes a 503.
    assert.equal(reply.status, loseSaveReply ? 503 : 202);
    assert.equal(pool.jobs.size, 1);

    pool.calls.length = 0;
    const found = await expect(send(pool, confirm, { text: body }), 202, "pending");
    assert.equal(found.headers.get("location"), saved);
    await expect(send(pool, saved), 202, "pending");
    assert.deepEqual(pool.calls, ["SELECT", "SELECT"]);
    assert.equal(pool.jobs.size, 1);
  });
}

test("confirm does not save a missing request", async () => {
  const pool = fakePool();
  await expect(send(pool, confirm, { text: body }), 404, "missing");
  assert.deepEqual(pool.calls, ["SELECT"]);
  assert.equal(pool.jobs.size, 0);
});

test("confirm rejects changed input and hides the job from another owner", async () => {
  const pool = fakePool();
  await expect(send(pool, "/reports", { text: body }), 202, "pending");
  const before = structuredClone(pool.jobs);
  pool.calls.length = 0;

  const month = job.input.month === "2026-12" ? "2026-11" : "2026-12";
  const changed = JSON.stringify({ ...job, input: { ...job.input, month } });
  await expect(send(pool, confirm, { text: changed }), 409, "conflict");
  await expect(send(pool, confirm, { owner: "demo-bob", text: body }), 404, "missing");
  await expect(send(pool, saved, { owner: "demo-bob" }), 404, "missing");

  assert.deepEqual(pool.calls, ["SELECT", "SELECT", "SELECT"]);
  assert.deepEqual(pool.jobs, before);
});
