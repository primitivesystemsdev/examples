import assert from "node:assert/strict";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import { fixture } from "./fixture.mjs";
import { serve } from "./serve.mjs";
import job from "./jobs/link-review.ts";
import manifest from "./jobs/link-review.json" with { type: "json" };
import { input, suggestion } from "./src/lib/notes.mjs";
import { formId, prepare, read, submit } from "./src/lib/report.mjs";

const signal = new AbortController().signal;
for (const field of ["name", "timeoutSeconds", "maxAttempts"]) assert.equal(job[field], manifest[field]);
const expected = { count: 6, best: { a: 2, b: 4, shared: 3 } };
assert.deepEqual(await job.run(input, { signal }), expected);
assert.throws(() => suggestion({ ...expected, best: { a: 0, b: 1, shared: 3 } }));
assert.throws(() => job.input.parse({ ...input, title: "private" }));
assert.throws(() => job.input.parse({ pages: Array(1001).fill(input.pages[0]) }));
assert.throws(() => job.input.parse({ pages: [{ links: [2], topics: [] }, input.pages[0]] }));
assert.equal((await read({ revision: "old" }, {})).state, "stale");
console.log("Job checks passed. The strongest existing link was skipped.");

// A new volume may be initialized for the same job. Recovery must never enqueue there.
async function checkSqliteRecovery() {
  const session = new Map();
  const target = "sqlite/test/edition";
  const row = await prepare(session, target);
  const id = "run_" + row.key.replaceAll("-", "");
  let creates = 0;
  let saved;
  const runs = {
    async create() { creates++; throw new Error("Reply lost"); },
    async get(requested) {
      if (!saved) throw Object.assign(new Error("Different input"), { status: 409 });
      return requested === id ? saved : undefined;
    },
  };
  const jobs = { client: { runs }, target, version: "edition" };
  await submit(session, jobs, formId(row));
  const recover = formId(session.get("review"));
  const receipt = { job: job.name, versionId: jobs.version, id, status: "queued" };
  for (const other of [undefined, { ...receipt, id: "run_" + "a".repeat(32) }, { ...receipt, versionId: "old" }]) {
    saved = other;
    await submit(session, jobs, recover);
    assert.equal(session.get("review").state, "uncertain");
    assert.equal(session.get("review").run, undefined);
  }
  saved = receipt;
  await submit(session, jobs, recover);
  assert.equal(session.get("review").run, id);
  const pending = await read(session.get("review"), jobs);
  assert.match(pending.command, /^node finish-review\.mjs [a-f0-9]{64}$/);
  assert.ok(!pending.command.includes(id.slice(4)));
  assert.equal(creates, 1);
}
await checkSqliteRecovery();
await import("./check-pickup.mjs");

async function close(server) {
  server.close();
  await once(server, "close");
}

async function exercise(limited, hostedCopy = false) {
  const local = await fixture({ limited, delay: 350 });
  // Exercise the hosted wording with the same loopback client and no project credentials.
  const jobs = hostedCopy
    ? { ...local.jobs, target: "prj_" + "1".repeat(32) + "/" + local.jobs.version }
    : local.jobs;
  const app = await serve(jobs);
  const url = "http://127.0.0.1:" + app.address().port;
  const get = (cookie = "", path = "/") => fetch(url + path, { headers: { cookie } });
  const post = (page, cookie, origin = url) => {
    const action = page.match(/<form[^>]*action="([^"]+)"/)[1];
    const review = page.match(/name="review" value="([^"]+)"/)[1];
    return fetch(new URL(action, url), {
      method: "POST", headers: { cookie, origin }, body: new URLSearchParams({ review }), redirect: "manual",
    });
  };
  try {
    const first = await get();
    const session = first.headers.get("set-cookie");
    assert.match(session, /HttpOnly/i);
    const cookie = session.split(";")[0];
    const html = await first.text();
    assert.match(html, /data-state="ready"/);
    assert.equal((await post(html, cookie, "https://outside.invalid")).status, 403);
    assert.equal(local.requests.length, 0);
    const submit = async (page = html, owner = cookie, location = "/") => {
      const r = await post(page, owner);
      assert.equal(r.status, 303, await r.text());
      assert.equal(r.headers.get("location"), location);
    };
    const state = async (expectedState, owner = cookie) => {
      const r = await get(owner);
      assert.match(r.headers.get("cache-control"), /no-store/);
      const page = await r.text();
      assert.equal(page.match(/data-state="([^"]+)"/)?.[1], expectedState);
      assert(!page.includes(local.token) && !page.includes(local.requests[0].key));
      assert.doesNotMatch(page, /run_[a-f0-9]{32}|<script\b/);
      return page;
    };
    await submit();
    assert.equal(local.requests.length, 1);
    if (limited) {
      await state("limited");
      await submit(html, cookie, "/?changed");
      assert.equal(local.requests.length, 1);
      console.log("HTTP 429 stopped the session. No second submission.");
      return;
    }
    await state("uncertain");
    assert.match(await (await get(cookie, "/notes")).text(), /Packing for dawn/);
    const recovery = await state("uncertain");
    if (hostedCopy) {
      assert.match(recovery, /If you have a run ID, check it instead/);
      assert.match(recovery, /Retry submission \(may spend credit\)/);
      assert.doesNotMatch(recovery, /Recover this request/);
    } else {
      assert.match(recovery, /Recover this request/);
      assert.doesNotMatch(recovery, /may spend credit/);
    }
    const fresh = (await get()).headers.get("set-cookie").split(";")[0];
    await submit(recovery, fresh, "/?changed");
    await submit(html, cookie, "/?changed");
    assert.match(await (await get(fresh, "/?changed")).text(), /This form is out of date/);
    await state("ready", fresh);
    assert.equal(local.requests.length, 1);
    await submit(recovery);
    assert.equal(local.requests.length, 2);
    assert.deepEqual(local.requests[0], local.requests[1]);
    assert.deepEqual(JSON.parse(local.requests[0].body), { input });
    assert.equal(local.runs.size, 1);
    await sleep(400);
    const done = await state("done");
    assert.match(done, /Night portraits ↔ A steady portrait/);
    await state("ready", "");
    await submit(recovery, cookie, "/?changed");
    assert.equal(local.requests.length, 2);
    const { run } = [...local.runs.values()][0];
    run.output = { count: 6, best: { a: 0, b: 1, shared: 3 } };
    await state("review");
    run.output = expected;
    run.versionId = "ver_" + "c".repeat(32);
    await state("review");
    console.log("Two identical POSTs, one run. Recovered after navigation. Other session isolated.");
  } finally {
    await close(app);
    await close(local.server);
  }
}
await exercise(false);
await exercise(true);
await exercise(false, true);

