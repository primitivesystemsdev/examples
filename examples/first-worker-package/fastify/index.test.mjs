import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import Fastify from "fastify";
import firstWorker from "./index.mjs";

test("a prefixed report survives the app and checks access again before returning a result", async t => {
  const cwd = mkdtempSync(join(tmpdir(), "fastify-report-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  copyFileSync(new URL("../../fastify-report/src/report.ts", import.meta.url), join(cwd, "report.mts"));
  const cli = fileURLToPath(new URL("../../first-worker.mjs", import.meta.url));
  const run = (args, input) => execFileSync(process.execPath, args, { cwd, input, timeout: 15000 });
  run([cli, "--init", "--from", "./report.mts#compareBuilds"]);
  const { createJobHandler } = await import(pathToFileURL(join(cwd, "first-job/route.mjs")).href);
  const input = Buffer.from('{"theme.css":[20,60],"app.js":[10,5]}');
  const record = { key: "north-v1", input };
  const url = "/build/report";
  let session = "north";
  let approved = false;
  let revoke = false;
  let reads = 0;

  function start() {
    const app = Fastify();
    app.decorateRequest("shop", null);
    app.addHook("onRequest", async request => { request.shop = session; });
    app.register(firstWorker, {
      prefix: "/build",
      createJobHandler,
      lookup(request, action) {
        if (action === "read") reads++;
        if (request.shop !== "north" || session !== "north") return null;
        if (action === "save" && !approved) return null;
        return record;
      },
      selectResult(value) {
        if (!Number.isSafeInteger(value.deltaBytes)) throw new Error("Unexpected result");
        if (revoke) session = null;
        return { growth: value.deltaBytes };
      },
    });
    return app;
  }

  const first = start();
  try {
    assert.equal((await first.inject({ method: "POST", url })).statusCode, 404);
    approved = true;
    assert.equal((await first.inject({ method: "HEAD", url })).statusCode, 404);
    assert.equal((await first.inject({ method: "POST", url, payload: { key: "north-v1" } })).statusCode, 400);
    assert.equal((await first.inject({ method: "POST", url: url + "?id=north-v1" })).statusCode, 400);
    assert.equal((await first.inject({ method: "GET", url })).statusCode, 503);
    const saved = await first.inject({ method: "POST", url });
    assert.equal(saved.statusCode, 202);
    assert.deepEqual(saved.json(), { status: "pending" });
  } finally {
    await first.close();
  }

  approved = false;
  const second = start();
  t.after(() => second.close());
  const read = () => second.inject({ method: "GET", url });
  assert.equal((await read()).statusCode, 202);
  record.input = Buffer.from('{"theme.css":[20,61]}');
  assert.equal((await read()).statusCode, 409);
  record.input = input;
  run(["first-job/worker.mjs", "work-checked", record.key], input);
  session = "south";
  assert.equal((await read()).statusCode, 404);
  session = "north";
  reads = 0;
  const finished = await read();
  assert.equal(reads, 2);
  assert.equal(finished.statusCode, 200);
  assert.equal(finished.headers["cache-control"], "private, no-store");
  assert.deepEqual(finished.json(), { status: "succeeded", result: { growth: 35 } });
  revoke = true;
  assert.equal((await read()).statusCode, 404);
});
