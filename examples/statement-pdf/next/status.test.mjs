import assert from "node:assert/strict";
import { test } from "node:test";
import { getStatement } from "./status.mjs";

const KIB = 1024;
const path = "/api/statements/AC-00102/r1/pdf";
const bytes = new TextEncoder().encode("%PDF-1.7\nsynthetic\n%%EOF\n");

const pdf = (body = bytes, headers = {}) =>
  new Response(body, { headers: { "Content-Type": "application/pdf", ...headers } });

// With no read-ahead, pull runs only when the helper reads.
const stream = source => new ReadableStream(source, { highWaterMark: 0 });

function server(...replies) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    const reply = replies.shift();
    if (reply instanceof Error) throw reply;
    return reply;
  };
  return { calls, fetchImpl };
}

// Every result must be safe to show, including failures.
async function click(options) {
  const result = await getStatement({ account: "AC-00102", revision: "r1", ...options });
  assert.equal(typeof result.message, "string");
  assert.doesNotMatch(result.message, /secret|submit|request|regenerate|generate|create|new job/i);
  assert.deepEqual(Object.keys(result),
    result.state === "ready" ? ["state", "message", "blob", "filename"] : ["state", "message"]);
  return result;
}

test("a lost response is unknown and a second click gets the PDF", async () => {
  const { calls, fetchImpl } = server(new TypeError("secret socket detail"), pdf());

  assert.equal((await click({ fetchImpl })).state, "unknown");
  assert.equal(calls.length, 1, "no automatic retry");

  const result = await click({ fetchImpl });
  assert.equal(result.state, "ready");
  assert.equal(result.filename, "statement-AC-00102-r1.pdf");
  assert.equal(result.blob.type, "application/pdf");
  assert.deepEqual(new Uint8Array(await result.blob.arrayBuffer()), bytes);

  const init = {
    method: "GET", mode: "same-origin", credentials: "same-origin",
    cache: "no-store", redirect: "manual", signal: undefined,
  };
  assert.deepEqual(calls, [{ url: path, init }, { url: path, init }]);
});

test("each status has its own state and message", async () => {
  const seen = new Set();
  const expected = [
    [202, "pending"], [401, "signin"], [404, "unavailable"], [409, "review"],
    [410, "expired"], [500, "unknown"], [503, "unverified"],
  ];
  for (const [status, state] of expected) {
    const { calls, fetchImpl } = server(new Response("secret server text", { status }));
    const result = await click({ fetchImpl });
    assert.equal(result.state, state, String(status));
    assert.equal(calls.length, 1);
    seen.add(result.message);
  }
  assert.equal(seen.size, expected.length);

  for (const status of [206, 403, 502]) {
    const reply = new Response(bytes, { status, headers: { "Content-Type": "application/pdf" } });
    assert.equal((await click(server(reply))).state, "unknown", String(status));
  }
});

test("malformed paths never reach the network", async () => {
  const { calls, fetchImpl } = server();
  const bad = {
    account: ["AC-102", "ac-00102", "AC-00102\n", "AC-00102/..", ["AC-00102"], null],
    revision: ["", "../r1", "r1?x=1", "r%2F1", "r1\n", "r".repeat(65), 1],
    basePath: ["/", "app", "/app/", "/../app", "/app?x=1", "//evil", "https://evil.example", null],
  };
  for (const [key, values] of Object.entries(bad)) {
    for (const value of values) {
      assert.equal((await click({ fetchImpl, [key]: value })).state, "invalid", `${key} ${value}`);
    }
  }
  assert.equal(calls.length, 0);
});

test("a simple deployment prefix is kept", async () => {
  const { calls, fetchImpl } = server(pdf());
  assert.equal((await click({ fetchImpl, basePath: "/shop/eu-1" })).state, "ready");
  assert.equal(calls[0].url, `/shop/eu-1${path}`);
});

test("login pages and redirects ask the user to sign in", async () => {
  const html = new Response("<h1>secret login</h1>", { headers: { "Content-Type": "text/html; charset=utf-8" } });
  const redirect = new Response(null, { status: 302, headers: { Location: "/login" } });
  const opaque = { type: "opaqueredirect", redirected: false, status: 0, headers: new Headers(), body: null };
  for (const reply of [html, redirect, opaque]) {
    assert.equal((await click(server(reply))).state, "signin");
  }
});

test("a 200 that is not a PDF is rejected", async () => {
  const replies = [
    new Response(bytes, { headers: { "Content-Type": "application/octet-stream" } }),
    new Response(bytes),
    pdf("<h1>secret login</h1>"),
    pdf(new Uint8Array()),
    pdf(null),
  ];
  for (const reply of replies) assert.equal((await click(server(reply))).state, "rejected");
});

test("the size limit covers declared and streamed bytes", async () => {
  let pulls = 0;
  let cancels = 0;
  const endless = () => stream({
    pull(controller) { pulls++; controller.enqueue(new Uint8Array(64 * KIB)); },
    cancel() { cancels++; },
  });

  const declared = pdf(endless(), { "Content-Length": String(256 * KIB + 1) });
  assert.equal((await click(server(declared))).state, "rejected");
  assert.equal(pulls, 0);
  assert.equal(cancels, 1);

  assert.equal((await click(server(pdf(endless())))).state, "rejected");
  assert.ok(pulls <= 5, "stops at the first chunk over the limit");
  assert.equal(cancels, 2);

  const full = new Uint8Array(256 * KIB);
  full.set(bytes);
  full.set(bytes.subarray(-6), full.length - 6);
  const result = await click(server(pdf(full)));
  assert.equal(result.state, "ready");
  assert.equal(result.blob.size, 256 * KIB);
});

test("an interrupted body is unknown and yields no file", async () => {
  let pulls = 0;
  const broken = stream({
    pull(controller) {
      if (pulls++) controller.error(new TypeError("secret reset"));
      else controller.enqueue(bytes);
    },
  });
  assert.equal((await click(server(pdf(broken)))).state, "unknown");

  // A clean EOF halfway through the PDF can lack a length header.
  const truncated = pdf(bytes.subarray(0, bytes.length - 6));
  assert.equal((await click(server(truncated))).state, "unknown");

  const short = pdf(bytes, { "Content-Length": String(bytes.length + 1) });
  assert.equal((await click(server(short))).state, "unknown");
});

test("the length of a compressed reply is not compared with decoded bytes", async () => {
  const reply = pdf(bytes, { "Content-Encoding": "gzip", "Content-Length": "5" });
  assert.equal((await click(server(reply))).state, "ready");
});

test("cancelling before the click sends nothing", async () => {
  const { calls, fetchImpl } = server(pdf());
  assert.equal((await click({ fetchImpl, signal: AbortSignal.abort() })).state, "cancelled");
  assert.equal(calls.length, 0);
});

test("cancelling while waiting for a reply stops the fetch", async () => {
  const cancel = new AbortController();
  const fetchImpl = (url, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
  const pending = click({ fetchImpl, signal: cancel.signal });
  cancel.abort();
  assert.equal((await pending).state, "cancelled");
});

test("stopping mid-body closes the stream and a timeout stays unknown", async () => {
  for (const [reason, state] of [
    [undefined, "cancelled"],
    [new DOMException("secret timeout", "TimeoutError"), "unknown"],
  ]) {
    const cancel = new AbortController();
    let closed = false;
    const stalled = stream({
      pull() { cancel.abort(reason); },
      cancel() { closed = true; },
    });
    const { fetchImpl } = server(pdf(stalled));
    assert.equal((await click({ fetchImpl, signal: cancel.signal })).state, state);
    assert.equal(closed, true);
  }
});