// Exercise the optional SDK configuration without a network transport or real credentials.
const { hosted } = await import("./service.mjs");
const { mock } = await import("node:test");
const workspaceId = "ws_" + "1".repeat(32);
const projectId = "prj_" + "2".repeat(32);
const version = "ver_" + "3".repeat(32);
const credentials = { workspaceId, projectId, version, apiKey: "synthetic" };
// Rebuild this single-file job with the 0.2.0 preview settings. A stale pin must fail.
const { build } = await import("esbuild");
const { hash } = await import("node:crypto");
const bundle = await build({
  entryPoints: ["jobs/link-review.ts"], platform: "node", target: "node24",
  bundle: true, minify: true, write: false, format: "esm", tsconfigRaw: {}, legalComments: "none",
});
// JSON object order can change when the service reads the schema from storage.
const { properties, ...schema } = manifest.inputSchema;
const reviewed = {
  id: version, name: job.name, active: true, createdAt: "2026-01-15T12:00:00.000Z",
  digest: hash("sha256", bundle.outputFiles[0].contents),
  timeoutSeconds: job.timeoutSeconds, maxAttempts: job.maxAttempts,
  inputSchema: { properties, ...schema },
};
let current = reviewed;
const intercept = mock.method(globalThis, "fetch", async (url, init) => {
  assert.equal(init.method, "GET");
  assert.equal(init.headers.authorization, "Bearer synthetic");
  if (url === "https://primitivesystems.dev/v1/me") return Response.json({
    workspaceId, projectId, scopes: ["run", "read"], environment: "development",
  });
  assert.equal(url, "https://primitivesystems.dev/v1/jobs");
  return Response.json({ items: [{
    name: job.name, activeVersionId: version, versions: [current],
  }] });
});
try {
  assert.equal((await hosted(credentials)).target, projectId + "/" + version);
  await assert.rejects(hosted({ ...credentials, projectId: "prj_" + "4".repeat(32) }), /project/);
  await assert.rejects(hosted({ ...credentials, version: "ver_" + "5".repeat(32) }), /active job/);
  const changed = structuredClone(reviewed.inputSchema);
  changed.properties.pages.items.properties.links.maxItems++;
  for (const [override, reason] of [
    [{ active: false }, /active job/], [{ name: "other" }, /active job/],
    [{ timeoutSeconds: 121 }, /settings/], [{ maxAttempts: 1 }, /settings/],
    [{ digest: "f".repeat(64) }, /digest/], [{ digest: undefined }, /digest/],
    [{ inputSchema: changed }, /schema/], [{ inputSchema: undefined }, /schema/],
  ]) {
    current = { ...reviewed, ...override };
    await assert.rejects(hosted(credentials), reason);
  }
  assert.ok(intercept.mock.calls.every(({ arguments: [, init] }) => init.method === "GET"));
  console.log("Hosted version, digest and schema checked with in-memory reads only.");
} finally {
  intercept.mock.restore();
}
