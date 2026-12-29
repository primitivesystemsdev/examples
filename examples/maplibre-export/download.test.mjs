import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const cli = fileURLToPath(new URL("../first-worker.mjs", import.meta.url));
const view = JSON.parse(readFileSync(new URL("./view.json", import.meta.url), "utf8"));
const url = "https://app.test/exports/map-1";

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "map-export-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = name => join(root, name);
  for (const name of ["events.ndjson", "events.mts", "download.mts", "view.json"]) {
    copyFileSync(new URL(name, import.meta.url), file(name));
  }
  function run(args, input, expected = 0) {
    const child = spawnSync(process.execPath, args, { cwd: root, env: {}, input, encoding: "utf8", timeout: 15000 });
    assert.equal(child.status, expected, child.stderr);
    return child;
  }
  run([cli, "--init", "--from", "./events.mts#exportEvents"]);
  const load = name => import(pathToFileURL(file(name)));
  return { file, load, run };
}

test("recover the original view in fresh processes, even after the map moves", async t => {
  const { file, run, load } = fixture(t);
  run(["events.mts"]);
  const input = readFileSync(file("approved.json"));
  const { createDownload } = await load("download.mts");
  const record = { key: "map-1", input };
  const get = () => new Request(url);
  const handle = createDownload(() => record);
  assert.equal((await handle(get())).status, 503);
  assert.equal(existsSync(file("first-job/requests.sqlite")), false);
  assert.equal((await handle(new Request(url, { method: "POST", body: "{}" }))).status, 400);
  run(["download.mts", "POST"]); // Discard the reply.
  writeFileSync(file("view.json"), "{}");
  assert.match(run(["download.mts", "GET"]).stderr, /202 .*pending/);
  run(["download.mts", "GET", "--save"], undefined, 1);
  assert.equal(existsSync(file("events.geojson")), false);
  const changed = createDownload(() => ({ ...record, input: Buffer.concat([input, Buffer.from("\n")]) }));
  assert.equal((await changed(get())).status, 409);

  run(["download.mts", "GET", "--check"], undefined, 1);
  assert.equal(existsSync(file("events.geojson")), false);
  const original = readFileSync(file("events.ndjson"));
  writeFileSync(file("events.ndjson"), original.toString().replace("west", "lost"));
  const pickup = ["first-job/worker.mjs", "work-checked", "map-1"];
  run(pickup, input, 1);
  assert.equal((await handle(get())).status, 202);
  writeFileSync(file("events.ndjson"), original);
  assert.equal(JSON.parse(run(pickup, input).stdout).status, "succeeded");
  rmSync(file("events.ndjson"));
  const reply = await handle(get());
  assert.equal(reply.status, 200);
  assert.equal(reply.headers.get("content-type"), "application/geo+json");
  assert.match(reply.headers.get("content-disposition"), /attachment/);
  assert.match(reply.headers.get("cache-control"), /no-store/);
  const body = await reply.text();
  assert.deepEqual(JSON.parse(body).features.map(f => f.id), ["west", "east"]);
  assert.equal(body.includes("internal"), false);
  assert.match(run(["download.mts", "GET", "--check"], undefined, 1).stderr, /Could not verify/);
  run(["download.mts", "GET", "--save", "--check"], undefined, 1);
  assert.equal(existsSync(file("events.geojson")), false);
  run(["download.mts", "GET", "--save"]);
  assert.equal(readFileSync(file("events.geojson"), "utf8"), body);
  run(["download.mts", "GET", "--save"], undefined, 1);
  const check = ["download.mts", "GET", "--check"];
  assert.equal(run(check).stdout, "Verified events.geojson against the saved export.\n");
  const changedFile = body.replace("west", "lost");
  assert.notEqual(changedFile, body);
  assert.equal(Buffer.byteLength(changedFile), Buffer.byteLength(body));
  writeFileSync(file("events.geojson"), changedFile);
  assert.equal(run(check, undefined, 1).stdout, "");
  assert.equal(readFileSync(file("events.geojson"), "utf8"), changedFile);
  assert.equal((await handle(get())).status, 200);
  let allowed = true;
  const revoked = createDownload(() => {
    if (!allowed) return null;
    allowed = false;
    return record;
  });
  assert.equal((await revoked(get())).status, 404);
});

test("an oversized selection returns a count instead of a truncated download", async t => {
  const { file, run, load } = fixture(t);
  const rows = Array.from({ length: 5000 }, (_, i) =>
    JSON.stringify({ id: String(i), source: view.source, time: view.from + i, lon: 175, lat: -10 }));
  writeFileSync(file("events.ndjson"), rows.join("\n"));
  run(["events.mts"]);
  const input = readFileSync(file("approved.json"));
  assert.ok(input.length < 256);
  run(["download.mts", "POST"]);
  run(["first-job/worker.mjs", "work-checked", "map-1"], input);
  const { createDownload } = await load("download.mts");
  const reply = await createDownload(() => ({ key: "map-1", input }))(new Request(url));
  assert.equal(reply.status, 422);
  assert.equal(reply.headers.has("content-disposition"), false);
  assert.deepEqual(await reply.json(), { status: "narrow_view", matched: 5000, limit: 800 });

  // A new approval for a narrower time window leaves the old count intact.
  const { approvedBytes, snapshotId } = await load("events.mts");
  const subset = approvedBytes({ ...view, until: view.from + 800 }, snapshotId());
  const narrow = createDownload(() => ({ key: "map-2", input: subset }));
  const next = "https://app.test/exports/map-2";
  assert.equal((await narrow(new Request(next, { method: "POST" }))).status, 202);
  run(["first-job/worker.mjs", "work-checked", "map-2"], subset);
  const result = await narrow(new Request(next));
  assert.equal(result.status, 200);
  assert.equal((await result.json()).features.length, 800);
  assert.equal((await createDownload(() => ({ key: "map-1", input }))(new Request(url))).status, 422);
});

test("wrapped bounds, empty views, invalid selections and duplicate events", async t => {
  const { file, load } = fixture(t);
  const { exportEvents } = await load("events.mts");
  const data = file("events.ndjson");
  const query = overrides => exportEvents({ ...view, snapshot: hash("sha256", readFileSync(data)), ...overrides });
  for (const bounds of [[[170, -20], [-170, -10]], [[-190, -20], [-170, -10]]]) {
    assert.deepEqual(query({ bounds }).features.map(f => f.id), ["west", "east"]);
  }
  assert.deepEqual(query({ bounds: [[0, -20], [20, -10]] }).features.map(f => f.id), ["far"]);
  assert.deepEqual(query({ source: "absent" }), { type: "FeatureCollection", features: [] });
  assert.throws(() => query({ until: view.from }));
  assert.throws(() => query({ bounds: [[10, 91], [20, -10]] }));
  writeFileSync(data, readFileSync(data, "utf8").repeat(2));
  assert.throws(() => query({}));
});

test("both signs of the date line survive an inclusive edge in every supported world copy", async t => {
  const { file, load } = fixture(t);
  const { exportEvents, snapshotId } = await load("events.mts");
  const points = [180, -180].map((lon, i) =>
    JSON.stringify({ id: String(i), source: view.source, time: view.from, lon, lat: -17 }));
  writeFileSync(file("events.ndjson"), points.join("\n") + "\n");
  const snapshot = snapshotId();
  for (const [west, east] of [[-540, -530], [-180, -170], [170, 180], [530, 540], [-540, 540]]) {
    const bounds = [[west, -20], [east, -10]];
    assert.deepEqual(exportEvents({ ...view, bounds, snapshot }).features.map(f => f.id), ["0", "1"]);
  }
});
