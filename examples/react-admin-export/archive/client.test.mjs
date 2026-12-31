import assert from "node:assert/strict";
import test from "node:test";
import { archiveClient } from "./client.mjs";

const reply = (body, status, type, name) => new Response(body, { status, headers: {
  "content-type": type, ...(name && { "content-disposition": `attachment; filename="${name}"` }),
} });
const json = (status, value) => reply(JSON.stringify({ status: value }), status, "application/json");
const zip = (name = "posts.zip") => reply("zip bytes", 200, "application/zip", name);
const lost = () => { throw new TypeError("Connection lost"); };
const lostBody = (status, type, name) => reply(new ReadableStream({
  start(controller) { controller.error(new TypeError("Body lost")); },
}), status, type, name);

async function run(action, replies, methods) {
  const calls = [];
  const client = archiveClient(async (...args) => { calls.push(args); return replies.shift()(); });
  const [outcome] = await Promise.allSettled([client[action]()]);
  assert.deepEqual(calls, methods.map((method) =>
    ["/exports/posts.zip", { method, cache: "no-store", redirect: "error" }]));
  if (outcome.status === "fulfilled") return outcome.value;
  assert.equal(outcome.reason.message, "Archive unconfirmed.");
}

test("request sends one POST and returns only its status", async () => {
  for (const [code, status] of [[202, "pending"], [200, "succeeded"]]) {
    assert.deepEqual(await run("request", [() => json(code, status)], ["POST"]), { status });
  }
});

test("a lost POST or body gets one GET", async () => {
  for (const first of [lost, () => lostBody(202, "application/json")]) {
    const pending = await run("request", [first, () => json(202, "pending")], ["POST", "GET"]);
    assert.deepEqual(pending, { status: "pending" });
    assert.equal(await (await run("request", [first, zip], ["POST", "GET"])).blob.text(), "zip bytes");
    assert.equal(await run("request", [first, lost], ["POST", "GET"]), undefined);
  }
});

test("a fresh client checks with one GET", async () => {
  assert.deepEqual(await run("check", [() => json(202, "pending")], ["GET"]), { status: "pending" });
  const { status, blob } = await run("check", [zip], ["GET"]);
  assert.equal(status, "succeeded");
  assert.ok(blob instanceof Blob);
  assert.equal(await blob.text(), "zip bytes");
  for (const failed of [lost, () => lostBody(200, "application/zip", "posts.zip")]) {
    assert.equal(await run("check", [failed], ["GET"]), undefined);
  }
});

test("other responses stay unconfirmed without another request", async () => {
  const others = [() => reply("<p>Sign in</p>", 200, "text/html"), () => json(404, "expired"),
    () => json(503, "pending"), () => json(202, "succeeded"), () => zip("other.zip")];
  for (const other of others) {
    assert.equal(await run("request", [other], ["POST"]), undefined);
    assert.equal(await run("check", [other], ["GET"]), undefined);
  }
  assert.equal(await run("request", [zip], ["POST"]), undefined);
  assert.equal(await run("check", [() => json(200, "succeeded")], ["GET"]), undefined);
});
