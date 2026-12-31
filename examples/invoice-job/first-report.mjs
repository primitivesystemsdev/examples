// All requests and both queues belong to disposable apps.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
if (args.length && (args.length !== 1 || args[0] !== "--installed")) {
  throw new Error("Usage: node first-report.mjs [--installed]");
}
let generator = join(import.meta.dirname, "../first-worker.mjs");
if (args.length) {
  const pkg = join(import.meta.dirname, "node_modules/@primitivesystemsdev/first-worker");
  const manifest = JSON.parse(readFileSync(join(pkg, "package.json"), "utf8"));
  if (manifest.name !== "@primitivesystemsdev/first-worker" || manifest.version !== "0.82.0") {
    throw new Error("Use a separate folder with @primitivesystemsdev/first-worker@0.82.0.");
  }
  generator = join(pkg, "examples/first-worker.mjs");
}
console.log("Offline demo with synthetic invoices and temporary SQLite queues. No live HTTP requests.");
const root = mkdtempSync(join(tmpdir(), "first-report-"));

// One HTTP handler per process. The owner stands in for a server-side session.
const handler = `
  import { handleInvoiceRequest } from "./route.mjs";
  const [owner, path, cents] = JSON.parse(process.argv[1]);
  const request = new Request("https://shop.invalid" + path, cents ? {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: "november", cents }),
  } : undefined);
  const response = await handleInvoiceRequest(request, owner);
  console.log(JSON.stringify({
    code: response.status, body: await response.json(),
    cache: response.headers.get("cache-control"), location: response.headers.get("location"),
  }));
`;

function newApp() {
  const cwd = mkdtempSync(join(root, "shop-"));
  const app = join(cwd, "invoice-worker");
  const options = { encoding: "utf8", timeout: 15_000, cwd };
  execFileSync(process.execPath, [generator, "--init", "--example", "--separate-state"], options);
  const entry = join(app, "report.mts");
  const queue = join(app, "first-job/state/requests.sqlite");
  const run = (args, stdout = "pipe") => execFileSync(process.execPath, args, {
    ...options, cwd: app, stdio: ["ignore", stdout, "pipe"],
  });
  const worker = action => JSON.parse(run(["first-job/worker.mjs", action]));
  assert.equal(worker("prepare-state").status, "prepared");

  function counts(pending, completed) {
    const actual = worker("summary");
    assert.deepEqual(actual, { pending, completed });
    console.log("Queue", actual);
  }

  function request(owner, path, cents, code, body, location = null) {
    const args = ["--input-type=module", "-e", handler, JSON.stringify([owner, path, cents])];
    if (code === "drop") {
      run(args, "ignore"); // Nothing from the response reaches the caller.
      console.log(owner, path, "reply discarded");
      return;
    }
    const reply = JSON.parse(run(args));
    assert.deepEqual(reply, { code, body, cache: "no-store", location });
    console.log(owner, path, reply.code, reply.body);
    return reply.body;
  }
  return { entry, queue, worker, counts, request };
}

try {
  const { entry, queue, worker, counts, request } = newApp();
  const { buildReport } = await import(pathToFileURL(entry));
  const alice = [50, 75, 125];
  const bob = [7];
  const done = cents => ({ status: "succeeded", result: buildReport(cents) });
  assert.deepEqual(buildReport(alice), { count: 3, total: 250 });
  assert.deepEqual(buildReport(bob), { count: 1, total: 7 });

  const url = "/invoices/november";
  const saved = request("alice", "/invoices", alice, 202, { statusUrl: url }, url);
  counts(1, 0);
  assert.equal(worker("work-next").status, "succeeded");
  request("alice", saved.statusUrl, null, 200, done(alice));

  // A missing receipt is inconclusive. This check must not create Bob's job.
  const confirm = "/invoices/requests/confirm";
  request("bob", confirm, bob, 503, { error: "status_unknown" });
  counts(0, 1);
  request("bob", "/invoices", bob, "drop");
  counts(1, 1);
  const before = readFileSync(queue);
  const confirmed = request("bob", confirm, bob, 200,
    { statusUrl: url, status: "pending" }, url);
  request("bob", "/invoices", [8], 409, { error: "id_conflict" });
  request("carol", url, null, 503, { status: "unknown" });

  // A changed report must leave Bob's original job available for recovery.
  const original = readFileSync(entry, "utf8");
  writeFileSync(entry, original + "// changed revision\n");
  assert.throws(() => worker("work-next"), /entry file changed/);
  assert.ok(before.equals(readFileSync(queue)), "Changed queue before recovery");
  console.log("Changed report refused. Queue unchanged.");
  writeFileSync(entry, original);
  assert.equal(worker("work-next").status, "succeeded");
  request("bob", confirmed.statusUrl, null, 200, done(bob));
  request("alice", saved.statusUrl, null, 200, done(alice));
  request("carol", url, null, 503, { status: "unknown" });
  counts(0, 2);
  assert.deepEqual(worker("work-next"), { status: "idle" });

  // Force a failed first save on a different, empty queue.
  const other = newApp();
  const db = new DatabaseSync(other.queue);
  try {
    db.exec(`CREATE TRIGGER reject_first AFTER INSERT ON requests
      BEGIN SELECT RAISE(ROLLBACK, 'simulated failed save'); END`);
  } finally {
    db.close();
  }
  other.request("alice", "/invoices", alice, 503, { error: "save_unknown" });
  other.counts(0, 0);
  assert.deepEqual(other.worker("work-next"), { status: "idle" });
  console.log("Both workers idle. Saved results match the direct calculation.");
} finally {
  rmSync(root, { recursive: true, force: true });
}
