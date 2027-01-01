import assert from "node:assert/strict";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
import { handleReportRequest } from "../postgres-worker/route.mjs";
import { orderReport } from "./client.ts";

const id = "next-november";
const month = "2026-11";
const report = {
  month, ordersChecked: 2, overpaidCents: 0, underpaidCents: 50,
  exceptions: [{ orderId: "one", problem: "underpaid", differenceCents: -50 }],
};

test("lose the save reply, then confirm the same input in a new page", async t => {
  const calls = [], queries = [];
  let row;
  // Only the database is a stand-in. Use the real handler and queue.
  const pool = {
    async query(sql, [, , input]) {
      queries.push(sql);
      if (sql.startsWith("INSERT")) row = { input, status: "pending" };
      return { rows: row ? [row] : [] };
    },
  };
  t.mock.method(globalThis, "fetch", async (path, init) => {
    calls.push({ path, ...init });
    const request = new Request("https://app.example" + path, init);
    const reply = await handleReportRequest(request, "test-owner", pool);
    if (calls.length === 1) throw new TypeError("Lost the reply");
    return reply;
  });
  const first = orderReport(id, month);
  const saving = first.saveOnce();
  await assert.rejects(first.saveOnce(), /confirm/);
  assert.deepEqual(await saving, { status: "unknown" });

  const reopened = orderReport(id, month);
  assert.deepEqual(await reopened.confirm(), { status: "pending", retryAfter: "2" });
  await assert.rejects(reopened.saveOnce(), /confirm/);
  assert.deepEqual(await orderReport(id, "2026-12").confirm(), { status: "conflict" });
  row.status = "succeeded";
  row.result = JSON.stringify(report);
  assert.deepEqual(await reopened.confirm(), { status: "succeeded", result: report });
  assert.equal(queries.filter(sql => sql.startsWith("INSERT")).length, 1);
  assert.deepEqual(calls.map(call => call.path), ["/reports", ...Array(3).fill("/reports/requests/confirm")]);
  assert.equal(calls[0].body, calls[1].body);
  for (const call of calls) {
    assert.equal(call.redirect, "error");
    assert.equal(call.cache, "no-store");
    assert.equal(call.mode, "same-origin");
  }
});

function setPageOrigin(t, origin) {
  const original = Object.getOwnPropertyDescriptor(globalThis, "location");
  Object.defineProperty(globalThis, "location", { value: new URL(origin + "/orders"), configurable: true });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "location", original);
    else delete globalThis.location;
  });
}

test("leave the reports page alone when the worker uses /api/reports", async t => {
  setPageOrigin(t, "https://app.example");
  // Make the same one-line edit as the installed app. Never try a second URL on failure.
  const app = await mkdtemp(join(tmpdir(), "report-api-"));
  t.after(() => rm(app, { recursive: true, force: true }));
  const client = join(app, "order-report.ts");
  const source = await readFile(new URL("./client.ts", import.meta.url), "utf8");
  await writeFile(client, source.replace(' = "/reports";', ' = "/api/reports";'));
  const { orderReport, reportPath } = await import(pathToFileURL(client).href);
  assert.equal(reportPath, "/api/reports");

  const queries = [], paths = [], locations = [];
  const pool = { async query(sql) {
    queries.push(sql.split(" ")[0]);
    return { rows: [{ input: JSON.stringify({ month }), status: "pending" }] };
  } };
  const handle = (path, init, mount = reportPath) =>
    handleReportRequest(new Request("https://app.example" + path, init), "alice", pool, mount);
  const body = JSON.stringify({ id, input: { month } });
  const post = { method: "POST", headers: { "content-type": "application/json" }, body };
  assert.equal((await handle("/reports", post)).status, 404);
  assert.equal((await handle("/api/reports", post, "/reports")).status, 404);
  assert.equal((await handle("/reports", post, "/bad")).status, 503);
  assert.deepEqual(queries, []);

  t.mock.method(globalThis, "fetch", async (path, init) => {
    paths.push(path);
    const reply = await handle(path, init);
    locations.push(reply.headers.get("location"));
    if (paths.length === 1) throw new TypeError("Reply lost");
    if (paths.length === 2) reply.headers.set("location", location.origin + reply.headers.get("location"));
    if (paths.length === 3) reply.headers.set("location", "/reports/" + id);
    return reply;
  });
  assert.equal((await orderReport(id, month).saveOnce()).status, "unknown");
  const reopened = orderReport(id, month);
  assert.equal((await reopened.confirm()).status, "pending");
  assert.equal((await reopened.confirm()).status, "unknown");
  assert.equal((await handle("/api/reports/" + id)).status, 202);
  assert.deepEqual(paths, ["/api/reports", ...Array(2).fill("/api/reports/requests/confirm")]);
  assert.deepEqual(locations, Array(3).fill("/api/reports/" + id));
  assert.deepEqual(queries, ["INSERT", "SELECT", "SELECT", "SELECT"]);
});

