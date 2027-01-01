import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { waitForSleep } from "@workflow/vitest";
import { getRun, start } from "workflow/api";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { checkSaved, status, submit } from "./handler";
import { find, withStore } from "./store";
import { inventory } from "./inventory";

vi.mock("workflow/api", { spy: true });

const report = { trials: 100_000, stockouts: 49_415, totalShortfall: 1_319_085 };
const receipt = { id: "run_demo", job: "inventory" };
const owner = "team-a";
const request = "forecast-1";
const unconfirmed = { state: "check_unconfirmed" };
let dir: string;
const posts: { key: unknown; body: string }[] = [];
const replies: (object | null)[] = [];
let dropFirst = false;
let reads = 0;
const accepted = new Map<string, string>();

const server = createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json");
  if (req.method === "POST" && req.url === "/v1/jobs/inventory/runs") {
    let body = "";
    for await (const chunk of req) body += chunk;
    const key = req.headers["idempotency-key"];
    if (typeof key !== "string" || !key) return res.writeHead(400).end();
    if (accepted.has(key) && accepted.get(key) !== body) return res.writeHead(409).end();
    accepted.set(key, body);
    posts.push({ key, body });
    if (dropFirst && posts.length === 1) return res.destroy();
    return res.end(JSON.stringify({ ...receipt, status: "queued" }));
  }
  if (req.method === "GET" && req.url === "/v1/runs/run_demo") {
    const next = replies[reads++];
    if (next === null) return res.writeHead(503).end();
    return res.end(JSON.stringify({ ...receipt, ...next }));
  }
  res.writeHead(400).end();
});

beforeEach(async () => {
  reads = posts.length = replies.length = 0;
  dropFirst = false;
  accepted.clear();
  dir = mkdtempSync(join(tmpdir(), "inventory-"));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Expected a TCP port");
  vi.stubEnv("INVENTORY_TEST_DB", join(dir, "requests.db"));
  vi.stubEnv("INVENTORY_TEST_PORT", String(address.port));
});

afterEach(async () => {
  await new Promise<void>(resolve => server.close(() => resolve()));
  vi.unstubAllEnvs();
  rmSync(dir, { recursive: true, force: true });
});

function savedRun() {
  return getRun(find(owner, request)!.workflow!);
}

function reserve(ticket: string, id: string | null = null) {
  withStore(db => db.prepare(
    "INSERT INTO requests (owner, request, stock, ticket, created, receipt) VALUES (?, ?, 300, ?, ?, ?)"
  ).run(owner, request, ticket, Date.now(), id));
}

async function expectCheck(code: number, body: object | null, who = owner, what = request) {
  const response = await checkSaved(who, what);
  expect(response.status).toBe(code);
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  const text = await response.text();
  expect(text ? JSON.parse(text) : null).toEqual(body);
}

it("returns 202, retries a lost reply with the same key and wakes to read the report", async () => {
  dropFirst = true;
  replies.push({ status: "running" }, { status: "succeeded", output: report });
  expect((await submit(owner, request, 300)).status).toBe(202);
  const run = savedRun();
  const sleep = await waitForSleep(run);
  expect(posts).toHaveLength(2);
  expect(accepted.size).toBe(1);
  expect(posts[1]).toEqual(posts[0]);
  expect(JSON.parse(posts[0].body)).toEqual({ input: { seed: 41, stock: 300, trials: 100_000 } });
  expect(reads).toBe(1);
  expect((await status("team-b", request)).status).toBe(404);
  await expect((await status(owner, request)).json()).resolves.toMatchObject({ receipt: receipt.id });
  expect((await submit(owner, request, 301)).status).toBe(409);
  expect((await submit(owner, request, 300)).status).toBe(202);
  expect(savedRun().runId).toBe(run.runId);
  await run.wakeUp({ correlationIds: [sleep] });
  await run.returnValue;
  expect(await (await status(owner, request)).json()).toEqual({
    state: "completed", receipt: receipt.id,
    result: { outcome: "report", stockouts: report.stockouts, trials: report.trials },
  });
  expect(reads).toBe(2);
  expect(posts).toHaveLength(2);
});

it.each([
  ["failed", "failed"],
  ["succeeded", "result_unavailable"],
])("keeps %s with no output distinct from a usable report", async (state, outcome) => {
  replies.push({ status: state, output: null });
  await submit(owner, request, 300);
  expect(await savedRun().returnValue).toEqual({ outcome });
  expect(reads).toBe(1);
  expect(posts).toHaveLength(1);
});

