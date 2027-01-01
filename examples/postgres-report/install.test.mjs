// Run from the checkout with node --test examples/postgres-report/install.test.mjs.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const init = [fileURLToPath(new URL("../first-worker.mjs", import.meta.url)), "--init", "--postgres", "--report"];
const entry = "./src/bills.mts#buildReport";
const loader = "postgres-worker/server/report.mjs";
const source = `import { appendFileSync } from "node:fs";
const log = new URL("./events", import.meta.url);
appendFileSync(log, "loaded");
export async function buildReport(_db: unknown) {
  appendFileSync(log, "called");
  return { cents: 125 };
}
export { buildReport as secondReport };
`;

function project(t, code = source) {
  const root = mkdtempSync(join(tmpdir(), "report-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "src"));
  writeFileSync(join(root, "src/bills.mts"), code);
  return root;
}

function run(cwd, status, ...args) {
  const result = spawnSync(process.execPath, args, { cwd, env: {}, encoding: "utf8", timeout: 10000 });
  if (result.error) throw result.error;
  assert.equal(result.status, status, result.stderr || args.join(" "));
  return result.stdout;
}

const read = (dir, file) => readFileSync(join(dir, file), "utf8");
const names = dir => readdirSync(dir).sort();

test("setup copies the report without importing it, and the offline loader checks the copy first", t => {
  const root = project(t);
  const worker = join(root, "postgres-worker");
  const server = join(worker, "server");
  run(root, 0, ...init, entry);
  assert.deepEqual(names(root), ["postgres-worker", "src"]);
  assert.deepEqual(names(join(root, "src")), ["bills.mts"]);
  assert.deepEqual(names(worker), ["LICENSE", "README.md", "check-job-input.mjs", "package.json", "server"]);
  assert.deepEqual(names(server), [
    "demo.mjs", "job.json", "pool.mjs", "query.mts", "queue.d.mts", "queue.mjs",
    "read.mjs", "report.mjs", "schema.sql", "service.mjs",
  ]);
  assert.equal(read(root, "src/bills.mts"), source);
  assert.equal(read(server, "query.mts"), source);
  const job = JSON.parse(read(server, "job.json"));
  assert.equal(job.exportName, "buildReport");
  assert.equal(job.sha256, hash("sha256", source));
  assert.match(read(server, "service.mjs"), /["']\.\/report\.mjs["']/);

  writeFileSync(join(root, "src/bills.mts"), 'throw new Error("original edited");');
  run(root, 1, ...init, entry);
  assert.equal(read(server, "query.mts"), source);
  assert.deepEqual(JSON.parse(read(server, "job.json")), job);
  const loaded = JSON.parse(run(root, 0, loader));
  assert.equal(loaded.status, "loaded");
  assert.equal(loaded.schema, job.schema);
  assert.equal(read(server, "events"), "loaded");

  // A same-size edit must fail before the import can append another event.
  writeFileSync(join(server, "query.mts"), source.replace("125", "126"));
  run(root, 1, loader);
  assert.equal(read(server, "events"), "loaded");
});

test("a Next.js route file keeps the same report and schema as a plain path", t => {
  const root = project(t, "throw new Error('wrong file')");
  const dir = "src/app/(finance)/reports/[id]";
  mkdirSync(join(root, dir), { recursive: true });
  writeFileSync(join(root, dir, "bills.mts"), source);
  run(root, 0, ...init, "./" + dir + "/bills.mts#buildReport");
  const plain = project(t);
  run(plain, 0, ...init, entry);
  for (const file of ["query.mts", "job.json", "schema.sql"]) {
    const path = "postgres-worker/server/" + file;
    assert.equal(read(root, path), read(plain, path));
  }
  assert.equal(existsSync(join(root, dir, "events")), false);
  assert.equal(JSON.parse(run(root, 0, loader)).status, "loaded");
});

test("the bundled bills trial uses the same queue as the guide without reading the caller's module", t => {
  const args = [...init.slice(0, -1), "--bills"];
  const root = project(t);
  writeFileSync(join(root, "bills.mts"), source);
  for (const extra of [["--report", entry], ["--nextjs"], ["--separate-state"]]) {
    run(root, 2, ...args, ...extra);
  }
  assert.deepEqual(names(root), ["bills.mts", "src"]);

  const sample = readFileSync(new URL("./compose/bills.mts", import.meta.url), "utf8");
  const manual = project(t, sample);
  run(manual, 0, ...init, entry);
  run(root, 0, ...args);
  assert.equal(read(root, "bills.mts"), source);
  for (const name of ["query.mts", "job.json", "schema.sql", "queue.mjs"]) {
    const file = "postgres-worker/server/" + name;
    assert.equal(read(root, file), read(manual, file));
  }
  const file = "postgres-worker/server/query.mts";
  writeFileSync(join(root, file), "// local edit");
  run(root, 1, ...args);
  assert.equal(read(root, file), "// local edit");
});

test("reopening a live query points back to the original receipt without creating a nested worker", t => {
  const root = project(t);
  run(root, 0, ...init, entry);
  const worker = join(root, "postgres-worker");
  const server = join(worker, "server");
  const job = read(server, "job.json");
  rmSync(join(root, "src/bills.mts"));
  for (const [cwd, ...args] of [
    [worker, "--bills"],
    [worker],
    [server],
    [worker, "--nextjs"],
    [server, "--tanstack"],
    [server, "--report", "./query.mts#secondReport"],
    [root, "--report", entry],
  ]) {
    const retry = spawnSync(process.execPath, [...init.slice(0, -1), ...args], {
      cwd, env: {}, encoding: "utf8", timeout: 10000,
    });
    assert.equal(retry.status, 1, retry.stderr);
    assert.equal(retry.stdout, "");
    assert.match(retry.stderr, /different queue.*confirm.*original worker, database, owner, ID and input.*Do not resubmit/);
    assert.doesNotMatch(retry.stderr, /choose another working directory/);
  }
  const plain = spawnSync(process.execPath, init.slice(0, -1), { cwd: root, env: {}, encoding: "utf8", timeout: 10000 });
  assert.equal(plain.status, 1, plain.stderr);
  assert.equal(plain.stdout, "");
  assert.match(plain.stderr, /Keep it intact.*confirm the original owner, ID and input.*same worker, schema and primary.*Do not resubmit/);
  assert.doesNotMatch(plain.stderr, /choose another working directory/);
  assert.equal(existsSync(join(worker, "postgres-worker")), false);
  assert.equal(existsSync(join(server, "postgres-worker")), false);
  assert.equal(existsSync(join(server, "events")), false);
  assert.equal(read(server, "job.json"), job);
});

test("the SQL and queue share a schema specific to both source and export", t => {
  function installSchema(code, spec) {
    const root = project(t, code);
    run(root, 0, ...init, spec);
    const server = join(root, "postgres-worker/server");
    const { schema } = JSON.parse(read(server, "job.json"));
    assert.match(schema, /^[a-z][a-z0-9_]{0,62}$/);
    assert.notEqual(schema, "primitive_reports");
    assert.equal(read(server, "schema.sql").match(/\bCREATE\s+SCHEMA\s+(\w+)/i)?.[1], schema);
    for (const file of ["schema.sql", "queue.mjs"]) {
      const tables = read(server, file).match(/\b\w+\.jobs\b/g);
      assert.deepEqual(new Set(tables), new Set([`${schema}.jobs`]));
    }
    return schema;
  }
  const original = installSchema(source, entry);
  assert.equal(installSchema(source, entry), original);
  const renamed = installSchema(source, "./src/bills.mts#secondReport");
  const edited = installSchema(source.replace("125", "126"), entry);
  assert.equal(new Set([original, renamed, edited]).size, 3);
});

test("a restart with a different report's queue must stop before loading code or opening a pool", t => {
  const root = project(t);
  const other = project(t);
  run(root, 0, ...init, entry);
  run(other, 0, ...init, "./src/bills.mts#secondReport");
  const server = join(root, "postgres-worker/server");
  const file = join(server, "queue.mjs");
  const original = readFileSync(file);
  writeFileSync(join(server, "pool.mjs"), 'import { writeFileSync } from "node:fs"; writeFileSync("opened", "yes");');
  writeFileSync(file, read(other, "postgres-worker/server/queue.mjs"));
  run(root, 1, loader);
  run(root, 1, join(server, "service.mjs"), "--once");
  run(root, 2, join(server, "demo.mjs"), "status", "due-1", "alice");
  assert.equal(existsSync(join(server, "events")), false);
  assert.equal(existsSync(join(root, "opened")), false);
  writeFileSync(file, original);
  assert.equal(JSON.parse(run(root, 0, loader)).status, "loaded");
});

test("invalid arguments and unsupported files leave no worker behind", t => {
  const root = project(t);
  writeFileSync(join(root, "src/bills.ts"), source);
  writeFileSync(join(root, "src/large.mts"), " ".repeat(256 * 1024 + 1));
  const specs = [
    "./src/absent.mts#buildReport", "./src/bills.mts", "./src/../src/bills.mts#buildReport",
    "./src/bills.ts#buildReport", "./src/large.mts#buildReport",
  ];
  if (process.platform !== "win32") {
    symlinkSync("bills.mts", join(root, "src/link.mts"));
    specs.push("./src/link.mts#buildReport");
  }
  run(root, 2, ...init);
  run(root, 2, ...init, entry, "--separate-state");
  for (const spec of specs) run(root, 1, ...init, spec);
  assert.deepEqual(names(root), ["src"]);
});

test("a missing export is only detected when the user explicitly loads the module", t => {
  const root = project(t);
  run(root, 0, ...init, "./src/bills.mts#absent");
  run(root, 1, loader);
  assert.equal(read(root, "postgres-worker/server/events"), "loaded");
});
