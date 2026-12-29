// From the examples checkout, run node --test examples/invoice-http/events.test.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { hash } from "node:crypto";
import { once } from "node:events";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer, request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const statusUrl = "/invoices/november";
const eventsUrl = `${statusUrl}/events`;

function run(cwd, ...args) {
  return execFileSync(process.execPath, args, { cwd, env: {}, timeout: 30_000, encoding: "utf8" });
}

// Copy an example into the temporary app, then import that copy.
function load(dir, name) {
  const file = join(dir, name);
  copyFileSync(new URL(`./${name}`, import.meta.url), file);
  return import(pathToFileURL(file));
}

function send(socketPath, path, { method = "GET", body, session = "" } = {}) {
  return new Promise((resolve, reject) => {
    const req = request({
      socketPath, path, method, agent: false, signal: AbortSignal.timeout(10_000),
      // Every caller claims to be Alice. Only the session may decide.
      headers: { "content-type": "application/json", "x-owner": "alice", cookie: session },
    }, async (res) => {
      try {
        let text = "";
        for await (const chunk of res) text += chunk;
        assert.equal(res.headers["cache-control"], "no-store");
        resolve({ status: res.statusCode, type: res.headers["content-type"], text });
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
    req.end(body);
  });
}

test("an open page sees pending, then ready, by reconnecting", async () => {
  const dir = mkdtempSync(join(tmpdir(), "events-"));
  let server;
  try {
    run(dir, fileURLToPath(new URL("../first-worker.mjs", import.meta.url)), "--init", "--example");
    await load(dir, "server.mjs");
    const { handleInvoiceWithEvents } = await load(dir, "events.mjs");
    const worker = (...args) =>
      JSON.parse(run(join(dir, "invoice-worker"), "first-job/worker.mjs", ...args));

    // Stand in for server-side auth, checked again on every request.
    const sessions = new Map([["session=a", "alice"], ["session=b", "bob"]]);
    const socket = join(dir, "api.sock");
    assert.ok(Buffer.byteLength(socket) <= 103, "Choose a shorter TMPDIR.");
    server = createServer((req, res) => {
      return handleInvoiceWithEvents(req, res, sessions.get(req.headers.cookie));
    });
    server.listen(socket);
    await once(server, "listening");

    const alice = { session: "session=a" };
    const bob = { session: "session=b" };
    async function expectEvent(data) {
      assert.deepEqual(await send(socket, eventsUrl, alice), {
        status: 200, type: "text/event-stream", text: `retry: 5000\ndata: ${data}\n\n`,
      });
    }
    async function expectStop(status, options, path = eventsUrl) {
      assert.deepEqual(await send(socket, path, options), { status, type: undefined, text: "" });
    }

    const body = '{"id":"november","cents":[50,75,125]}';
    assert.equal((await send(socket, "/invoices", { ...alice, method: "POST", body })).status, 202);
    const id = hash("sha256", JSON.stringify(["alice", "november"]));
    assert.deepEqual(worker("pending").ids, [id]);

    await expectEvent("pending");
    await expectEvent("pending");
    await expectStop(401);
    await expectStop(503, bob);

    // A reconnect after sign-out is denied, even though the last one worked.
    sessions.delete("session=a");
    await expectStop(401, alice);
    sessions.set("session=a", "alice");

    for (const path of [
      `${eventsUrl}?owner=alice`, `${eventsUrl}?`, `${eventsUrl}/`, `/${eventsUrl}`,
      "/invoices/../invoices/november/events", "/invoices/nov%65mber/events",
      "/invoices/November/events",
    ]) {
      const response = await send(socket, path, alice);
      assert([400, 404].includes(response.status));
      assert.match(response.type, /^application\/json/);
    }
    for (const method of ["POST", "HEAD", "DELETE"]) await expectStop(405, { ...alice, method });
    await expectStop(405, { ...bob, method: "POST", body });

    // None of those requests added, ran or removed a job.
    assert.deepEqual(worker("pending").ids, [id]);
    assert.equal((await send(socket, statusUrl, alice)).status, 202);

    assert.equal(worker("work-next", "--id", id).status, "succeeded");
    await expectEvent("ready");
    await expectStop(401);
    await expectStop(503, bob);
    const report = await send(socket, statusUrl, alice);
    assert.equal(report.status, 200);
    assert.deepEqual(JSON.parse(report.text), {
      status: "succeeded", result: { count: 3, total: 250 },
    });
    assert.deepEqual(worker("pending").ids, []);

    // The existing two-segment route still works if someone names a job "events".
    const alsoValid = JSON.stringify({ id: "events", cents: [25] });
    assert.equal((await send(socket, "/invoices", { ...alice, method: "POST", body: alsoValid })).status, 202);
    assert.equal((await send(socket, "/invoices/events", alice)).status, 202);
    assert.equal((await send(socket, "/invoices/events/events", alice)).text, "retry: 5000\ndata: pending\n\n");
  } finally {
    if (server) {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
    rmSync(dir, { recursive: true, force: true });
  }
});

test("an invalid route reply stops after one GET and leaks nothing", async () => {
  const dir = mkdtempSync(join(tmpdir(), "events-"));
  try {
    // Replace only the route, to produce replies the real one should never send.
    mkdirSync(join(dir, "invoice-worker"));
    const route = join(dir, "invoice-worker", "route.mjs");
    writeFileSync(route, `export const stub = {};
export async function handleInvoiceRequest({ method, url }, owner) {
  stub.calls.push([method, url, owner]);
  return stub.reply();
}
`);
    const { stub } = await import(pathToFileURL(route));
    await load(dir, "server.mjs");
    const { handleInvoiceWithEvents } = await load(dir, "events.mjs");

    for (const reply of [
      () => { throw new Error("private"); },
      () => new Response("private"),
      () => Response.json(null),
      () => Response.json({ status: "pending" }),
      () => Response.json({ status: "succeeded" }, { status: 202 }),
      () => Response.json({ status: "private" }),
      () => Response.json({ error: "private" }, { status: 500 }),
    ]) {
      Object.assign(stub, { calls: [], reply });
      const sent = [];
      const res = {
        writeHead(...head) { sent.push(...head); return this; },
        end(body) { sent.push(body); },
      };
      await handleInvoiceWithEvents({ method: "GET", url: eventsUrl, resume() {} }, res, "alice");
      assert.deepEqual(stub.calls, [["GET", `http://localhost${statusUrl}`, "alice"]]);
      assert.deepEqual(sent, [503, { "cache-control": "no-store" }, undefined]);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
