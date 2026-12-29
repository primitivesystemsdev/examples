// Run from the examples checkout. Use only the generated sample in a disposable queue.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { on, once } from "node:events";
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { guardSession, tellTabs, watchInvoice } from "../invoice-http/watch.mjs";

if (typeof EventSource !== "function") throw Error("Run with --no-use-env-proxy --experimental-eventsource.");
const dir = mkdtempSync(join(tmpdir(), "invoice-watch-"));
const app = join(dir, "invoice-worker");
function run(cwd, args, input) {
  return execFileSync(process.execPath, args, { cwd, env: {}, encoding: "utf8", timeout: 10000, input });
}

const id = randomUUID();
const statusUrl = "/invoices/" + id;
const token = randomUUID();
let owner = "demo";
const replies = [];
const sources = [];
const server = createServer();
try {
  const cli = fileURLToPath(new URL("../first-worker.mjs", import.meta.url));
  run(dir, [cli, "--init", "--example"]);
  for (const name of ["server.mjs", "events.mjs"]) {
    copyFileSync(new URL("../invoice-http/" + name, import.meta.url), join(dir, name));
  }
  const { handleInvoiceWithEvents } = await import(pathToFileURL(join(dir, "events.mjs")));
  const cents = JSON.parse(readFileSync(join(app, "sample.json"), "utf8"));
  const worker = (...args) => JSON.parse(run(app, ["first-job/worker.mjs", ...args], JSON.stringify(cents)));

  // This test has one random event URL. Only the harness may submit or read the report.
  // In the app, look up the signed-in owner on every request, including reconnects.
  server.on("request", (req, res) => {
    if (req.method === "GET" && req.url === statusUrl + "/events") {
      res.once("finish", () => replies.push(res.statusCode));
    } else if (req.headers["x-test"] !== token) {
      return res.writeHead(404).end();
    }
    return handleInvoiceWithEvents(req, res, owner);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  const signal = AbortSignal.timeout(20000);
  const request = (path, body) => fetch(origin + path, {
    method: body ? "POST" : "GET", body, signal, redirect: "error",
    headers: { "content-type": "application/json", "x-test": token },
  });

  const saved = await request("/invoices", JSON.stringify({ id, cents }));
  assert.equal(saved.status, 202);
  assert.equal(saved.headers.get("location"), statusUrl);
  assert.deepEqual(await saved.json(), { statusUrl });
  console.log("202 accepted");

  // Provide a page lifecycle, but let Node parse and reconnect the real EventSource.
  const page = new EventTarget();
  globalThis.document = new EventTarget();
  globalThis.location = { origin };
  globalThis.addEventListener = page.addEventListener.bind(page);
  globalThis.removeEventListener = page.removeEventListener.bind(page);
  globalThis.EventSource = class extends EventSource {
    constructor(url) { super(url); sources.push(this); }
  };
  async function watch(expected, work) {
    const changes = on(page, "status", { signal });
    const view = guardSession();
    let reading;
    watchInvoice(id, (detail, resultSignal) => {
      if (detail === "ready") reading = resultSignal;
      page.dispatchEvent(new CustomEvent("status", { detail }));
    }, undefined, view.signal);
    try {
      for (const state of expected) {
        const { value: [event] } = await changes.next();
        assert.equal(event.detail, state);
        if (state === "pending") work();
      }
      assert.equal(sources.at(-1).readyState, EventSource.CLOSED);
      if (reading) {
        const report = await request(statusUrl);
        assert.equal(report.status, 200);
        assert.deepEqual(await report.json(), { status: "succeeded", result: { count: 3, total: 250 } });
        console.log("ready on reconnect, watcher closed. GET 200, 3 items, 250 cents");

        // Simulate another tab signing out just before the old result would render.
        assert.equal(reading.aborted, false);
        owner = undefined;
        assert.equal(tellTabs(), true);
        assert.equal((await changes.next()).value[0].detail, null);
        assert.equal(reading.aborted, true);
        console.log("account change cleared the row and cancelled the old result");
      }
    } finally {
      view.stop();
      await changes.return();
    }
  }

  // Only the harness controls pickup. In an app, workers run even when every tab closes.
  await watch(["checking", "pending", "ready"], () => {
    const { ids } = worker("pending");
    assert.equal(ids.length, 1);
    assert.equal(worker("work-checked", ids[0]).status, "succeeded");
    console.log("pending received, one job finished. Waiting for EventSource to reconnect…");
  });
  assert.equal(sources.length, 1);
  assert.deepEqual(replies, [200, 200]);
  assert.equal(owner, undefined);
  await watch(["checking", "unknown"]);
  assert.equal(sources.length, 2);
  // Node can retry a 401 internally before closing the EventSource.
  const refusals = replies.slice(2);
  assert.ok(refusals.length > 0 && refusals.every(status => status === 401));
  console.log("signed out, status unknown, watcher closed");
} finally {
  for (const source of sources) source.close();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
  rmSync(dir, { recursive: true, force: true });
}