test("a proxy can expand Location to the exact report URL on this site", async t => {
  const origin = "https://app.example:8443";
  setPageOrigin(t, origin);

  const path = "/reports/" + id;
  const paths = [];
  let location = origin + path;
  t.mock.method(globalThis, "fetch", async url => {
    paths.push(url);
    return url === "/reports"
      ? Response.json({ status: "pending" }, { status: 202, headers: { location, "retry-after": "2" } })
      : Response.json({ status: "succeeded", result: report }, { headers: { location } });
  });
  assert.deepEqual(await orderReport(id, month).saveOnce(), { status: "pending", retryAfter: "2" });
  const { confirm } = orderReport(id, month);
  assert.deepEqual(await confirm(), { status: "succeeded", result: report });

  const wrong = [
    "https://other.example:8443" + path, "http://app.example:8443" + path, "https://app.example" + path,
    "//app.example:8443" + path, "https://user@app.example:8443" + path, origin + "/api" + path,
    origin + path + "-other", origin + path + "?q=1", origin + path + "#frag", origin + "/old/.." + path,
  ];
  for (location of wrong) assert.deepEqual(await confirm(), { status: "unknown" }, location);
  assert.deepEqual(paths, ["/reports", ...Array(1 + wrong.length).fill("/reports/requests/confirm")]);
});

test("a failed, missing or rejected report is different from an unreadable reply", async t => {
  const headers = { location: "/reports/" + id };
  const done = result => Response.json({ status: "succeeded", result }, { headers });
  let reply;
  t.mock.method(globalThis, "fetch", async () => reply);
  const { confirm } = orderReport(id, month);
  for (const [response, expected] of [
    [Response.json({ status: "failed" }, { headers }), { status: "failed" }],
    [Response.json({ status: "missing" }, { status: 404 }), { status: "missing" }],
    [Response.json({ error: "unauthenticated" }, { status: 401 }), { status: "rejected", code: 401 }],
    [Response.json({ status: "unknown" }, { status: 503 }), { status: "unknown" }],
    [new Response("Sign in"), { status: "unknown" }],
    [Response.json({ status: "pending" }, { status: 202 }), { status: "unknown" }],
    [done({ ...report, month: "2026-12" }), { status: "unknown" }],
    [done({ ...report, underpaidCents: 0 }), { status: "unknown" }],
  ]) {
    reply = response;
    assert.deepEqual(await confirm(), expected);
  }
});

test("do not send invalid requests or display late replies after cancellation", async t => {
  const controller = new AbortController();
  const fetch = t.mock.method(globalThis, "fetch", async () => {
    controller.abort();
    return Response.json({ status: "failed" }, { headers: { location: "/reports/" + id } });
  });
  assert.throws(() => orderReport("../other", month), TypeError);
  assert.throws(() => orderReport(id, "2026-13"), TypeError);
  await assert.rejects(orderReport(id, month).confirm(controller.signal), { name: "AbortError" });
  await assert.rejects(orderReport(id, month).saveOnce(controller.signal), { name: "AbortError" });
  assert.equal(fetch.mock.callCount(), 1);
});

