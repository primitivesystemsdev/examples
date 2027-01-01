// Exercises the adapter with { request, params } objects. It does not start SolidStart.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

test("the adapter ties one event to one user's approved report", async t => {
  const cwd = mkdtempSync(join(tmpdir(), "solidstart report "));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, "src"));
  copyFileSync(new URL("approved-report.mjs", import.meta.url), join(cwd, "approved-report.mjs"));
  for (const file of ["report-route.mjs", "src/report.ts"]) {
    copyFileSync(new URL(`../${file}`, import.meta.url), join(cwd, file));
  }

  function run(args, input) {
    const child = spawnSync(process.execPath, args, {
      cwd, input, env: { TEMP: cwd, TMPDIR: cwd }, encoding: "utf8", timeout: 10_000,
    });
    assert.ifError(child.error);
    assert.equal(child.status, 0, child.stderr);
    return child.stdout;
  }

  const cli = fileURLToPath(new URL("../../first-worker.mjs", import.meta.url));
  run([cli, "--init", "--from", "./src/report.ts#buildReport"]);
  const { createApprovedReport } = await import(pathToFileURL(join(cwd, "approved-report.mjs")).href);
  assert.throws(() => createApprovedReport(), TypeError);

  const worker = "first-job/worker.mjs";
  const sample = readFileSync(new URL("../sample.json", import.meta.url));
  const edit = changes => Buffer.from(JSON.stringify({ ...JSON.parse(sample), ...changes }));
  const approve = (key, input) => ({
    reportId: "weekly", key, input,
    downloadUrl: "https://files.example/private-download", token: "private-token",
  });
  // Both users have a report called "weekly", each with its own key and input.
  const approvals = {
    alice: approve("approval-a1", sample),
    bob: approve("approval-b1", edit({ region: "Oslo", budgetMs: 300 })),
  };
  const sessions = new Map([["session=alice-cookie", "alice"], ["session=bob-cookie", "bob"]]);

  async function lookup({ request, params }, action) {
    const user = sessions.get(request.headers.get("cookie"));
    if (!user) return null;
    if (action === "save" && request.headers.get("x-csrf-token") !== `csrf-${user}`) return null;
    const approval = approvals[user];
    return approval.reportId === params.id ? approval : null;
  }

  // Build a new handler each time, as a restarted app would. change edits what lookup returns.
  async function send(method, options = {}) {
    const { user = "alice", id = "weekly", csrf = `csrf-${user}`, change = found => found } = options;
    // Every request claims to be Bob. Only the session decides.
    const request = new Request(`http://localhost/api/reports/${id}?owner=bob`, {
      method,
      headers: { cookie: `session=${user}-cookie`, "x-csrf-token": csrf, "x-owner": "bob" },
    });
    const event = { request, params: { id } };
    const calls = [];
    const response = await createApprovedReport(async (received, action) => {
      calls.push({ received, request: received.request, action });
      return change(await lookup(received, action), calls.length);
    })(event);
    assert.ok(calls.every(call => call.received === event && call.request === request));
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    return {
      status: response.status,
      body: await response.json(),
      actions: calls.map(call => call.action),
    };
  }

  function checkCounts(expected) {
    const { pending, completed } = JSON.parse(run([worker, "summary"]));
    assert.deepEqual({ pending, completed }, expected);
  }

  function work({ key, input }) {
    const peek = bytes => JSON.parse(run([worker, "confirm", key], bytes));
    const changed = Buffer.concat([input, Buffer.from(" ")]);
    assert.deepEqual(peek(changed), { id: key, status: "conflict" });
    assert.equal(peek(input).status, "pending");
    const limit = ["darwin", "linux"].includes(process.platform) ? ["--timeout-ms", "120000"] : [];
    const receipt = JSON.parse(run([worker, "work-checked", key, ...limit], input));
    assert.equal(receipt.id, key);
    assert.equal(receipt.status, "succeeded");
  }

  const files = () => readdirSync(cwd, { recursive: true }).sort();
  const before = files();
  const otherReport = found => ({ ...found, reportId: "monthly" });
  for (const method of ["GET", "POST"]) {
    assert.equal((await send(method, { user: "mallory" })).status, 404);
    assert.equal((await send(method, { id: "monthly" })).status, 404);
    assert.equal((await send(method, { change: otherReport })).status, 404);
    const missing = await send(method, { id: "" });
    assert.equal(missing.status, 404);
    assert.deepEqual(missing.actions, [], "a missing ID must not reach lookup");
  }
  assert.equal((await send("POST", { csrf: "wrong" })).status, 404);
  assert.deepEqual(files(), before, "a refused request must not create a queue");

  await send("POST"); // Lose this reply and its receipt, then recover with one GET.
  const recovered = await send("GET");
  assert.equal(recovered.status, 202);
  assert.equal(recovered.body.status, "pending");
  assert.deepEqual(recovered.actions, ["read"]);
  checkCounts({ pending: 1, completed: 0 });

  // The same report ID under another user is a separate job.
  assert.equal((await send("POST", { user: "bob" })).status, 202);
  checkCounts({ pending: 2, completed: 0 });

  work(approvals.alice);
  const alice = await send("GET");
  assert.equal(alice.status, 200);
  assert.deepEqual(alice.body.result, { region: "São Paulo", requests: 20, p95Ms: 260, overBudget: 2 });
  assert.deepEqual(alice.actions, ["read", "read"]);
  assert.equal((await send("GET", { user: "bob" })).status, 202);

  work(approvals.bob);
  const bob = await send("GET", { user: "bob" });
  assert.equal(bob.status, 200);
  assert.deepEqual(bob.body.result, { region: "Oslo", requests: 20, p95Ms: 260, overBudget: 1 });

  const repeated = await send("POST");
  assert.equal(repeated.status, 200);
  assert.deepEqual(repeated.body, alice.body);
  assert.deepEqual(repeated.actions, ["save", "read"]);

  // The key is already tied to its first input.
  const changed = found => ({ ...found, input: edit({ budgetMs: 300 }) });
  assert.equal((await send("GET", { change: changed })).status, 409);

  // Approve the first check, then change the answer on the final one.
  const finalChecks = [
    ["revoked", () => null, 404],
    ["other report", otherReport, 404],
    ["changed input", changed, 503],
    ["new revision", found => ({ ...found, key: "approval-a2" }), 503],
    ["other user", () => approvals.bob, 503],
  ];
  for (const method of ["GET", "POST"]) {
    for (const [name, later, status] of finalChecks) {
      const reply = await send(method, { change: (found, call) => call > 1 ? later(found) : found });
      assert.equal(reply.actions.length, 2, name);
      assert.equal(reply.status, status, name);
      assert.equal(reply.body.result, undefined, name);
    }
  }
  checkCounts({ pending: 0, completed: 2 });

  // Only the key and input reach the queue.
  const stored = Buffer.concat(files().map(file => join(cwd, file))
    .filter(path => statSync(path).isFile()).map(path => readFileSync(path)));
  assert.ok(stored.includes("approval-a1"), "the scan must cover the saved queue");
  for (const secret of ["private-download", "private-token", "alice-cookie", "csrf-alice"]) {
    assert.ok(!stored.includes(secret), secret);
  }
});
