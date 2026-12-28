import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

test("a late approval changes only a new, successful November snapshot", async t => {
  const cwd = mkdtempSync(join(tmpdir(), "orders-"));
  const history = join(cwd, "history.sqlite");
  let db = new DatabaseSync(history);
  t.after(() => {
    if (db.isOpen) db.close();
    rmSync(cwd, { recursive: true, force: true });
  });
  copyFileSync(new URL("orders.mts", import.meta.url), join(cwd, "orders.mts"));
  const source = JSON.parse(readFileSync(new URL("november.json", import.meta.url)));
  const run = (args, input) => execFileSync(process.execPath, args, {
    cwd, input, stdio: "pipe", timeout: 10_000,
  });
  run([fileURLToPath(new URL("../first-worker.mjs", import.meta.url)), "--init", "--from", "./orders.mts#compareOrders"]);
  const { requestJobChecked, readJobStatusChecked, readJobResult } =
    await import(pathToFileURL(join(cwd, "first-job/client.mjs")));

  // One shop and one period. The app keeps its own history beside the queue.
  db.exec("CREATE TABLE reports (id TEXT PRIMARY KEY, cutoff TEXT NOT NULL UNIQUE, input BLOB NOT NULL, cents INTEGER) STRICT");
  const input = id => db.prepare("SELECT input FROM reports WHERE id = ?").get(id).input;
  const latest = () => db.prepare(
    "SELECT cutoff, cents FROM reports WHERE cents IS NOT NULL ORDER BY cutoff DESC LIMIT 1"
  ).get();
  const work = id => run(["first-job/worker.mjs", "work-checked", id], input(id));

  async function save(id, cutoff) {
    const bytes = Buffer.from(JSON.stringify(source));
    db.prepare("INSERT INTO reports (id, cutoff, input) VALUES (?, ?, ?)").run(id, cutoff, bytes);
    await requestJobChecked(id, bytes); // Deliberately discard the reply.
  }

  async function recover(id) {
    const match = await readJobStatusChecked(id, input(id));
    if (!match.ok) return match.outcome;
    if (match.receipt.status !== "succeeded") return match.receipt.status;
    const result = await readJobResult(match.receipt);
    if (!result.ok) return result.outcome;
    assert.ok(Number.isSafeInteger(result.value.cents));
    db.prepare("UPDATE reports SET cents = ? WHERE id = ? AND cents IS NULL").run(result.value.cents, id);
    return "succeeded";
  }

  await save("nov-1", "2026-12-01T00:00:00Z");
  const late = source.orders.find(order => order.day === "2026-11-04");
  late.approved = true;
  db.close();
  db = new DatabaseSync(history);
  const changed = await readJobStatusChecked("nov-1", Buffer.from(JSON.stringify(source)));
  assert.deepEqual(changed, { ok: false, outcome: "conflict" });
  assert.equal(await recover("nov-1"), "pending");
  work("nov-1");
  assert.equal(await recover("nov-1"), "succeeded");
  assert.equal(latest().cents, 1250);

  late.cents = -1; // Bad import. The calculation rejects it and leaves this job pending.
  await save("nov-2", "2026-12-01T01:00:00Z");
  assert.throws(() => work("nov-2"), /Request nov-2 did not finish/);
  assert.equal(await recover("nov-2"), "pending");
  assert.equal(latest().cutoff, "2026-12-01T00:00:00Z");
  assert.equal(latest().cents, 1250);

  late.cents = 5000;
  await save("nov-3", "2026-12-01T02:00:00Z");
  work("nov-3");
  assert.equal(await recover("nov-3"), "succeeded");
  assert.equal(await recover("nov-1"), "succeeded"); // An old reply arrives last.
  assert.equal(latest().cutoff, "2026-12-01T02:00:00Z");
  assert.equal(latest().cents, 6250);
  assert.deepEqual(JSON.parse(run(["first-job/worker.mjs", "summary"])), { pending: 1, completed: 2 });
});
