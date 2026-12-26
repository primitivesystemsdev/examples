import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildReport } from "./src/report.ts";

const sample = readFileSync(new URL("./sample.json", import.meta.url), "utf8");
const output = buildReport(JSON.parse(sample));
const json = JSON.stringify(output);

test("the 19th of 20 sorted durations is the nearest-rank p95", () => {
  assert.deepEqual(output, { region: "São Paulo", requests: 20, p95Ms: 260, overBudget: 2 });
});

test("the registry pins the same report source under its installed filename", () => {
  const manifest = JSON.parse(readFileSync(new URL("./report-job.json", import.meta.url), "utf8"));
  const file = readFileSync(new URL("./src/report.ts", import.meta.url));
  assert.deepEqual(manifest, { spec: "./report.mts#buildReport", sha256: hash("sha256", file) });
});

function temporaryProject(t) {
  const cwd = mkdtempSync(join(tmpdir(), "own function "));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  function run(args, input, exit = 0) {
    const child = spawnSync(process.execPath, args, {
      cwd, input, env: { TEMP: cwd, TMPDIR: cwd }, encoding: "utf8", timeout: 10_000,
    });
    assert.ifError(child.error);
    assert.equal(child.status, exit, child.stderr);
    return child.stdout;
  }
  return { cwd, run };
}

test("the worker picks up a request after the caller exits and keeps the original result", t => {
  const { cwd, run } = temporaryProject(t);
  mkdirSync(join(cwd, "src"));
  const files = ["app.mjs", "src/report.ts"];
  for (const file of files) copyFileSync(new URL(file, import.meta.url), join(cwd, file));

  const cli = fileURLToPath(new URL("../first-worker.mjs", import.meta.url));
  run([cli, "--init", "--from", "./src/report.ts#buildReport"]);
  assert.deepEqual(readdirSync(cwd).sort(), ["app.mjs", "first-job", "src"]);
  assert.deepEqual(readdirSync(join(cwd, "src")), ["report.ts"]);
  for (const file of files) {
    assert.deepEqual(readFileSync(join(cwd, file)), readFileSync(new URL(file, import.meta.url)));
  }

  const id = "sample-1";
  const worker = "first-job/worker.mjs";
  const request = [worker, "request", id];
  const receipt = { id, status: "succeeded", bytes: Buffer.byteLength(json), sha256: hash("sha256", json) };

  assert.deepEqual(JSON.parse(run(request, sample)), { id, status: "pending" });
  assert.deepEqual(JSON.parse(run([worker, "work-next"])), receipt);
  assert.deepEqual(JSON.parse(run([worker, "status", id])), receipt);
  assert.equal(run([worker, "result", id]), json + "\n");
  assert.deepEqual(JSON.parse(run(request, sample)), receipt);
  assert.deepEqual(JSON.parse(run([worker, "work-next"])), { status: "idle" });

  const changed = JSON.stringify({ ...JSON.parse(sample), budgetMs: 300 });
  run(request, changed, 1);
  assert.equal(run([worker, "result", id]), json + "\n");
  assert.equal(run(["app.mjs"], sample), json + "\n");
});

test("the npm walkthrough recovers a report after both replies are lost", t => {
  const guide = readFileSync(new URL("./quick-report.md", import.meta.url), "utf8");
  const section = guide.split("## Run your own report with npm\n")[1].split("\n## ")[0];
  const [where, files, init, ...steps] = [...section.matchAll(/```sh\n([\s\S]*?)\n```/g)].map(m => m[1]);
  const npx = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.38.0";
  const spec = "./report.mts#buildReport";
  assert.equal(where, npx + " --where --demo");
  assert.equal(init, npx + " --init --from '" + spec + "' &&\npwd -P");

  // Use the checked-in CLI in place of npx. Never evaluate the guide as a shell script.
  const { cwd, run } = temporaryProject(t);
  const cli = fileURLToPath(new URL("../first-worker.mjs", import.meta.url));
  assert.equal(JSON.parse(run([cli, "--where", "--demo"])).path, "local_worker");
  const data = files.match(/'([^'\n]+)' > sample\.json/)[1];
  const source = files.match(/cat > report\.mts <<'TS'\n([\s\S]+\n)TS$/)[1];
  writeFileSync(join(cwd, "sample.json"), data + "\n");
  const bytes = readFileSync(join(cwd, "sample.json"), "utf8");
  writeFileSync(join(cwd, "report.mts"), source);
  const printed = run([cli, "--init", "--from", spec]).split("\n").map(line => line.trim());
  assert.equal(steps.length, 5);
  const [check, request, confirm, work, result] = steps.map(line => {
    assert.ok(printed.includes(line), "setup must print the documented step: " + line);
    const [cmd, stdin] = line.split(" < ");
    const [node, ...args] = cmd.split(" ");
    assert.equal(node, "node");
    assert.equal(args[0], "first-job/worker.mjs");
    if (stdin) assert.equal(stdin, "sample.json");
    return (input = bytes, exit) => run(args, stdin ? input : undefined, exit);
  });
  assert.deepEqual(JSON.parse(check()), { status: "loaded" });
  request(); // The caller exits without keeping its receipt.
  assert.deepEqual(JSON.parse(confirm()), { id: "demo-1", status: "pending" });
  assert.deepEqual(JSON.parse(confirm(bytes + "\n")), { id: "demo-1", status: "conflict" });
  assert.equal(work(bytes + "\n", 1), "");
  work(); // A new caller can also recover a missing completion reply.
  const done = JSON.parse(confirm());
  assert.equal(done.id, "demo-1");
  assert.equal(done.status, "succeeded");
  assert.equal(result(bytes + "\n", 1), "");
  const answer = result();
  assert.deepEqual(JSON.parse(answer), { overBudget: 2 });
  assert.ok(section.includes(answer.trim()));
});
