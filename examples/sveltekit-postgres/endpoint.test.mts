import assert from "node:assert/strict";
import { test } from "node:test";
import { handleReportRequest } from "../postgres-worker/route.mjs";
import { createReportEndpoint } from "./endpoint.ts";

const origin = "https://app.example";
const reports = "/reports";
const confirm = "/reports/requests/confirm";
const job = '{"id":"one","input":{"month":"2026-11"}}';

const alice = async () => "alice";
const mustNotRun = async () => assert.fail("must not run");
// These cases end before the database. Reaching it would return 503.
const withoutPool = (request: Request, owner: string | null) =>
  handleReportRequest(request, owner, undefined as never);

function post(path: string, from: string | null = origin, body: BodyInit = job) {
  const headers = new Headers({ "content-type": "application/json" });
  if (from !== null) headers.set("origin", from);
  const init = { method: "POST", headers, body, duplex: "half" } as RequestInit;
  return { request: new Request(new URL(path, origin), init) };
}

async function expect(response: Promise<Response>, code: number, body: object) {
  const reply = await response;
  assert.equal(reply.status, code);
  assert.equal(reply.headers.get("cache-control"), "no-store");
  assert.deepEqual(await reply.json(), body);
}

test("refuse a cross-site POST before authorization or reading", async () => {
  const endpoint = createReportEndpoint({ origin, authorize: mustNotRun, handle: mustNotRun });
  for (const path of [reports, confirm, "https://evil.example/reports"]) {
    for (const from of [null, "null", "https://evil.example", "http://app.example", origin + ".evil.example"]) {
      const event = post(path, from);
      await expect(endpoint(event), 403, { error: "forbidden" });
      assert.equal(event.request.bodyUsed, false);
    }
  }
});

test("fail closed without an authorized owner", async () => {
  const signedOut = createReportEndpoint({ origin, authorize: async () => null, handle: withoutPool });
  const broken = createReportEndpoint({
    origin, authorize: async () => { throw new Error("private detail"); }, handle: mustNotRun,
  });
  for (const make of [
    () => post(reports),
    () => post(confirm),
    () => ({ request: new Request(origin + "/reports/one") }),
  ]) {
    const first = make();
    await expect(signedOut(first), 401, { error: "unauthenticated" });
    assert.equal(first.request.bodyUsed, false);
    const second = make();
    await expect(broken(second), 503, { status: "unknown" });
    assert.equal(second.request.bodyUsed, false);
  }
});

test("keep exact validation and reject an owner in the body", async () => {
  const endpoint = createReportEndpoint({ origin, authorize: alice, handle: withoutPool });
  for (const path of [reports, confirm]) {
    for (const body of [
      '{"id":"one","owner":"bob","input":{"month":"2026-11"}}',
      '{"id":"one","input":{"month":"2026-11","month":"2026-12"}}',
      '{"id":"one","input":{"month":"2026-13"}}',
    ]) await expect(endpoint(post(path, origin, body)), 400, { error: "invalid_request" });
  }
});

test("leave the body streaming so the handler can stop an oversized upload", async () => {
  const endpoint = createReportEndpoint({ origin, authorize: alice, handle: withoutPool });
  let cancelled = false;
  const body = new ReadableStream({
    pull(controller) { controller.enqueue(new Uint8Array(8192)); },
    cancel() { cancelled = true; },
  });
  await expect(endpoint(post(reports, origin, body)), 413, { error: "too_large" });
  assert.equal(cancelled, true);
});

test("after a lost reply, confirm the same bytes and recheck access", async () => {
  const replies = [
    Response.json({ status: "unknown" }, { status: 503 }),
    Response.json({ status: "pending" }, {
      status: 202, headers: { location: "/reports/one", "retry-after": "2" },
    }),
  ];
  const seen: unknown[] = [];
  let owner: string | null = "alice";
  const endpoint = createReportEndpoint({
    origin,
    authorize: async () => owner,
    handle: async (request, account) => {
      if (account === null) return withoutPool(request, account);
      seen.push([new URL(request.url).pathname, account, await request.text()]);
      return replies[seen.length - 1];
    },
  });

  assert.equal(await endpoint(post(reports)), replies[0]);
  assert.equal(await endpoint(post(confirm)), replies[1]);
  assert.deepEqual(seen, [[reports, "alice", job], [confirm, "alice", job]]);

  owner = null; // Access was revoked after the confirmation.
  await expect(endpoint({ request: new Request(origin + "/reports/one") }), 401, { error: "unauthenticated" });
  assert.equal(seen.length, 2);
});
