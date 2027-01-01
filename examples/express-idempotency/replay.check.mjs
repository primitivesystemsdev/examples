import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { copyFileSync, existsSync, mkdtempSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { MemoryStore } from "express-idempotency-middleware";

test("a lost HTTP commit reply and an expired key leave one invoice per owner", async t => {
  const dir = mkdtempSync(join(import.meta.dirname, ".replay-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cli = fileURLToPath(import.meta.resolve("@primitivesystemsdev/first-worker/examples/first-worker.mjs"));
  const run = (args, input) => execFileSync(process.execPath, args, {
    cwd: dir, input, encoding: "utf8", timeout: 15000, env: {},
  });
  run([cli, "--init", "--example", "--separate-state"]);
  const entry = join(dir, "reports.mts");
  copyFileSync(new URL("./reports.mts", import.meta.url), entry);
  const { reports, jobKey } = await import(pathToFileURL(entry).href);
  const worker = (...args) => JSON.parse(run(["invoice-worker/first-job/worker.mjs", ...args]));

  // An approved revision in the app database and a server-side test session.
  const original = Buffer.from("[50,75,125]");
  const changed = Buffer.from("[50,75,126]");
  let record = { tenant: "north", owner: "a", approvedBy: "billing", input: original };
  const lookup = async (_req, id) => id === "november" ? record : null;
  const store = new MemoryStore();
  const commit = store.commit.bind(store);
  store.commit = async (...args) => {
    await commit(...args);
    store.commit = commit;
    throw new Error("Lost the first store reply");
  };

  const server = reports(lookup, store).listen(0, "127.0.0.1");
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port + "/reports/november";
  async function call(method, code, key = "attempt-1") {
    const reply = await fetch(url, {
      method, headers: method === "POST" ? { "Idempotency-Key": key } : {}, signal: AbortSignal.timeout(15000),
    });
    assert.equal(reply.status, code);
    const body = await reply.text();
    return { headers: reply.headers, body };
  }

  const queue = join(dir, "invoice-worker/first-job/state/requests.sqlite");
  assert.deepEqual(worker("prepare-state"), { status: "prepared" });
  await call("GET", 503);
  assert.deepEqual(worker("summary"), { pending: 0, completed: 0 });
  const lost = await call("POST", 503);
  assert.equal(JSON.parse(lost.body).error.code, "idempotency_result_unknown");
  assert.deepEqual(JSON.parse((await call("GET", 202)).body), { status: "pending" });

  // A separate, trusted process finishes exactly this approved revision.
  const key = jobKey("north", "a", "november");
  run(["invoice-worker/first-job/worker.mjs", "work-checked", key], original);
  const cached = await call("POST", 202);
  assert.equal(cached.headers.get("idempotency-status"), "cached");
  assert.equal(cached.headers.get("location"), "/reports/november");
  assert.deepEqual(JSON.parse(cached.body), { statusUrl: "/reports/november" });
  assert.deepEqual(JSON.parse((await call("GET", 200)).body),
    { status: "succeeded", result: { count: 3, total: 250 } });

  record.approvedBy = "";
  await call("POST", 404);
  await call("GET", 404);
  record.approvedBy = "billing";
  record.input = changed;
  await call("POST", 409); // Same HTTP key, different approved bytes.
  await call("GET", 409);
  await call("POST", 409, "different-http-key"); // Still the same durable job.
  record.input = original;

  // Expire the middleware's 24-hour MemoryStore entry without a wait.
  const tomorrow = Date.now() + 86_401_000;
  const clock = t.mock.method(Date, "now", () => tomorrow);
  const afterExpiry = await call("POST", 202);
  assert.equal(afterExpiry.headers.get("idempotency-status"), "created");
  assert.deepEqual(worker("summary"), { pending: 0, completed: 1 });

  record = { ...record, owner: "b", input: changed };
  await call("GET", 503);
  const other = await call("POST", 202);
  assert.equal(other.headers.get("idempotency-status"), "created");
  assert.deepEqual(worker("pending"), { ids: [jobKey("north", "b", "november")], more: false });
  assert.deepEqual(worker("summary"), { pending: 1, completed: 1 });

  // A cache hit cannot prove the original volume is still present.
  renameSync(queue, queue + ".backup");
  await call("GET", 503);
  await call("POST", 503, "another-http-key");
  assert.equal(existsSync(queue), false);
  renameSync(queue + ".backup", queue);
  clock.mock.restore();
  assert.deepEqual(worker("summary"), { pending: 1, completed: 1 });
});