async function closedWorker(t, allowNovember) {
  // Reproduce the app layout. Only the database and browser transport are simulated.
  const root = await mkdtemp(join(tmpdir(), "next-report-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const server = join(root, "server");
  await mkdir(server);
  const source = path => new URL(path, import.meta.url);
  await copyFile(source("../check-job-input.mjs"), join(root, "check-job-input.mjs"));
  for (const file of ["queue.mjs", "route.mjs", "report.mts", "input.mjs"]) {
    await copyFile(source("../postgres-worker/" + file), join(server, file === "input.mjs" ? "month.mjs" : file));
  }
  const template = await readFile(source("./closed-input.mjs"), "utf8");
  await writeFile(join(server, "input.mjs"), allowNovember ? template.replace('// "2026-11",', '"2026-11",') : template);
  const load = name => import(pathToFileURL(join(server, name)).href);
  const { handleReportRequest } = await load("route.mjs");
  const { workLongReport } = await load("queue.mjs");
  const { buildClosedMonth } = await load("report.mts");
  return { handleReportRequest, workLongReport, buildClosedMonth };
}

test("the closed-month template accepts nothing until a month is enabled", async t => {
  const { handleReportRequest, buildClosedMonth } = await closedWorker(t, false);
  const input = { month };
  const request = new Request("https://app.example/reports", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, input }),
  });
  const reply = await handleReportRequest(request, "owner");
  assert.equal(reply.status, 400);
  await assert.rejects(buildClosedMonth(null, input, { signal: new AbortController().signal }), /Expected a month/);
});

test("only a frozen month reaches the queue and its paged result survives a lost reply", async t => {
  const { handleReportRequest, workLongReport, buildClosedMonth } = await closedWorker(t, true);
  // The SQL constraint admits the exact input bytes produced by the real queue.
  const guide = await readFile(new URL("./README.md", import.meta.url), "utf8");
  const frozen = guide.match(/CHECK \(input COLLATE "C" IN \('([^']+)'\)\)/)?.[1];
  assert.equal(frozen, JSON.stringify({ month }));
  const owner = "demo-alice";
  const lease = [owner, id, "token"];
  const queries = [];
  let row;
  const pool = {
    async query(sql, args) {
      queries.push(args);
      if (sql.startsWith("INSERT")) {
        row = { input: args[2], status: "pending" };
        return { rows: [row] };
      }
      if (sql.includes("AS deadline")) return { rows: [{ owner, id, claim_token: lease[2], status: "pending" }] };
      if (sql.includes("demo_orders")) {
        const order = { total_cents: 300, charge_cents: [300], refunded_cents: 0 };
        return { rows: args[2] === null
          ? Array.from({ length: 1000 }, (_, i) => ({ ...order, order_id: String(1000 + i) }))
          : [{ ...order, order_id: "2000", charge_cents: [300, 300], refunded_cents: 50 }] };
      }
      if (sql.includes("RETURNING j.status")) row = { ...row, status: "succeeded", result: args[3] };
      return { rows: [row] };
    },
  };
  t.mock.method(globalThis, "fetch", async (path, init) => {
    const reply = await handleReportRequest(new Request("https://app.example" + path, init), owner, pool);
    if (path === "/reports" && reply.status === 202) throw new TypeError("Lost reply");
    return reply;
  });
  const other = orderReport(id, "2026-12");
  assert.deepEqual(await other.saveOnce(), { status: "rejected", code: 400 });
  assert.deepEqual(await other.confirm(), { status: "rejected", code: 400 });
  const key = { owner, id, signal: new AbortController().signal };
  await assert.rejects(buildClosedMonth(pool, { month: "2026-12" }, key), /Expected a month/);
  assert.deepEqual(queries, []);

  assert.deepEqual(await orderReport(id, month).saveOnce(), { status: "unknown" });
  const reopened = orderReport(id, month);
  assert.equal((await reopened.confirm()).status, "pending");
  assert.equal((await workLongReport(pool, (input, key) => buildClosedMonth(pool, input, key))).status, "succeeded");
  const result = {
    month, ordersChecked: 1001, overpaidCents: 250, underpaidCents: 0,
    exceptions: [{ orderId: "2000", problem: "overcharged", differenceCents: 250 }],
  };
  assert.deepEqual(await reopened.confirm(), { status: "succeeded", result });
  assert.deepEqual(queries, [
    [owner, id, frozen], [owner, id], undefined, lease,
    [owner, "2026-11-01", null, 1000], [owner, "2026-11-01", "1999", 1000],
    [...lease, row.result], [owner, id],
  ]);
});
