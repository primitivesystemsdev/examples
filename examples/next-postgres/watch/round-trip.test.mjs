import assert from "node:assert/strict";
import { test } from "node:test";
import { handleReportRequest } from "../../postgres-worker/route.mjs";
import { reportEvent } from "./report-event.ts";
import { watchReport } from "./watch-report.ts";

const id = "next-november";
const month = "2026-11";
const result = {
  month, ordersChecked: 2, overpaidCents: 0, underpaidCents: 50,
  exceptions: [{ orderId: "one", problem: "underpaid", differenceCents: -50 }],
};

function setGlobal(t, name, value) {
  const saved = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  t.after(() => saved ? Object.defineProperty(globalThis, name, saved) : Reflect.deleteProperty(globalThis, name));
}

for (const [name, finalOwner, expected] of [
  ["a check hint leads to one confirmed result", "alice", { status: "succeeded", result }],
  ["an owner switch after the check hint hides the result", "bob", { status: "missing" }],
]) {
  test(name, async t => {
    const queries = [], posts = [], sources = [], updates = [];
    const opened = Promise.withResolvers(), settled = Promise.withResolvers();
    // A pending row must stay pending even if it holds a partial result.
    const row = { input: JSON.stringify({ month }), status: "pending", result: JSON.stringify({ month }) };
    let session = "alice";
    const pool = {
      async query(sql, args) {
        queries.push({ sql, args });
        return { rows: args[0] === "alice" && args[1] === id ? [row] : [] };
      },
    };
    const handle = request => handleReportRequest(request, session, pool);

    t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
    t.mock.method(globalThis, "fetch", async (path, init) => {
      posts.push({ path, method: init.method, body: init.body });
      return handle(new Request("https://app.example" + path, init));
    });
    setGlobal(t, "window", new EventTarget());
    setGlobal(t, "EventSource", class extends EventTarget {
      readyState = 1;
      constructor(url) {
        super();
        this.url = String(url);
        sources.push(this);
        opened.resolve(this);
      }
      close() { this.readyState = 2; }
    });

    // Each call stands in for one browser connection and returns its only event.
    async function receive(source) {
      const response = await reportEvent(new Request(new URL(source.url, "https://app.example")), handle);
      assert.match(response.headers.get("content-type"), /^text\/event-stream\b/);
      const wire = await response.text();
      const event = /^retry: (\d+)\nevent: (pending|check)\ndata: \2\n\n$/.exec(wire);
      assert.ok(event, wire);
      const [, retry, hint] = event;
      assert.equal(retry, hint === "pending" ? "2000" : "30000");
      return new MessageEvent(hint, { data: hint });
    }
    const onlyPending = () => assert.deepEqual([...new Set(updates.map(u => u.report.status))], ["pending"]);

    const stop = watchReport(id, month, update => {
      updates.push(update);
      if (update.report.status !== "pending") settled.resolve();
    });
    const source = await opened.promise;
    const pending = await receive(source);
    assert.equal(pending.type, "pending");
    source.dispatchEvent(pending);
    onlyPending();
    assert.equal(source.readyState, 1);

    Object.assign(row, { status: "succeeded", result: JSON.stringify(result) });
    const check = await receive(source);
    assert.equal(check.type, "check");
    session = finalOwner;
    source.dispatchEvent(check);
    onlyPending(); // The hint alone is not success.
    await settled.promise;
    stop();

    assert.deepEqual(updates.at(-1), { report: expected, watching: false });
    assert.deepEqual(sources.map(s => [s.url, s.readyState]), [[`/reports/${id}?watch=1`, 2]]);
    const post = { path: "/reports/requests/confirm", method: "POST", body: JSON.stringify({ id, input: { month } }) };
    assert.deepEqual(posts, [post, post]);
    assert.ok(queries.every(({ sql }) => sql.startsWith("SELECT ")));
    assert.deepEqual(queries.map(q => q.args), [["alice", id], ["alice", id], ["alice", id], [finalOwner, id]]);
  });
}