it("preserves the reservation when start fails and waits for reconciliation", async () => {
  const enqueue = vi.mocked(start).mockClear().mockRejectedValueOnce(new Error("lost"));
  try {
    for (let i = 0; i < 2; i++) {
      const response = await submit(owner, request, 300);
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ state: "start_unconfirmed" });
    }
    expect(enqueue).toHaveBeenCalledOnce();
    expect(await (await status(owner, request)).json()).toEqual({ state: "start_unconfirmed" });
    expect(posts).toHaveLength(0);
  } finally {
    enqueue.mockClear();
  }
});

it("retries a 503 read without a second submit and saves a missing workflow acknowledgement", async () => {
  // Model the gap between reserving the request and recording the start response.
  const ticket = "saved-request";
  reserve(ticket);
  expect((await submit(owner, request, 300)).status).toBe(503);
  replies.push(null, { status: "succeeded", output: report });
  const run = await start(inventory, [ticket]);
  expect(await run.returnValue).toMatchObject({ outcome: "report" });
  expect(savedRun().runId).toBe(run.runId);
  expect(reads).toBe(2);
  expect(posts).toHaveLength(1);
});

it("stops after three polls, then reads a late success without starting again", async () => {
  replies.push({ status: "queued" }, { status: "retry_wait" }, { status: "running" });
  await submit(owner, request, 300);
  const run = savedRun();
  for (let i = 0; i < 2; i++) {
    const sleep = await waitForSleep(run);
    await run.wakeUp({ correlationIds: [sleep] });
  }
  expect(await run.returnValue).toEqual({ outcome: "still_pending" });
  expect(find(owner, request)?.receipt).toBe(receipt.id);
  expect((await submit(owner, request, 300)).status).toBe(202);
  expect(reads).toBe(3);

  replies.push(null, { status: "running" }, { status: "succeeded", output: report });
  vi.mocked(start).mockClear();
  vi.mocked(getRun).mockClear();
  await expectCheck(503, unconfirmed);
  expect(reads).toBe(4);
  await expectCheck(202, { outcome: "still_pending" });
  expect(reads).toBe(5);
  await expectCheck(200, {
    outcome: "report", stockouts: report.stockouts, trials: report.trials,
  });
  expect(reads).toBe(6);
  expect(start).not.toHaveBeenCalled();
  expect(getRun).not.toHaveBeenCalled();
  expect(savedRun().runId).toBe(run.runId);
  expect(await (await status(owner, request)).json()).toEqual({
    state: "completed", receipt: receipt.id, result: { outcome: "still_pending" },
  });
  expect(reads).toBe(6);
  expect(posts).toHaveLength(1);
});

it.each<[string, object, number, object]>([
  ["a pending cancellation", { status: "cancel_requested" }, 202, { outcome: "still_pending" }],
  ["a failed job", { status: "failed", output: report }, 200, { outcome: "failed" }],
  ["a cancelled job", { status: "cancelled" }, 200, { outcome: "cancelled" }],
  ["a timed out job", { status: "timed_out" }, 200, { outcome: "timed_out" }],
  ["an invalid count", { status: "succeeded", output: { ...report, stockouts: 100_001 } },
    200, { outcome: "result_unavailable" }],
  ["a blank receipt", { id: "  ", status: "succeeded", output: report }, 502, unconfirmed],
  ["another run", { id: "run_other", status: "succeeded", output: report }, 502, unconfirmed],
  ["another job", { job: "other", status: "succeeded", output: report }, 502, unconfirmed],
  ["an unknown status", { status: "paused", output: report }, 502, unconfirmed],
])("checks %s with one read and no submit", async (_name, reply, code, body) => {
  reserve("saved-request", receipt.id);
  replies.push(reply);
  await expectCheck(code, body);
  expect(reads).toBe(1);
  expect(posts).toHaveLength(0);
});

it("does not read without a session or an owned request", async () => {
  reserve("saved-request", receipt.id);
  await expectCheck(401, null, "");
  await expectCheck(401, null, "  ");
  expect((await status("  ", request)).status).toBe(401);
  expect((await submit("  ", request, 300)).status).toBe(400);
  await expectCheck(404, null, "team-b");
  await expectCheck(404, null, owner, "forecast-2");
  expect(reads).toBe(0);
  expect(posts).toHaveLength(0);
});

it("does not read or submit when the receipt is missing", async () => {
  reserve("saved-request");
  await expectCheck(503, unconfirmed);
  expect(reads).toBe(0);
  expect(posts).toHaveLength(0);
});
