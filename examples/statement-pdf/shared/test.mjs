import assert from "node:assert/strict";
import { hash } from "node:crypto";
import { test } from "node:test";
import { PDFDocument } from "pdf-lib/dist/pdf-lib.esm.js";
import { snapshot } from "../fixture.mjs";
import { postgresStatementRoute } from "../postgres/route.mjs";
import { sharedStatementResponse } from "./response.mjs";
import { completePdf, workOneStatement } from "./worker.mjs";

const account = snapshot.account;
const revision = "_approved";
const id = hash("sha256", revision);
const input = { ...snapshot, sites: snapshot.sites.slice(0, 2) };
const origin = "https://billing.example";
const url = origin + "/statements/" + account + "/" + revision;
const accountSession = { accountId: account, viewerId: "viewer", sessionId: "s1" };

// Exercise the real encoder and renderer. The double supplies the queue's SQL replies.
function queue() {
  let row;
  const reads = [];
  const writes = [];
  const client = {
    async query(text, args) {
      if (text.startsWith("SELECT input, status")) {
        reads.push(args);
        return { rows: row && args[0] === account && args[1] === id ? [row] : [] };
      }
      writes.push(text);
      if (text.startsWith("INSERT")) {
        assert.deepEqual(args.slice(0, 2), [account, id]);
        if (row) return { rows: [] };
        row = { input: args[2], status: "pending" };
        return { rows: [{ status: "pending" }] };
      }
      if (text.includes("FOR UPDATE SKIP LOCKED")) {
        return { rows: row?.status === "pending" ? [{ owner: account, id, claim_token: "a", status: "pending" }] : [] };
      }
      assert.deepEqual(args.slice(0, 3), [account, id, "a"]);
      if (text.startsWith("SELECT input FROM")) return { rows: [row] };
      assert.ok(text.includes("UPDATE primitive_reports.jobs"));
      row.result = args[3];
      row.status = row.result === null ? "failed" : "succeeded";
      return { rows: [row] };
    },
  };
  const respond = sharedStatementResponse(client);
  const visit = (method, load = async () => input) => respond(method, load, { account, revision });
  return { client, visit, reads, writes, row: () => row };
}

test("a missing POST reply can be checked by revision without inserting again", async () => {
  const q = queue();
  assert.equal((await q.visit("GET")).status, 404);
  assert.equal(q.writes.length, 0);
  assert.equal((await q.visit("POST")).status, 202);
  const pending = await q.visit("GET");
  assert.equal(pending.status, 202);
  assert.equal(pending.headers.get("retry-after"), "2");
  assert.equal(q.writes.length, 1);
  assert.equal((await q.visit("GET", async () => ({ ...input, month: "2026-12" }))).status, 409);
  assert.deepEqual(await workOneStatement(q.client), { status: "succeeded" });
  const count = q.writes.length;
  const result = await q.visit("GET");
  assert.equal(result.status, 200);
  assert.equal(result.headers.get("content-type"), "application/pdf");
  assert.equal(result.headers.get("cache-control"), "private, no-store");
  const bytes = new Uint8Array(await result.arrayBuffer());
  assert.equal((await PDFDocument.load(bytes)).getPageCount(), 2);
  assert.deepEqual(new Uint8Array(await (await q.visit("GET")).arrayBuffer()), bytes);
  assert.equal(q.writes.length, count);
  assert.ok(q.reads.every(([owner, key]) => owner === account && key === id));
});

test("a download waits for a second check of every site and the session", async () => {
  const q = queue();
  await q.visit("POST");
  await workOneStatement(q.client);
  for (const method of ["GET", "POST"]) {
    for (const change of ["page", "session", "account", "order", "offline"]) {
      let visits = 0;
      const handle = postgresStatementRoute({
        client: { async query() {
          if (change === "offline" && visits === 3) throw new Error("cannot read the grants");
          const sites = change === "order" && visits === 3 ? input.sites.toReversed() : input.sites;
          return { rows: sites.map((site, i) => ({
            ...site, month: input.month, page: i + 1, page_count: sites.length,
            allowed: !(change === "page" && visits === 3 && i === 1),
          })) };
        } },
        origin,
        readSession: async () => {
          visits++;
          if (visits === 3 && change === "session") return { ...accountSession, sessionId: "s2" };
          if (visits === 3 && change === "account") return { ...accountSession, accountId: "AC-00002" };
          return accountSession;
        },
        canSubmit: async () => true,
        statementResponse: sharedStatementResponse(q.client),
      });
      const res = await handle(new Request(url, { method, headers: { origin } }));
      assert.equal(res.status, change === "order" ? 409 : change === "offline" ? 503 : 404, change);
      assert.equal(visits, 3);
      assert.doesNotMatch(await res.text(), /%PDF|grants|AC-00102/);
    }
  }
});

test("a sixteen-page statement fits, a seventeenth page is refused before queuing", async () => {
  const q = queue();
  const load = async () => ({ ...input, sites: snapshot.sites.slice(0, 16) });
  const tooMany = async () => ({ ...input, sites: snapshot.sites.slice(0, 17) });
  assert.equal((await q.visit("POST", tooMany)).status, 400);
  assert.equal((await q.visit("POST", async () => ({ ...input, account: "AC-12345" }))).status, 400);
  assert.equal(q.writes.length, 0);
  assert.equal((await q.visit("POST", load)).status, 202);
  assert.equal((await workOneStatement(q.client)).status, "succeeded");
  assert.ok(Buffer.byteLength(q.row().result) <= 65536);
  const result = await q.visit("GET", load);
  assert.equal((await PDFDocument.load(await result.arrayBuffer())).getPageCount(), 16);
});

test("a failure or damaged result never becomes a download", async () => {
  for (const bad of [undefined, "", "abc", "JVBERi0=", "a".repeat(65536)]) {
    assert.throws(() => completePdf(bad));
  }
  const q = queue();
  await q.visit("POST");
  q.row().status = "failed";
  assert.equal((await q.visit("GET")).status, 500);
  q.row().status = "succeeded";
  q.row().result = JSON.stringify("JVBERi0=");
  assert.equal((await q.visit("GET")).status, 500);
  q.client.query = async () => { throw new Error("lost connection"); };
  for (const method of ["POST", "GET"]) assert.equal((await q.visit(method)).status, 503);
});
