// Run node examples/next-postgres/watch/try-report.mjs [--switch-account]
// The client, route, queue submit and confirm, hint and buildReport are real.
// The job row, order query and browser transport are in-memory stand-ins.
import assert from "node:assert/strict";
import { handleReportRequest } from "../../postgres-worker/route.mjs";
import { buildReport } from "../../postgres-worker/report.mts";
import { orderReport } from "../client.ts";
import { reportEvent } from "./report-event.ts";

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== "--switch-account")) {
  console.error("Usage: node examples/next-postgres/watch/try-report.mjs [--switch-account]");
  process.exit(2);
}
const switchAccount = args.length === 1;
const origin = "https://app.example";
const id = "next-november";
const month = "2026-11";
let owner = "demo-alice"; // A real app gets this from the session on every request.

// One job row. It disappears when this process exits.
let row;
let inserts = 0;
const jobs = {
  async query(sql, [rowOwner, rowId, input]) {
    const found = row?.owner === rowOwner && row.id === rowId;
    if (sql.startsWith("INSERT INTO primitive_reports.jobs")) {
      inserts++;
      if (found) return { rows: [] };
      row = { owner: rowOwner, id: rowId, input, status: "pending", result: null };
      return { rows: [{ status: row.status }] };
    }
    assert.match(sql, /^SELECT input, status, result FROM primitive_reports\.jobs/);
    return { rows: found ? [row] : [] };
  },
};

// Alice's November rows from demo-orders.sql.
const novemberOrders = [
  { order_id: "order-1001", total_cents: 4200, charge_cents: [4200], refunded_cents: 0 },
  { order_id: "order-1002", total_cents: 2599, charge_cents: [2599, 2599], refunded_cents: 0 },
  { order_id: "order-1003", total_cents: 6000, charge_cents: [3000, 3000], refunded_cents: 0 },
  { order_id: "order-1004", total_cents: 1850, charge_cents: [1850, 1850], refunded_cents: 1850 },
  { order_id: "order-1005", total_cents: 7500, charge_cents: [5000], refunded_cents: 0 },
];
const orders = {
  async query(sql, params) {
    assert.match(sql, /FROM primitive_reports\.demo_orders/);
    assert.deepEqual(params, ["demo-alice", "2026-11-01"]);
    return { rows: novemberOrders };
  },
};

const requests = [];
function route(request) {
  requests.push(`${request.method} ${new URL(request.url).pathname}`);
  return handleReportRequest(request, owner, jobs);
}

async function readHint(event, retry) {
  const response = await reportEvent(new Request(`${origin}/reports/${id}?watch=1`), route);
  assert.equal(await response.text(), `retry: ${retry}\nevent: ${event}\ndata: ${event}\n\n`);
  return event;
}

const realFetch = globalThis.fetch;
let saveStatus;
globalThis.fetch = async (path, init) => {
  const reply = await route(new Request(origin + path, init));
  if (path !== "/reports") return reply;
  saveStatus = reply.status; // Checked below, because the client catches errors thrown here.
  throw new TypeError("Reply lost after the route accepted the report");
};

try {
  console.log("Demo with an in-memory job row and orders. No real browser or PostgreSQL, and nothing outlives this run.");
  assert.deepEqual(await orderReport(id, month).saveOnce(), { status: "unknown" });
  assert.equal(saveStatus, 202);
  console.log(`The route accepted ${id} (${saveStatus}), then its reply was lost. The page knows only "unknown".`);
  const reopened = orderReport(id, month);
  assert.deepEqual(await reopened.confirm(), { status: "pending", retryAfter: "2" });
  console.log(`Reopened the page and confirmed pending. While the hint says ${await readHint("pending", 2000)}, reconnect every two seconds.`);
  // A real worker claims the job first. Here we run the report and fill the row directly.
  const built = await buildReport(orders, JSON.parse(row.input), { owner: row.owner, id: row.id });
  assert.equal(built.ordersChecked, novemberOrders.length);
  assert.deepEqual([built.overpaidCents, built.underpaidCents], [2599, 2500]);
  Object.assign(row, { status: "succeeded", result: JSON.stringify(built) });
  console.log(`The hint changed to ${await readHint("check", 30000)}. Confirm the original request before showing any amounts.`);
  if (switchAccount) owner = "demo-bob";
  const outcome = await orderReport(id, month).confirm();
  if (switchAccount) {
    assert.deepEqual(outcome, { status: "missing" });
    console.log(`Switched to ${owner}, then confirmed. The report is ${outcome.status}, so there are no amounts to show.`);
  } else {
    assert.deepEqual(outcome, { status: "succeeded", result: built });
    const problems = outcome.result.exceptions.map(({ orderId, problem, differenceCents }) =>
      `${orderId} ${problem.replace("_", " ")} by ${Math.abs(differenceCents)} cents`);
    console.log(`Confirmed ${month}. Checked ${outcome.result.ordersChecked} orders and found ${problems.join(", ")}.`);
  }
  assert.deepEqual(requests, [
    "POST /reports", "POST /reports/requests/confirm",
    `GET /reports/${id}`, `GET /reports/${id}`, "POST /reports/requests/confirm"]);
  assert.equal(inserts, 1);
  const saves = requests.filter(request => request === "POST /reports").length;
  console.log(`Sent ${saves} POST to /reports. Both calls to /reports/requests/confirm were read-only.`);
} finally {
  globalThis.fetch = realFetch;
}
