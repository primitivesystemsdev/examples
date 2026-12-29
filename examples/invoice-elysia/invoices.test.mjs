import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { treaty } from "@elysiajs/eden";
import { node } from "@elysiajs/node";
import { Elysia } from "elysia";

test("recover a lost Eden reply without submitting the invoice again", async (t) => {
  const cwd = mkdtempSync(join(import.meta.dirname, ".invoice-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const cli = import.meta.resolve("@primitivesystemsdev/first-worker/examples/first-worker.mjs");
  execFileSync(process.execPath, [fileURLToPath(cli), "--init", "--example"], { cwd });
  const work = () => JSON.parse(execFileSync(process.execPath,
    ["invoice-worker/first-job/worker.mjs", "work-next"], { cwd, encoding: "utf8" }));

  const file = join(cwd, "invoices.ts");
  copyFileSync(join(import.meta.dirname, "invoices.ts"), file);
  const { invoiceRoutes } = await import(pathToFileURL(file));
  let parsed = 0;
  const app = (owner) => new Elysia({ adapter: node() })
    // Accessing body in a hook normally makes Elysia parse it before the handler.
    .onBeforeHandle(({ body }) => { if (body !== undefined) parsed++; })
    .use(invoiceRoutes(async () => owner));

  const invoice = { id: "november", cents: [50, 75, 125] };
  const first = app("alice");
  let accepted;
  const client = treaty("http://localhost", {
    fetcher: async (url, init) => {
      const response = await first.handle(new Request(url, init));
      accepted = [response.status, response.headers.get("location")];
      await response.body.cancel();
      throw new Error("Reply lost");
    },
  });
  const lost = await client.invoices.post(invoice);
  assert.deepEqual(accepted, [202, "/invoices/november"]);
  assert.equal(lost.response, undefined);
  assert.equal(lost.status, 503);

  const alice = treaty(app("alice"));
  const bob = treaty(app("bob"));
  const id = { id: invoice.id };
  const confirm = (input) => alice.invoices.requests.confirm.post(input);
  const saved = await confirm(invoice);
  assert.equal(saved.status, 200);
  assert.deepEqual(saved.data, { statusUrl: "/invoices/november", status: "pending" });
  assert.equal((await confirm({ ...invoice, cents: [1] })).status, 409);
  assert.equal((await bob.invoices.requests.confirm.post(invoice)).status, 503);
  assert.equal((await treaty(app(undefined)).invoices(id).get()).status, 401);

  assert.equal(work().status, "succeeded");
  const done = await alice.invoices(id).get();
  assert.equal(done.status, 200);
  assert.equal(done.headers.get("cache-control"), "no-store");
  assert.deepEqual(done.data, { status: "succeeded", result: { count: 3, total: 250 } });
  assert.equal((await bob.invoices(id).get()).status, 503);
  assert.equal((await confirm(invoice)).data.status, "succeeded");

  // Parsing then re-encoding the body would silently keep just the second amount.
  for (const path of ["/invoices", "/invoices/requests/confirm"]) {
    const bad = await first.handle(new Request("http://localhost" + path, {
      method: "POST", headers: { "content-type": "application/json" },
      body: '{"id":"december","cents":[50],"cents":[5]}',
    }));
    assert.equal(bad.status, 400);
  }
  assert.equal(parsed, 0);
  assert.equal(work().status, "idle");
});
