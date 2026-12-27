// Real typesense-js requests to a loopback server. PostgreSQL replies are scripted.
import assert from "node:assert/strict";
import { once } from "node:events";
import { Agent, createServer } from "node:http";
import test from "node:test";
import { drizzle } from "drizzle-orm/node-postgres";
import type { Pool } from "pg";
import { Client, Errors } from "typesense";
import { checkIndex, indexPage, type ImportPage } from "./index.mts";

const key = { owner: "alice", batch: "0d498590-a15a-427e-9521-76d724b5fc36" };
const { batch, owner } = key;

test("retry the same book IDs after a partial import or a dropped reply", { timeout: 12000 }, async () => {
  const commits: number[] = [];
  const lostCommit = new Error("Checkpoint committed but the reply was lost");
  let after = 0, done = false;
  const connect = () => drizzle({
    async query({ text }: { text: string }, values: unknown[]) {
      if (text.startsWith('select "batch", "owner"')) {
        assert.deepEqual(values, [owner, batch]);
        return { rows: [[batch, owner, true, after, done]] };
      }
      if (text.includes('from "catalog_books"')) {
        assert.deepEqual(values, [batch, after, 100]);
        return { rows: Array.from({ length: Math.min(100, 102 - after) }, (_, i) => {
          const id = after + i + 1;
          return [batch, id, { title: "Book " + id, authors: ["A. Author"], average_rating: 4.25,
            publication_year: 2025, ratings_count: 1, image_url: "" }];
        }) };
      }
      assert.match(text, /^update "catalog_batches" set "after_id"/);
      assert.deepEqual(values.slice(2), [owner, batch, after, false]);
      after = Number(values[0]);
      done = values[1] === true;
      commits.push(after);
      if (done) throw lostCommit;
      return { rows: [[batch]] };
    },
  } as unknown as Pool);

  const docs = new Map<string, string>();
  const plan = ["first", "partial", "lost", "reversed", "rejected", "short", "lost", "ok"];
  const pages: string[] = [];
  let serverError: unknown;
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url!, "http://127.0.0.1");
      assert.equal(req.method, "POST");
      assert.equal(url.pathname, "/collections/books_" + batch + "/documents/import");
      assert.equal(url.searchParams.get("action"), "upsert");
      assert.equal(url.searchParams.get("return_id"), "true");
      assert.equal(url.searchParams.get("dirty_values"), "reject");
      const mode = plan[pages.length];
      assert.ok(mode, "Unexpected import");
      let body = "";
      req.setEncoding("utf8");
      for await (const chunk of req) body += chunk;
      pages.push(body);
      const lines = body.split("\n");
      const ids = lines.map(line => JSON.parse(line).id);
      assert.deepEqual(ids, mode === "first" ? Array.from({ length: 100 }, (_, i) => String(i + 1)) : ["101", "102"]);
      if (mode === "rejected") {
        res.writeHead(400, { "Content-Type": "application/json" }).end('{"message":"Synthetic rejection"}');
        return;
      }
      const replies = ids.map((id, i) => {
        if (mode === "partial" && id === "102") return { success: false, id, error: "Rejected", code: 400 };
        docs.set(id, lines[i]!);
        return { success: true, id };
      });
      if (mode === "lost") { req.socket.destroy(); return; }
      if (mode === "short") replies.pop();
      if (mode === "reversed") replies.reverse();
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(replies.map(reply => JSON.stringify(reply)).join("\n"));
    } catch (error) {
      serverError = error;
      res.destroy();
    }
  });
  const agent = new Agent({ keepAlive: true, proxyEnv: {} });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const nodes = [{ host: "127.0.0.1", port: address.port, protocol: "http" }];
    function attempt(numRetries = 0) {
      const typesenseClient = new Client({
        nodes, apiKey: "fixture", numRetries, retryIntervalSeconds: 0.01, logLevel: "silent", httpAgent: agent,
      });
      const send: ImportPage = (collection, books, options, control) =>
        typesenseClient.collections(collection).documents().import(books, options, control);
      return indexPage(connect(), key, send);
    }

    assert.equal((await attempt()).after, 100);
    for (const failure of [Errors.ImportError, /socket hang up|ECONNRESET|connection reset/i,
      /Incomplete import/, Errors.RequestMalformed, /Incomplete import/]) {
      await assert.rejects(attempt(), failure);
      assert.equal(docs.size, failure === Errors.ImportError ? 101 : 102);
      assert.deepEqual(await checkIndex(connect(), key), { status: "pending", batch, after: 100 });
      assert.deepEqual(commits, [100]);
    }

    // The client retries the dropped HTTP response. PostgreSQL then loses its own reply.
    await assert.rejects(attempt(1), error => error instanceof Error && error.cause === lostCommit);
    const final = { status: "indexed", batch, after: 102 };
    assert.deepEqual(await checkIndex(connect(), key), final);
    assert.deepEqual(await attempt(), final);
    assert.deepEqual(commits, [100, 102]);
    assert.equal(pages.length, plan.length);
    assert.equal(new Set(pages.slice(1)).size, 1);
    assert.equal(docs.size, 102);
  } finally {
    agent.destroy();
    const closed = once(server, "close");
    server.close();
    server.closeAllConnections();
    await closed;
    if (serverError) throw serverError;
  }
});
