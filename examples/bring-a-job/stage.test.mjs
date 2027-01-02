import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const source = readFileSync(join(here, "../own-function/src/report.ts"));
const sample = readFileSync(join(here, "../own-function/sample.json"), "utf8");

function fixture(t, { separate = false, code = source, input = sample, ext = "ts", pkg } = {}) {
  const cwd = mkdtempSync(join(tmpdir(), "bring-job-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const call = (args, bytes, ok = true) => {
    const result = spawnSync(process.execPath, args, {
      cwd, env: { TMPDIR: cwd }, input: bytes ?? "", encoding: "utf8", timeout: 15000,
    });
    assert.equal(result.status, ok ? 0 : 1, result.stderr);
    return ok ? result.stdout : result.stderr;
  };
  const file = join(cwd, "report." + ext);
  writeFileSync(file, code);
  if (pkg) writeFileSync(join(cwd, "package.json"), pkg);
  call([join(here, "../first-worker.mjs"), "--init", "--from", `./report.${ext}#buildReport`,
    ...(separate ? ["--separate-state"] : [])]);
  const worker = "first-job/worker.mjs";
  if (separate) call([worker, "prepare-state"]);
  call([worker, "request", "sample-1"], input);
  const stage = join(cwd, "review");
  return {
    call, cwd, file, stage, worker: join(cwd, worker),
    check: () => call(["--experimental-vm-modules", join(here, "check-entry.mjs")]),
    database: join(cwd, "first-job", separate ? "state" : "", "requests.sqlite"),
    finish: () => call([worker, "work-next", "--id", "sample-1"]),
    make: (ok = true, bytes = input, flags = []) =>
      call([join(here, "stage.mjs"), "sample-1", "measure", stage, ...flags], bytes, ok),
    replay: (ok = true, bytes = input, flags = []) =>
      call([join(here, "replay.mjs"), stage, ...flags], bytes, ok),
    checkStage: (ok = true, bytes = input, flags = [], path = stage) =>
      call([join(here, "../first-worker.mjs"), "--check-stage", "sample-1", "measure", path, ...flags], bytes, ok),
  };
}

// Paths, bytes and modification times reveal lasting changes anywhere in the app.
const snapshot = root => readdirSync(root, { recursive: true, withFileTypes: true }).map(entry => {
  const path = join(entry.parentPath, entry.name);
  return entry.isFile() ? [path, readFileSync(path, "hex"), statSync(path).mtimeMs] : [path];
}).sort(([a], [b]) => a < b ? -1 : 1);

const limit = seconds => ["--timeout-seconds", seconds];

function example(t, input = "[2,5]\n") {
  const cwd = mkdtempSync(join(tmpdir(), "stage-example-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const at = file => join(cwd, file);
  const run = (args, status = 0, bytes = input) => {
    const before = snapshot(cwd);
    const child = spawnSync(process.execPath, [join(here, "../first-worker.mjs"), ...args], {
      cwd, env: { TMPDIR: cwd }, input: bytes, encoding: "utf8", timeout: 15000,
    });
    assert.equal(child.status, status, child.stderr);
    assert.doesNotMatch(child.stdout + child.stderr, /private-|privateMissing|📦/);
    assert.equal(status ? child.stdout : child.stderr, "");
    if (args[0] !== "--stage-example" || status) assert.deepEqual(snapshot(cwd), before);
    return status ? child.stderr : child.stdout;
  };
  return { at, run };
}

test("plan, stage and check an expected answer without a worker, then compare locally", t => {
  const input = "[2,5]\n";
  const { at, run } = example(t, input);
  const code = 'export function build(ns: number[]) { return { total: ns[0] + ns[1], label: "private-answer 📦" }; }';
  const answer = '{"total":7,"label":"private-answer 📦"}';
  writeFileSync(at("report.mts"), code);
  writeFileSync(at("expected.json"), answer);
  const args = ["./report.mts#build", "measure", "expected.json"];
  const timeout = limit("120");
  const planned = JSON.parse(run(["--plan-example", ...args, ...timeout]));
  writeFileSync(at("expected.json"), answer + "\n");
  const stage = ["--stage-example", ...args, "review", ...timeout];
  assert.match(run(stage), /expected answer/);
  assert.match(run(stage, 1), /unused output path/);
  assert.deepEqual(readdirSync(at(".")).sort(), ["expected.json", "report.mts", "review"]);
  const files = ["package.json", "jobs/calculation.ts", "jobs/measure.ts", "jobs/measure.json", "comparison.json"]
    .map(path => {
      const data = readFileSync(at("review/" + path));
      return { path, bytes: data.length, sha256: hash("sha256", data) };
    });
  assert.deepEqual(planned, {
    schemaVersion: 1, stop: true, stagingAuthorized: false, submissionAuthorized: false,
    answerSource: "expected-file", inlineBytes: Buffer.byteLength(answer), timeoutSeconds: 120, files,
  });
  const proof = JSON.parse(readFileSync(at("review/comparison.json")));
  assert.deepEqual(proof, {
    name: "measure", entrySha256: files[2].sha256, manifestSha256: files[3].sha256, inputEnvelope: "items",
    sourceSha256: hash("sha256", code), inputSha256: hash("sha256", input), resultSha256: hash("sha256", answer),
  });
  const check = ["--check-example", ...args, "review"];
  assert.match(run(check, 1), /timeout/);
  assert.match(run([...check, ...timeout], 1, input + "\n"), /comparison\.json/);
  assert.match(run([...check, ...timeout]), /^Match\..*expected answer/);
  const compare = ["--compare-job", "review", ...timeout];
  assert.deepEqual(JSON.parse(run(compare)), { mode: "local", matchesSavedResult: true, job: "measure" });
  writeFileSync(at("expected.json"), '{"label":"private-answer 📦","total":7}');
  assert.match(run([...check, ...timeout], 1), /comparison\.json/);
  run(["--stage-example", ...args, "reordered"]);
  assert.match(run(["--compare-job", "reordered"], 1), /No match/);
});

test("example answers must be safe, inline, byte-exact JSON up to 64 KiB plus an optional LF", t => {
  const { at, run } = example(t, '{"n":2}');
  writeFileSync(at("report.ts"), "export const build = () => false;");
  const args = ["./report.ts#build", "measure", "expected.json"];
  const max = '"' + "é".repeat(32767) + '"';
  for (const bytes of [max, max + "\n"]) {
    writeFileSync(at("expected.json"), bytes);
    assert.equal(JSON.parse(run(["--plan-example", ...args])).inlineBytes, 65536);
  }
  for (const bytes of ["", "null", '{"artifactId":"private-file"}', "2\n\n", "2\r\n", " 2", "2.0",
    '{"a":1,"a":2}', "9007199254740992", Buffer.from([34, 255, 34]), max + " ", max + " \n"]) {
    writeFileSync(at("expected.json"), bytes);
    assert.match(run(["--stage-example", ...args, "review"], 1), /64 KiB|JSON\.stringify/);
  }
  writeFileSync(at("expected.json"), "false");
  run(["--stage-example", ...args, "review"]);
  assert.equal(JSON.parse(run(["--compare-job", "review"])).matchesSavedResult, true);
});

test("example checks link without evaluating code or touching an existing worker", t => {
  const { at, run } = example(t);
  const trap = 'process.getBuiltinModule("node:fs").writeFileSync("called", ""); throw Error("private-code");';
  mkdirSync(at("first-job"));
  for (const file of ["worker.mjs", "check-job-input.mjs", "job.json"]) writeFileSync(at("first-job/" + file), trap);
  writeFileSync(at("expected.json"), "false");
  const code = trap + "\nexport const build = () => false;";
  const args = ["./report.ts#build", "measure", "expected.json"];
  const stage = ["--stage-example", ...args, "review"];
  writeFileSync(at("report.ts"), 'import "private-lib";\n' + code);
  assert.match(run(stage, 1), /Runtime import/);
  writeFileSync(at("report.ts"), code);
  assert.match(run(["--plan-example", "./report.ts#privateMissing", ...args.slice(1)], 1), /selected export/);
  assert.match(run(stage, 1, '[2,"private-input"]'), /item 2/);
  for (const flags of [["--name", "v2"], ["--separate-state"], ["--timeout-seconds"], limit("--run-free-sample")]) {
    assert.match(run([...stage, ...flags], 2), /Unexpected arguments/);
  }
  assert.match(run([...stage, ...limit("29")], 1), /30 to 3600/);
  assert.match(run(["--plan-example", ...args.slice(0, 2), "../private-file.json"], 1), /regular/);
  if (process.platform !== "win32") {
    mkdirSync(at("sibling/app"), { recursive: true });
    symlinkSync("sibling/app", at("current"));
    assert.match(run(["--stage-example", ...args, "current/../review"], 1), /direct path/);
    symlinkSync("expected.json", at("private-link.json"));
    assert.match(run(["--stage-example", ...args.slice(0, 2), "private-link.json", "review"], 1), /regular/);
    symlinkSync("report.ts", at("private-link.ts"));
    assert.match(run(["--stage-example", "./private-link.ts#build", ...args.slice(1), "review"], 1), /symbolic links/);
  }
  run(["--plan-example", ...args]);
  run(stage);
  assert.ok(!existsSync(at("called")));
  const check = ["--check-example", ...args, "review"];
  run(check);
  writeFileSync(at("review/jobs/calculation.ts"), code + "\n");
  assert.match(run(check, 1), /calculation\.ts/);
  writeFileSync(at("review/jobs/private-extra"), "");
  assert.match(run(check, 1), /extra files/);
});

function plan(f, status = 0, input = sample, args = ["sample-1", "measure"]) {
  const before = snapshot(f.cwd);
  const result = spawnSync(process.execPath, [join(here, "../first-worker.mjs"), "--plan-stage", ...args], {
    cwd: f.cwd, env: { TMPDIR: f.cwd }, input, encoding: "utf8", timeout: 15000,
  });
  assert.deepEqual(snapshot(f.cwd), before);
  assert.equal(result.status, status, result.stderr);
  assert.doesNotMatch(result.stdout + result.stderr, /São Paulo|private-|sample-1|missing-1|runs\.log/);
  if (status) {
    assert.equal(result.stdout, "");
    assert.ok(result.stderr.trim());
    return result.stderr;
  }
  assert.equal(result.stderr, "");
  return JSON.parse(result.stdout);
}

test("plan the five stage files from a saved answer without creating them or running the calculation", t => {
  const code = 'process.getBuiltinModule("node:fs").appendFileSync("runs.log", "load ");\n' +
    'export function buildReport() { return "private-answer 📦"; }';
  const f = fixture(t, { code, separate: true });
  assert.match(plan(f, 1), /Pending/);
  const { bytes } = JSON.parse(f.finish());
  assert.match(plan(f, 1, sample + "\n"), /Conflict/);
  plan(f, 1, sample, ["missing-1", "measure"]);
  plan(f, 1, '{"private-input":');
  plan(f, 1, sample, ["sample-1", "measure", ...limit("29")]);
  plan(f, 2, sample, ["sample-1", "measure", "private-directory"]);
  plan(f, 2, sample, ["sample-1", "measure", ...limit("60"), "--name", "v2"]);

  assert.equal(plan(f).timeoutSeconds, 30);
  checkPlanAndStage(f, sample, bytes, limit("60"), 60);
});

function checkPlanAndStage(f, input, inlineBytes, flags, timeoutSeconds) {
  const args = ["sample-1", "measure"];
  const planned = plan(f, 0, input, [...args, ...flags]);
  f.call([join(here, "../first-worker.mjs"), "--stage-job", ...args, f.stage, ...flags], input);
  const files = ["comparison.json", "jobs/calculation.ts", "jobs/measure.json", "jobs/measure.ts", "package.json"]
    .map(path => {
      const data = readFileSync(join(f.stage, path));
      return { path, bytes: data.length, sha256: hash("sha256", data) };
    });
  planned.files.sort((a, b) => a.path.localeCompare(b.path));
  assert.deepEqual(planned, {
    schemaVersion: 1, stop: true, stagingAuthorized: false, submissionAuthorized: false,
    inlineBytes, timeoutSeconds, files,
  });
}

test("replay the saved calculation locally without changing the queue", async t => {
  const f = fixture(t);
  f.finish();
  const before = readFileSync(f.database);
  f.make();
  assert.deepEqual(readdirSync(f.stage).sort(), ["comparison.json", "jobs", "package.json"]);
  const jobs = join(f.stage, "jobs");
  assert.deepEqual(readdirSync(jobs).sort(), ["calculation.ts", "measure.json", "measure.ts"]);
  assert.deepEqual(readFileSync(join(jobs, "calculation.ts")), source);
  for (const file of ["comparison.json", "jobs/measure.json", "jobs/measure.ts"]) {
    assert(!readFileSync(join(f.stage, file), "utf8").includes("São Paulo"));
  }
  const manifest = JSON.parse(readFileSync(join(jobs, "measure.json")));
  const { default: job } = await import(pathToFileURL(join(jobs, "measure.ts")));
  for (const key of ["name", "timeoutSeconds", "maxAttempts"]) assert.equal(job[key], manifest[key]);
  const row = JSON.parse(sample);
  assert.throws(() => job.input.parse({}));
  for (const bad of [{ extra: true }, { region: "" }, { region: "📦".repeat(51) }, { durationsMs: [null] },
    { budgetMs: 1e10 }, { durationsMs: Array(1001).fill(1) }]) {
    assert.throws(() => job.input.parse({ ...row, ...bad }));
  }
  assert.deepEqual(JSON.parse(f.replay()), { mode: "local", matchesSavedResult: true, job: "measure" });
  f.make(false);
  f.replay(false, sample + "\n");
  writeFileSync(join(jobs, "measure.ts"), "throw Error();");
  f.replay(false);
  assert.deepEqual(readFileSync(f.database), before);
});

test("tell an existing stage from other jobs with the same ID, input and answer", t => {
  const code = 'process.getBuiltinModule("node:fs").appendFileSync("runs.log", "load ");\n' +
    "export function buildReport() { return 42; }\nexport function buildCopy() { return 42; }\n";
  const f = fixture(t, { code });
  const { sha256 } = JSON.parse(f.finish());
  f.make();
  writeFileSync(join(f.cwd, "other.ts"), code + "// Another job\n");
  for (const [label, spec] of [["v2", "./report.ts#buildCopy"], ["v3", "./other.ts#buildReport"]]) {
    f.call([join(here, "../first-worker.mjs"), "--init", "--from", spec, "--name", label]);
    const worker = `first-job-${label}/worker.mjs`;
    f.call([worker, "request", "sample-1"], sample);
    assert.equal(JSON.parse(f.call([worker, "work-next", "--id", "sample-1"])).sha256, sha256);
  }

  const before = snapshot(f.cwd);
  assert.match(f.checkStage(), /^Match\. All 5 files .* from first-job\/\.\nThis proves matching contents only\./);
  assert.match(f.checkStage(false, sample, ["--name", "v2"]),
    /request\.\n- jobs\/measure\.ts\n- comparison\.json\nThe calculation source matches/);
  assert.match(f.checkStage(false, sample, ["--name", "v3"]),
    /request\.\n- jobs\/calculation\.ts\n- comparison\.json\nThe calculation source differs/);
  assert.match(f.checkStage(false, sample, limit("60")),
    /request\.\n- jobs\/measure\.ts\n- jobs\/measure\.json\n- comparison\.json\n.*--timeout-seconds/);
  assert.deepEqual(snapshot(f.cwd), before);

  // The build adds files. Exercise the terminal guide’s local check on that stage.
  mkdirSync(join(f.stage, "node_modules"));
  const built = snapshot(f.cwd);
  const guide = readFileSync(join(here, "TERMINAL.md"), "utf8");
  const script = guide.match(/node -e '\n([^']+)\n  ' "\$worker" "\$stage"/)?.[1];
  assert.ok(script);
  for (const folder of ["first-job", "first-job-v2", "first-job-v3"]) {
    f.call(["--permission", "--allow-fs-read=" + f.cwd, "-e", script,
      join(f.cwd, folder, "worker.mjs"), f.stage], "", folder === "first-job");
  }
  assert.deepEqual(snapshot(f.cwd), built);
});

test("check a stage only with a successful receipt, the original input and the saved result", t => {
  const f = fixture(t);
  assert.match(f.checkStage(false), /^Confirm a completed request/);
  f.finish();
  assert.match(f.checkStage(false), /^The review directory is missing/);
  assert(!existsSync(f.stage));
  f.make();
  const record = join(f.stage, "comparison.json");
  const proof = JSON.parse(readFileSync(record));
  writeFileSync(record, JSON.stringify({ ...proof, resultSha256: hash("sha256", "another result") }) + "\n");
  const before = snapshot(f.cwd);
  assert.match(f.checkStage(false, sample + "\n"), /^Confirm a completed request.*was not checked/);
  assert.match(f.checkStage(false), /request\.\n- comparison\.json\nThe three job files match/);
  assert.deepEqual(snapshot(f.cwd), before);
});

test("name a pending or conflicting request in both modes without changing it", t => {
  const f = fixture(t);
  const unchecked = " The review directory was not checked. Use --name LABEL to select a different worker.\n";
  const refuse = (bytes, verify) => {
    const before = snapshot(f.cwd);
    const staged = f.call([join(here, "../first-worker.mjs"), "--stage-job", "sample-1", "measure", f.stage], bytes, false);
    const checked = f.checkStage(false, bytes);
    verify(staged);
    assert.equal(checked, staged.trimEnd() + unchecked);
    assert.doesNotMatch(checked, /São Paulo|sample-1/);
    // The request is unfinished, so running it would change the queue.
    assert.deepEqual(snapshot(f.cwd), before);
  };
  const pending = error => assert.match(error,
    /^Confirm a completed request in first-job\/ .*Pending\..*Check for an active worker.*read-only confirm/);
  const conflict = error => assert.match(error,
    /^Confirm a completed request in first-job\/ .*Conflict\..*original input bytes and job definition.*read-only confirm/);

  refuse(sample, pending);
  refuse(sample + "\n", conflict);
  const config = join(f.cwd, "first-job/job.json");
  const job = JSON.parse(readFileSync(config));
  writeFileSync(config, JSON.stringify({ ...job, sha256: hash("sha256", "another definition") }));
  refuse(sample, conflict);

  // Other replies keep the general advice.
  for (const [reply, code] of [
    [{ id: "other", status: "pending" }, 0], [{ id: "other", status: "conflict" }, 0],
    [{ id: "sample-1", status: "idle" }, 0], [{ id: "sample-1", status: "pending" }, 1],
  ]) {
    writeFileSync(f.worker, `console.log(${JSON.stringify(JSON.stringify(reply))}); process.exitCode = ${code};`);
    refuse(sample, error => assert.equal(error,
      "Confirm a completed request in first-job/ with the identical input bytes and job definition.\n"));
  }
});

test("check and compare the requested review before collapsing parent components", { skip: process.platform === "win32" }, t => {
  const f = fixture(t);
  f.finish();
  f.make();
  mkdirSync(join(f.cwd, "sibling", "app"), { recursive: true });
  mkdirSync(join(f.cwd, "sibling", "review"));
  symlinkSync("sibling/app", join(f.cwd, "current"));
  const before = snapshot(f.cwd);
  // Keep the literal '..' in each argument. join() would remove it before the CLI sees it.
  assert.match(f.checkStage(false, sample, [], "missing/../review"), /review directory is missing/);
  assert.match(f.checkStage(false, sample, [], "current/../review"), /different directory/);
  assert.match(f.checkStage(true, sample, [], "sibling/../review/"), /^Match\./);
  const compare = (path, ok) => f.call([join(here, "../first-worker.mjs"), "--compare-job", path], sample, ok);
  for (const path of ["missing/../review", "current/../review"]) {
    assert.match(compare(path, false), /ambiguous review directory\. No job ran/);
  }
  assert.equal(JSON.parse(compare("sibling/../review/", true)).matchesSavedResult, true);
  assert.deepEqual(snapshot(f.cwd), before);
});

test("refuse linked, partial, extra, non-regular and edited stage files without writing", t => {
  const f = fixture(t);
  f.finish();
  const at = file => join(f.stage, file);
  const moved = join(f.cwd, "moved");
  const link = path => { renameSync(path, moved); symlinkSync(moved, path); };
  for (const [change, reason, path] of [
    [() => writeFileSync(at("jobs/extra.ts"), ""), /jobs\/ has partial or extra files/],
    [() => rmSync(at("package.json")), /review directory has partial or extra files/],
    [() => link(at("jobs/measure.ts")), /jobs\/measure\.ts is a link or not a regular file/],
    [() => { rmSync(at("comparison.json")); mkdirSync(at("comparison.json")); }, /comparison\.json is a link or not a regular file/],
    [() => link(at("jobs")), /jobs is a link or not a directory/],
    [() => link(f.stage), /review directory is missing, a link/, f.stage + "/"],
    // Keep the size unchanged so only the bytes differ.
    [() => writeFileSync(at("jobs/calculation.ts"), Buffer.alloc(source.length, " ")),
      /request\.\n- jobs\/calculation\.ts\ncomparison\.json matches/],
  ]) {
    f.make();
    change();
    const before = snapshot(f.cwd);
    assert.match(f.checkStage(false, sample, [], path), reason);
    assert.deepEqual(snapshot(f.cwd), before);
    rmSync(f.stage, { recursive: true });
    rmSync(moved, { recursive: true, force: true });
  }
});

test("separate state requires a finished match and the original entry", t => {
  const f = fixture(t, { separate: true });
  f.make(false);
  f.finish();
  f.make(false, sample + "\n");
  writeFileSync(f.file, source + "\n");
  f.make(false);
  assert(!existsSync(f.stage));
  writeFileSync(f.file, source);
  f.make();
  assert.equal(JSON.parse(f.replay()).matchesSavedResult, true);
});

test("stage a finished .mts job in a CommonJS app without running it again", t => {
  const code = "// São Paulo 📦\r\n" +
    'const log = (step: string) => process.getBuiltinModule("node:fs").appendFileSync("runs.log", step);\r\n' +
    'log("load ");\r\n' +
    'export function buildReport({ n }: { n: number }) { log("run "); return { doubled: n * 2 }; }';
  const f = fixture(t, { ext: "mts", pkg: '{"type":"commonjs"}\n', code, input: '{"n":21}' });
  f.finish();
  const originals = [f.file, f.database, join(f.cwd, "package.json"), join(f.cwd, "first-job/job.json")];
  const read = () => originals.map(file => readFileSync(file));
  const runs = () => readFileSync(join(f.cwd, "runs.log"), "utf8");
  const before = read();
  assert.equal(runs(), "load run ");

  writeFileSync(f.file, code + "\n");
  assert.match(f.make(false), /single-file \.ts or \.mts calculation/);
  assert(!existsSync(f.stage));
  writeFileSync(f.file, code);

  assert.match(f.check(), /Static ESM link passed/);
  f.make();
  assert.equal(runs(), "load run ");
  const jobs = join(f.stage, "jobs");
  assert.deepEqual(readdirSync(jobs).sort(), ["calculation.ts", "measure.json", "measure.ts"]);
  assert.deepEqual(readFileSync(join(jobs, "calculation.ts")), Buffer.from(code));
  const proof = JSON.parse(readFileSync(join(f.stage, "comparison.json")));
  assert.equal(proof.sourceSha256, hash("sha256", code));

  assert.deepEqual(JSON.parse(f.replay()), { mode: "local", matchesSavedResult: true, job: "measure" });
  assert.equal(runs(), "load run load run ");
  assert.deepEqual(read(), before);
});

test("refuse a runtime import before staging but still match an older copy", async t => {
  const input = '{"n":21}';
  const body = "export function buildReport({ n }: { n: Count }) { return n * 2; }";
  const code = 'import { log, type Count } from "./private-helper.ts";\nlog();\n' + body;
  const f = fixture(t, { code, input });
  writeFileSync(join(f.cwd, "private-helper.ts"), "export type Count = number;\n" +
    'export const log = () => process.getBuiltinModule("node:fs").appendFileSync("runs.log", "load ");');
  f.finish();
  const cli = join(here, "../first-worker.mjs");
  const before = snapshot(f.cwd);
  for (const command of [[join(here, "stage.mjs")], [cli, "--stage-job"]]) {
    const error = f.call([...command, "sample-1", "measure", f.stage], input, false);
    assert.match(error, /^Runtime import or re-export \(relative file\)/);
    assert.match(error, /No review directory was created\. Keep first-job\/.*--init --from FILE#EXPORT --name LABEL/s);
    assert.doesNotMatch(error, /private-helper|Warning/);
  }
  assert.match(plan(f, 1, input), /Runtime import/);
  // No directory, no queue change and no new line in runs.log.
  assert.deepEqual(snapshot(f.cwd), before);

  // Follow the advice with a separate worker. Its entry imports only a type.
  writeFileSync(join(f.cwd, "standalone.ts"), 'import type { Count } from "./private-helper.ts";\n' + body);
  f.call([cli, "--init", "--from", "./standalone.ts#buildReport", "--name", "v2"]);
  f.call(["first-job-v2/worker.mjs", "request", "sample-1"], input);
  const { bytes } = JSON.parse(f.call(["first-job-v2/worker.mjs", "work-next", "--id", "sample-1"]));
  checkPlanAndStage(f, input, bytes, ["--name", "v2", ...limit("30")], 30);
  assert.equal(JSON.parse(f.replay(true, input)).matchesSavedResult, true);

  // Recreate what earlier versions staged for first-job. Only the source and its hash differ.
  const record = join(f.stage, "comparison.json");
  const proof = JSON.parse(readFileSync(record));
  writeFileSync(join(f.stage, "jobs/calculation.ts"), code);
  writeFileSync(record, JSON.stringify({ ...proof, sourceSha256: hash("sha256", code) }) + "\n");
  const older = snapshot(f.cwd);
  assert.match(f.checkStage(true, input), /^Match\. All 5 files have the expected contents .*Imports were not checked/s);
  f.replay(false, input);
  assert.deepEqual(snapshot(f.cwd), older);
  await assert.rejects(import(pathToFileURL(join(f.stage, "jobs/measure.ts"))), { code: "ERR_MODULE_NOT_FOUND" });
});

test("still refuse to stage a completed .mjs entry", t => {
  const f = fixture(t, { ext: "mjs", code: "export const buildReport = () => true;" });
  f.finish();
  assert.match(f.make(false), /single-file \.ts or \.mts calculation/);
  assert(!existsSync(f.stage));
});

test("reject unsupported input and a calculation that depends on its location", t => {
  const code = "export function buildReport(value: unknown) { return import.meta.filename.endsWith('report.ts'); }";
  const input = '{"user":{"team":{"id":42}}}';
  const nested = fixture(t, { code, input });
  nested.finish();
  plan(nested, 1, input);
  // Staging keeps its general advice. Only --check-stage-input names the first refusal.
  assert.equal(nested.make(false), "Use numbers, short strings or booleans. A field can also hold a flat record " +
    "of 1–16 such values or a list of 1–1,000 matching values or records.\n");
  assert(!existsSync(nested.stage));
  const moved = fixture(t, { code, input: '{"preview":true}' });
  moved.finish();
  moved.make();
  moved.replay(false);
});

test("distinguish an exact local match from an answer unusable in a hosted trial", t => {
  for (const [value, issue, reason] of [
    [null, "null-result", /answer is null/],
    [{ artifactId: "private-label" }, "artifact-reference", /top-level artifactId/],
  ]) {
    const f = fixture(t, { code: "export function buildReport() { return " + JSON.stringify(value) + "; }" });
    f.finish();
    assert.match(plan(f, 1), value === null ? /null/ : /artifactId/);
    f.make();
    assert.match(f.checkStage(), /^Match\./);
    const child = spawnSync(process.execPath, [join(here, "../first-worker.mjs"), "--compare-job", f.stage], {
      cwd: f.cwd, env: {}, input: sample, encoding: "utf8", timeout: 15000,
    });
    assert.equal(child.status, 0, child.stderr);
    assert.deepEqual(JSON.parse(child.stdout), {
      mode: "local", matchesSavedResult: true, job: "measure", hostedTrialIssue: issue,
    });
    assert.match(child.stderr, /Stop before building or uploading/);
    assert.match(child.stderr, reason);
    assert.match(child.stderr, /--name with an unused label/);
    assert.doesNotMatch(child.stderr, /private-label/);
  }
});

test("stage a saved report with one flat record and a list without changing the sample", async t => {
  const range = { from: 2, to: 4, inclusive: false };
  const sample = { range, days: [1, 2, 3, 4] };
  const code = `export function buildReport({ range, days }: {
    range: { from: number; to: number; inclusive: boolean }; days: number[]
  }) {
    return days.filter(day => day >= range.from && (range.inclusive ? day <= range.to : day < range.to));
  }`;
  const input = JSON.stringify(sample);
  const f = fixture(t, { input, code });
  const cli = join(here, "../first-worker.mjs");
  const pending = readFileSync(f.database);
  const trial = JSON.parse(f.call([cli, "--try-function", "./report.ts#buildReport", "--run-trusted"], input));
  assert.deepEqual(trial.result, [2, 3]);
  assert.deepEqual(readFileSync(f.database), pending);
  f.finish();
  assert.deepEqual(JSON.parse(f.call([f.worker, "result-checked", "sample-1"], input)), trial.result);
  const before = readFileSync(f.database);
  f.call([cli, "--stage-job", "sample-1", "measure", f.stage], input);
  const jobs = join(f.stage, "jobs");
  const manifest = JSON.parse(readFileSync(join(jobs, "measure.json")));
  const number = { type: "number", minimum: -1e9, maximum: 1e9 };
  assert.deepEqual(manifest.inputSchema.properties.range, {
    type: "object", required: Object.keys(range), additionalProperties: false,
    properties: { from: number, to: number, inclusive: { type: "boolean" } },
  });
  const { default: job } = await import(pathToFileURL(join(jobs, "measure.ts")));
  assert.equal(job.input.parse(sample), sample);
  for (const bad of [null, [], {}, { from: 1, to: 2 }, { ...range, extra: 1 },
    { ...range, from: "2" }, { ...range, to: 1e10 }, { ...range, inclusive: 0 }]) {
    assert.throws(() => job.input.parse({ ...sample, range: bad }), /Invalid calculation input/);
  }
  assert.deepEqual(JSON.parse(f.call([cli, "--compare-job", f.stage], input)), {
    mode: "local", matchesSavedResult: true, job: "measure",
  });
  assert.deepEqual(readFileSync(f.database), before);
});

test("stage a list of parcels and validate every record on replay", async t => {
  const box = { label: "café", grams: 350, fragile: false };
  const input = JSON.stringify({ parcels: [box, { fragile: true, grams: 205, label: "📦".repeat(50) }] });
  const code = "export function buildReport({ parcels }: { parcels: { grams: number }[] }) { " +
    "return parcels.reduce((total, p) => total + p.grams, 0); }";
  const f = fixture(t, { input, code });
  f.finish();
  f.make();
  assert.equal(JSON.parse(f.replay()).matchesSavedResult, true);
  const jobs = join(f.stage, "jobs");
  const manifest = JSON.parse(readFileSync(join(jobs, "measure.json")));
  const { default: job } = await import(pathToFileURL(join(jobs, "measure.ts")));
  assert.deepEqual(manifest.inputSchema.properties.parcels, {
    type: "array", minItems: 1, maxItems: 1000,
    items: { type: "object", required: Object.keys(box), additionalProperties: false, properties: {
      label: { type: "string", minLength: 1, maxLength: 100 },
      grams: { type: "number", minimum: -1e9, maximum: 1e9 },
      fragile: { type: "boolean" },
    } },
  });
  for (const file of ["measure.ts", "measure.json"]) {
    assert(!readFileSync(join(jobs, file), "utf8").includes(box.label));
  }
  for (const parcels of [[box], Array(1000).fill(box), [{ ...box, label: "📦".repeat(50) }]]) {
    assert.equal(job.input.parse({ parcels }).parcels, parcels);
  }
  for (const parcels of [[], Array(1001).fill(box), Array(1), [box, null], [box, 1],
    [box, { ...box, extra: true }], [box, { grams: 1, fragile: true }], [{ ...box, grams: 1e10 }],
    [{ ...box, grams: "350" }], [{ ...box, label: "📦".repeat(51) }], [{ ...box, fragile: 0 }]]) {
    assert.throws(() => job.input.parse({ parcels }), /Invalid calculation input/);
  }
});

test("stage a list of SKU codes without rewriting the calculation or sample", async t => {
  const code = "export function buildReport(skus: string[]) { return new Set(skus).size; }";
  const items = ["A12", "B05", "A12"];
  const f = fixture(t, { code, input: JSON.stringify(items) });
  f.finish();
  f.make();
  const jobs = join(f.stage, "jobs");
  const { inputSchema } = JSON.parse(readFileSync(join(jobs, "measure.json")));
  assert.deepEqual(inputSchema.properties.items, {
    type: "array", minItems: 1, maxItems: 1000,
    items: { type: "string", minLength: 1, maxLength: 100 },
  });
  const { default: job } = await import(pathToFileURL(join(jobs, "measure.ts")));
  assert.equal(await job.run(job.input.parse({ items })), 2);
  assert.doesNotThrow(() => job.input.parse({ items: ["📦".repeat(50)] }));
  for (const bad of [[], ["A12", ""], ["📦".repeat(51)], ["A12", 2], Array(1001).fill("A12")]) {
    assert.throws(() => job.input.parse({ items: bad }), /Invalid calculation input/);
  }
  assert.equal(JSON.parse(f.replay()).matchesSavedResult, true);
});

test("keep boolean lists inside object inputs", async t => {
  const code = "export function buildReport({ open }: { open: boolean[] }) { return open.filter(Boolean).length; }";
  const f = fixture(t, { code, input: '{"open":[false,true]}' });
  f.finish();
  f.make();
  const jobs = join(f.stage, "jobs");
  const { inputSchema } = JSON.parse(readFileSync(join(jobs, "measure.json")));
  assert.deepEqual(inputSchema.properties.open.items, { type: "boolean" });
  const { default: job } = await import(pathToFileURL(join(jobs, "measure.ts")));
  assert.throws(() => job.input.parse({ open: [false, 1] }), /Invalid calculation input/);
  assert.equal(JSON.parse(f.replay()).matchesSavedResult, true);
});

test("keep local reports when numbers exceed the inclusive staging limits", t => {
  const code = "export function buildReport(input: unknown) { return input; }";
  const edges = fixture(t, { code, input: JSON.stringify({ values: [-1e9, 1e9] }) });
  edges.finish();
  edges.make();
  assert.equal(JSON.parse(edges.replay()).matchesSavedResult, true);

  for (const value of [
    { fromMs: 1800000000000 }, { period: { start: -1000000001 } },
    [0, 1000000001], [{ cents: 1 }, { cents: -1000000001 }],
  ]) {
    const f = fixture(t, { code, input: JSON.stringify(value) });
    f.finish();
    const saved = readFileSync(f.database);
    const error = f.make(false);
    assert.match(error, /between -1000000000 and 1000000000 inclusive/);
    assert.doesNotMatch(error, /fromMs|period|cents|1800000000000|1000000001|list item/);
    assert(!existsSync(f.stage));
    assert.deepEqual(readFileSync(f.database), saved);
  }
});

test("reject inconsistent samples and oversized manifests before writing", t => {
  const code = "export function buildReport() { return true; }";
  const fields = make => Object.fromEntries(Array.from({ length: 16 }, (_, i) => [String(i).padStart(40, "x"), make()]));
  for (const value of [
    { range: {} }, { range: { days: [1] } }, { range: { start: null } },
    { parcels: [] }, { parcels: Array(1001).fill({ grams: 1 }) },
    { parcels: [{ grams: 1 }, { grams: 1, kg: 2 }] }, { parcels: [{ grams: 1, kg: 2 }, { grams: 1 }] },
    { parcels: [{ grams: 1 }, { kg: 2 }] }, { parcels: [{ grams: 1 }, { grams: "2" }] },
    { parcels: [{ grams: 1 }, { grams: 1e10 }] }, { parcels: [{ grams: [1] }] },
    { region: "📦".repeat(51) }, { parcels: [{ label: "one" }, { label: "📦".repeat(51) }] },
    fields(() => [fields(() => 1)]),
    [], [1, "2"], ["A12", ""], ["A12", "📦".repeat(51)], ["A12", false], [false, 0],
  ]) {
    const f = fixture(t, { code, input: JSON.stringify(value) });
    f.finish();
    f.make(false);
    assert(!existsSync(f.stage));
  }
});

test("check the hosted JSON result size before staging a completed local request", t => {
  for (const suffix of ["", "x"]) {
    const code = `export function buildReport() { return "é".repeat(32767) + "${suffix}"; }`;
    const f = fixture(t, { code });
    const bytes = 65536 + suffix.length; // Two UTF-8 bytes per é plus the two JSON quotes.
    assert.equal(JSON.parse(f.finish()).bytes, bytes);
    if (suffix) {
      assert.match(plan(f, 1), /64 KiB/);
      assert.match(f.make(false), /exceeds the hosted 64 KiB limit/);
    } else {
      assert.equal(plan(f).inlineBytes, 65536);
      f.make();
    }
    assert.equal(existsSync(f.stage), !suffix);
  }
});

test("check the saved answer before a hosted comparison without changing the queue", t => {
  for (const [value, reason] of [["null", /answer is null/], ['{artifactId: "invoice-3"}', /artifactId/], ["0", null]]) {
    const code = 'process.getBuiltinModule("node:fs").appendFileSync("runs.log", "load ");\n' +
      "export function buildReport() { return " + value + "; }";
    const f = fixture(t, { code });
    f.finish();
    f.make();
    assert.equal(JSON.parse(f.replay()).matchesSavedResult, true);
    const saved = f.call([f.worker, "result-checked", "sample-1"], sample);
    // Any run of the calculation adds to runs.log.
    const state = () => [f.database, join(f.cwd, "runs.log")].map(file => readFileSync(file));
    const before = state();
    const input = join(f.cwd, "sample.json");
    // Relative CLI paths also prove that the working directory is preserved.
    for (const check of [
      [join(here, "check-answer.mjs"), f.stage, input],
      [join(here, "../first-worker.mjs"), "--check-answer", "review", "sample.json"],
    ]) {
      const refuse = (answer, advice) => {
        const error = f.call(check, answer, false);
        assert.match(error, advice);
        assert.doesNotMatch(error, /invoice-3|private-answer|São Paulo|sample\.json/);
      };
      writeFileSync(input, sample);
      if (reason) refuse(saved, reason);
      else {
        assert.deepEqual(JSON.parse(f.call(check, saved)), {
          mode: "local", job: "measure", inlineBytes: 1, timeoutSeconds: 30, nextjsTimeoutSupported: true,
        });
        for (const other of ["1", " 0\n", '"private-answer"']) refuse(other, /saved result/);
        writeFileSync(input, sample + "\n");
        refuse(saved, /input bytes/);
      }
    }
    assert.deepEqual(state(), before);
  }
});

test("dispatch --check-answer only with two paths and an optional final --rehearse", () => {
  const paths = ["private-stage", "private-input"];
  const run = (args, env = {}) => spawnSync(process.execPath, [join(here, "../first-worker.mjs"), "--check-answer", ...args], {
    env, input: '"private-answer"', encoding: "utf8", timeout: 15000,
  });
  const refuse = (result, status, reason) => {
    assert.equal(result.status, status, result.stderr);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, reason);
    assert.doesNotMatch(result.stderr, /private/);
  };
  for (const args of [
    [], ["private-stage"], ["", "private-input"], ["private-stage", ""],
    ["--rehearse", ...paths], ["private-stage", "--rehearse"], ["private-stage", "--rehearse", "private-input"],
    ...[["private-extra"], [""], ["--rehearse", "--rehearse"], ["--rehearse=true"], ["--rehearse", "private-extra"],
      limit("60"), ["--rehearse", ...limit("60")], [...limit("60"), "--rehearse"], ["--name", "v2"],
      ["--max-credit-micro-usd", "9000"], ["--use-credit", "private-review"], ["--submit"], ["--upload"],
      ["--separate-state"], ["--rehearse", "--separate-state"]].map(extra => [...paths, ...extra]),
  ]) refuse(run(args), 2, /^Unexpected arguments/);
  refuse(run(paths, { npm_lifecycle_event: "npx", INIT_CWD: join(here, "private-app") }), 1, /^npm changed directories/);
});

test("rehearse receipt recovery and a lost reply offline with the original sample", t => {
  if (!process.getuid) return t.skip("Needs a private POSIX directory");
  const f = fixture(t);
  f.finish();
  f.make(true, sample, limit("120"));
  assert.equal(JSON.parse(f.replay(true, sample, limit("120"))).matchesSavedResult, true);
  const saved = f.call([f.worker, "result-checked", "sample-1"], sample);
  const input = join(f.cwd, "sample.json");
  const cli = [join(here, "../first-worker.mjs"), "--check-answer", "review", "sample.json"];
  const before = readFileSync(f.database);
  for (const check of [[join(here, "check-answer.mjs"), f.stage, input, "--rehearse"], [...cli, "--rehearse"]]) {
    writeFileSync(input, sample);
    const originalFiles = readdirSync(f.cwd).sort();
    assert.deepEqual(JSON.parse(f.call(check, saved)), {
      mode: "local", job: "measure", inlineBytes: Buffer.byteLength(saved.trimEnd()),
      timeoutSeconds: 120, nextjsTimeoutSupported: true,
      rehearsal: {
        simulationOnly: true,
        receiptSaved: { simulatedRuns: 1, reopened: "unverified" },
        replyLost: { simulatedRuns: 1, reopened: "unknown" },
      },
    });
    assert.deepEqual(readdirSync(f.cwd).sort(), originalFiles);
    assert.match(f.call(check, "0", false), /saved result/);
    writeFileSync(input, sample + "\n");
    assert.match(f.call(check, saved, false), /input bytes/);
  }

  // The child never sees the key, so only the CLI itself can refuse the rehearsal.
  writeFileSync(input, sample);
  for (const key of ["", "private-key"]) {
    const run = flags => spawnSync(process.execPath, [...cli, ...flags], {
      cwd: f.cwd, env: { JOBS_API_KEY: key }, input: saved, encoding: "utf8", timeout: 15000,
    });
    const refused = run(["--rehearse"]);
    assert.equal(refused.status, 1, refused.stderr);
    assert.equal(refused.stdout, "");
    assert.equal(refused.stderr, "Unset JOBS_API_KEY for the offline rehearsal.\n");
    const ordinary = run([]);
    assert.equal(ordinary.status, 0, ordinary.stderr);
    assert(!Object.hasOwn(JSON.parse(ordinary.stdout), "rehearsal"));
  }
  assert.deepEqual(readFileSync(f.database), before);
  assert.deepEqual(readdirSync(f.stage).sort(), ["comparison.json", "jobs", "package.json"]);
});

test("check the serialized hosted request size before confirming or staging", t => {
  const code = "export function buildReport({ parcels }: { parcels: unknown[] }) { return parcels.length; }";
  const size = value => Buffer.byteLength(JSON.stringify({ input: value }));
  const parcels = Array.from({ length: 1000 }, () => ({ label: "x".repeat(100), note: "x".repeat(100), code: "x" }));
  let left = 262144 - size({ parcels });
  for (const parcel of parcels) {
    const added = Math.min(left, 99);
    parcel.code += "x".repeat(added);
    left -= added;
  }
  const exact = JSON.stringify({ parcels });
  for (const [input, bytes] of [
    [exact, 262144],
    [exact + " ".repeat(6), 262144], // Fits only after the whitespace is removed.
    [exact.replace('"code":"x"', '"code":"xx"'), 262145],
    [exact.replace("x", "é"), 262145], // Same character count, one more UTF-8 byte.
  ]) {
    assert.equal(size(JSON.parse(input)), bytes);
    const f = fixture(t, { code, input });
    const reject = () => {
      const error = f.make(false);
      assert.match(error, /request wrapper exceed the hosted 256 KiB limit/);
      assert.doesNotMatch(error, /xx|é|parcels/);
      assert(!existsSync(f.stage));
    };
    if (bytes > 262144) reject(); // The size check comes before the completed request check.
    f.finish();
    if (bytes > 262144) {
      reject();
      continue;
    }
    f.make();
    const comparison = JSON.parse(readFileSync(join(f.stage, "comparison.json")));
    assert.equal(comparison.inputSha256, hash("sha256", input));
    assert.equal(JSON.parse(f.replay()).matchesSavedResult, true);
  }
});

test("require the staged timeout on replay before loading the calculation", t => {
  const input = '{"n":21}';
  const code = 'process.getBuiltinModule("node:fs").appendFileSync("runs.log", "load ");\n' +
    "export function buildReport({ n }: { n: number }) { return n * 2; }";
  const f = fixture(t, { code, input });
  f.finish();
  const runs = () => readFileSync(join(f.cwd, "runs.log"), "utf8");
  const files = () => ["comparison.json", "package.json", "jobs/calculation.ts", "jobs/measure.ts", "jobs/measure.json"]
    .map(file => readFileSync(join(f.stage, file), "utf8"));
  const staged = [];
  for (const [flags, seconds, mismatches] of [
    [[], 30, [limit("31"), limit("3600")]],
    [limit("30"), 30, [limit("31")]],
    [limit("3600"), 3600, [[], limit("30"), limit("3599")]],
  ]) {
    assert.equal(f.make(true, input, flags),
      "Staged jobs/measure.ts locally from first-job/. Inspect all three job files before running them.\n");
    const contents = files();
    staged.push(contents);
    const [comparison, , , wrapper, manifest] = contents;
    assert.deepEqual(Object.keys(JSON.parse(comparison)),
      ["name", "entrySha256", "manifestSha256", "sourceSha256", "inputSha256", "resultSha256"]);
    assert(wrapper.includes(`  name: "measure", timeoutSeconds: ${seconds}, maxAttempts: 1,\n`));
    assert(manifest.startsWith(`{\n  "name": "measure",\n  "timeoutSeconds": ${seconds},\n  "maxAttempts": 1,\n`));

    const before = runs();
    for (const wrong of mismatches) {
      assert.match(f.replay(false, input, wrong), /same --timeout-seconds value/);
    }
    assert.equal(runs(), before);
    assert.deepEqual(JSON.parse(f.replay(true, input, flags)),
      { mode: "local", matchesSavedResult: true, job: "measure" });
    assert.equal(runs(), before + "load ");
    rmSync(f.stage, { recursive: true });
  }
  assert.deepEqual(staged[1], staged[0]);

  // Matching hashes do not excuse a manifest with different settings.
  f.make(true, input, limit("60"));
  const settings = join(f.stage, "jobs/measure.json");
  const record = join(f.stage, "comparison.json");
  const manifest = JSON.parse(readFileSync(settings));
  const proof = JSON.parse(readFileSync(record));
  const before = runs();
  for (const change of [{ name: "other" }, { maxAttempts: 2 }, { timeoutSeconds: 61 }, { timeoutSeconds: "60" }]) {
    const text = JSON.stringify({ ...manifest, ...change });
    writeFileSync(settings, text);
    writeFileSync(record, JSON.stringify({ ...proof, manifestSha256: hash("sha256", text) }));
    f.replay(false, input, limit("60"));
  }
  assert.equal(runs(), before);
});

test("reject malformed timeouts before confirming, staging or replaying", t => {
  const f = fixture(t);
  f.finish();
  writeFileSync(f.worker, 'import { writeFileSync } from "node:fs"; writeFileSync("called", "");');
  const values = ["", "0", "29", "3601", "10000", "030", "+60", "-60", " 60", "60 ", "60\n", "60.0", "6e1", "60s", "0x3c", "NaN"];
  for (const flags of [
    ...values.map(limit),
    ["--timeout-seconds"], ["--timeout-seconds=60"], ["60"], ["--timeout", "60"], ["60", "--timeout-seconds"],
    [...limit("60"), "extra"], [...limit("60"), ...limit("60")],
  ]) {
    assert.match(f.make(false, sample, flags), /^Use node stage\.mjs/, JSON.stringify(flags));
    assert.match(f.replay(false, sample, flags), /^Use node replay\.mjs/, JSON.stringify(flags));
  }
  // A forgotten directory must not turn the flag into one.
  f.call([join(here, "stage.mjs"), "sample-1", "measure", "--timeout-seconds"], sample, false);
  for (const path of [f.stage, join(f.cwd, "called"), join(f.cwd, "--timeout-seconds")]) assert(!existsSync(path));
});

test("explain a sample from another stage even if both give the same answer", t => {
  const march = '{"invoices":[50,75],"payment":125}';
  const demo = '{"invoices":[6000,2500,9000,6000,3500],"payment":12000}';
  const code = 'process.getBuiltinModule("node:fs").appendFileSync("runs.log", "load ");\n' +
    "export function buildReport() { return { minimumInvoices: 2 }; }";
  const f = fixture(t, { code, input: march });
  f.finish();
  f.make();
  const runs = () => readFileSync(join(f.cwd, "runs.log"), "utf8");
  const before = runs();

  // The exact text also proves that no input, path or digest is echoed.
  for (const other of [demo, march + "\n"]) {
    assert.equal(f.replay(false, other),
      "Sample mismatch. No job ran. " +
      "Compare the file's SHA-256 with inputSha256 in comparison.json. Whitespace counts. " +
      "Find the original file before replaying.\n");
  }

  // Wrong flags, invalid JSON and a damaged record still get the usage text.
  assert.match(f.replay(false, demo, limit("29")), /^Use node replay\.mjs/);
  assert.match(f.replay(false, "{"), /^Use node replay\.mjs/);
  const record = join(f.stage, "comparison.json");
  const saved = readFileSync(record, "utf8");
  for (const damaged of ["{", "null", JSON.stringify({ ...JSON.parse(saved), inputSha256: undefined })]) {
    writeFileSync(record, damaged);
    assert.match(f.replay(false, march), /^Use node replay\.mjs/);
  }
  assert.equal(runs(), before);

  writeFileSync(record, saved);
  assert.equal(JSON.parse(f.replay()).matchesSavedResult, true);
});

test("fail at the selected limit even if the calculation exits cleanly", t => {
  const input = '{"n":21}';
  const code = 'if (process.getBuiltinModule("node:fs").existsSync("hang")) for (;;);\n' +
    "export function buildReport({ n }: { n: number }) { return n * 2; }";
  const f = fixture(t, { code, input });
  f.finish();
  f.make(true, input, limit("3600"));
  f.replay(true, input, limit("3600"));
  // Patch only the parent process, so nothing waits for the real limit.
  const patched = patch => f.call(["--import", "data:text/javascript," + encodeURIComponent(patch),
    join(here, "replay.mjs"), f.stage, ...limit("3600")], input, false);

  // The matching result arrives, but the clock has reached the limit.
  assert.match(patched(`let time = 0;
    Object.defineProperty(performance, "now", { value: () => (time += 3_600_000) });`), /3600-second limit/);

  // The timer gets the selected limit and stops a calculation that never returns.
  writeFileSync(join(f.cwd, "hang"), "");
  const error = patched(`const start = setTimeout;
    globalThis.setTimeout = (stop, ms) => { console.error("timer " + ms); return start(stop, 0); };`);
  assert.match(error, /^timer 3600000$/m);
  assert.match(error, /3600-second limit/);
});

test("plan explains a local-only input and keeps the worker and request intact", t => {
  const input = '{"boxes":[]}';
  const f = fixture(t, { input, code: "export function buildReport() { return 0; }" });
  f.finish();
  assert.match(plan(f, 1, input), /A list is empty/);
  assert.doesNotMatch(f.make(false), /A list is empty/);
  assert(!existsSync(f.stage));
});

test("plan requires the exact saved answer from result-checked", t => {
  const f = fixture(t, { code: "export function buildReport() { return 7; }" });
  f.finish();
  const receipt = f.call(["first-job/worker.mjs", "confirm", "sample-1"], sample);
  for (const reply of ['process.exit(1)', 'console.log(8)', 'process.stdout.write("7")']) {
    writeFileSync(f.worker, `if (process.argv[2] === "confirm") process.stdout.write(${JSON.stringify(receipt)});
      else if (process.argv[2] === "result-checked") { console.error("private-output"); ${reply}; }
      else console.log(7);`);
    assert.match(plan(f, 1), /Do not resubmit.*result-checked/);
  }
});

test("ask for a fresh sample if the worker cannot confirm the result size", t => {
  const f = fixture(t);
  const receipt = JSON.parse(f.finish());
  for (const bytes of [undefined, null, "64", -1, 0, 1.5]) {
    const reply = JSON.stringify({ ...receipt, bytes });
    writeFileSync(f.worker, `console.log(${JSON.stringify(reply)});`);
    assert.match(f.make(false), /current worker in a separate app/);
    assert(!existsSync(f.stage));
  }
});

test("wrap a top-level list of records for the job but keep the original sample", async t => {
  const row = { label: "café", grams: 350 };
  const rows = [row, { grams: 205, label: "📦" }];
  const input = JSON.stringify(rows, null, 2) + "\n";
  const code = "export function buildReport(rows: { grams: number }[]) { " +
    "return rows.reduce((total, row) => total + row.grams, 0); }";
  const f = fixture(t, { separate: true, code, input });
  const flags = limit("60");
  f.finish();
  f.make(true, input, flags);

  const record = join(f.stage, "comparison.json");
  const proof = JSON.parse(readFileSync(record));
  assert.equal(proof.inputEnvelope, "items");
  assert.equal(proof.inputSha256, hash("sha256", input));
  assert.equal(readFileSync(join(f.stage, "jobs/calculation.ts"), "utf8"), code);

  const manifest = JSON.parse(readFileSync(join(f.stage, "jobs/measure.json")));
  assert.equal(manifest.timeoutSeconds, 60);
  assert.deepEqual(manifest.inputSchema, {
    type: "object", required: ["items"], additionalProperties: false, properties: {
      items: { type: "array", minItems: 1, maxItems: 1000, items: {
        type: "object", required: ["label", "grams"], additionalProperties: false, properties: {
          label: { type: "string", minLength: 1, maxLength: 100 },
          grams: { type: "number", minimum: -1e9, maximum: 1e9 },
        },
      } },
    },
  });

  const { default: job } = await import(pathToFileURL(join(f.stage, "jobs/measure.ts")));
  assert.equal(job.timeoutSeconds, 60);
  assert.equal(await job.run(job.input.parse({ items: rows })), 555);
  for (const bad of [rows, {}, { items: rows, extra: true }, { items: [] }, { items: Array(1001).fill(row) },
    { items: [row, { grams: 1 }] }, { items: [{ ...row, grams: 1e10 }] }]) {
    assert.throws(() => job.input.parse(bad), /Invalid calculation input/);
  }

  assert.equal(JSON.parse(f.replay(true, input, flags)).matchesSavedResult, true);
  f.replay(false, JSON.stringify(rows), flags); // Same value, different bytes.
  for (const inputEnvelope of [undefined, "other"]) {
    writeFileSync(record, JSON.stringify({ ...proof, inputEnvelope }));
    f.replay(false, input, flags);
  }
});

test("leave an object with its own items field unwrapped", t => {
  const input = '{"items":[50,75,125]}';
  const code = "export function buildReport({ items }: { items: number[] }) { return items.length; }";
  const f = fixture(t, { code, input });
  f.finish();
  f.make();
  const record = join(f.stage, "comparison.json");
  const proof = JSON.parse(readFileSync(record));
  assert(!Object.hasOwn(proof, "inputEnvelope"));
  const { inputSchema } = JSON.parse(readFileSync(join(f.stage, "jobs/measure.json")));
  assert.equal(inputSchema.properties.items.items.type, "number");
  assert(readFileSync(join(f.stage, "jobs/measure.ts"), "utf8").includes("return calculate(input);"));
  assert.equal(JSON.parse(f.replay()).matchesSavedResult, true);

  writeFileSync(record, JSON.stringify({ ...proof, inputEnvelope: "items" }));
  f.replay(false);
});

test("check a sample for staging from stdin alone without leaks, writes or execution", t => {
  const [empty, trapped] = ["empty", "trapped"].map(name => {
    const cwd = mkdtempSync(join(tmpdir(), `stage-input-${name}-`));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    return cwd;
  });
  // Any attempt to run the app or its worker leaves a new file.
  mkdirSync(join(trapped, "first-job"));
  for (const file of ["report.ts", "first-job/worker.mjs", "first-job/check-job-input.mjs"]) {
    writeFileSync(join(trapped, file), 'process.getBuiltinModule("node:fs").writeFileSync("called", "");');
  }
  writeFileSync(join(trapped, "first-job/job.json"), '{"spec":"./report.ts#buildReport"}');
  const before = [snapshot(empty), snapshot(trapped)];

  const stage = join(here, "stage.mjs");
  const cli = join(here, "../first-worker.mjs");
  const run = (cwd, args, input, env = {}) => spawnSync(process.execPath, args, {
    cwd, env: { TMPDIR: cwd, ...env }, input, encoding: "utf8", timeout: 15000,
  });
  const refuse = (result, status, reason) => {
    assert.equal(result.status, status, result.stderr);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, reason);
    assert.doesNotMatch(result.stderr, /private|xx|300|fromMs|1800000000000/);
  };
  const pass = envelope => `{"mode":"input-only","ok":true,"inputEnvelope":${envelope}}\n`;
  const fields = make => Object.fromEntries(Array.from({ length: 16 }, (_, i) => [String(i).padStart(40, "x"), make()]));
  const shapeLimits = /^The sample does not fit the staged shape limits/;
  const parser = /Check the original bytes with --check-input/;
  const wrapper = /request wrapper exceed the hosted 256 KiB limit/;

  for (const script of [stage, cli]) {
    const command = [script, "--check-stage-input"];
    for (const cwd of [empty, trapped]) {
      for (const [input, envelope] of [
        ['{"region":"private","range":{"from":2,"to":4},"days":[1,2]}', "null"],
        ['[{"sku":"private","grams":350}]', '"items"'],
        ['{"items":[50,75,125]}', "null"],
      ]) {
        const result = run(cwd, command, input);
        assert.equal(result.status, 0, result.stderr);
        assert.equal(result.stdout, pass(envelope));
        assert.equal(result.stderr, "");
      }
    }
    for (const [input, reason] of [
      ['{"private":{"team":{"id":42}}}', shapeLimits],
      ['{"private-name":1}', shapeLimits],
      ['[1,"private"]', shapeLimits],
      ["[]", shapeLimits],
      ['{"private":1e300}', /between -1000000000 and 1000000000 inclusive/],
      ['{"fromMs":1800000000000}', /between -1000000000 and 1000000000 inclusive/],
      ['"private"', /^Use a JSON object or a list/],
      ['{"private":1,"private":2}', parser],
      ['{"private":', parser],
      ["", parser],
      // The raw bytes fit in 256 KiB. The request wrapper does not.
      [`{"note":"${"x".repeat(262144 - 11)}"}`, wrapper],
      [`["${"x".repeat(262144 - 4)}"]`, wrapper],
      [JSON.stringify(fields(() => [fields(() => 1)])), /keep the manifest within 64 KiB/],
    ]) refuse(run(trapped, command, input), 1, reason);

    for (const extra of [["--private"], ["private"], ["--name", "v2"], limit("60"), ["--separate-state"]]) {
      refuse(run(trapped, [...command, ...extra], "{}"), script === cli ? 2 : 1,
        script === cli ? /^Unexpected arguments/ : /^Use --check-stage-input/);
    }
  }

  const terminal = 'Object.defineProperty(process.stdin, "isTTY", { value: true });';
  refuse(run(trapped, ["--import", "data:text/javascript," + encodeURIComponent(terminal), stage, "--check-stage-input"], '{"n":1}'),
    1, /^Use --check-stage-input/);
  // The input comes from stdin, so a directory change by npm does not matter.
  refuse(run(trapped, [stage, "--check-stage", "--check-stage-input"], '{"n":1}'), 1, /^Use node stage/);
  const moved = run(empty, [cli, "--check-stage-input"], '{"n":1}', { npm_lifecycle_event: "npx", INIT_CWD: trapped });
  assert.equal(moved.stdout, pass("null"), moved.stderr);
  assert.deepEqual([snapshot(empty), snapshot(trapped)], before);
});

const checkInput = value => spawnSync(process.execPath, [join(here, "stage.mjs"), "--check-stage-input"], {
  env: {}, input: JSON.stringify(value), encoding: "utf8", timeout: 15000,
});

// The synthetic field names, strings and numbers below include distinctive markers.
function assertRefusal(value, advice, item) {
  const { status, stdout, stderr } = checkInput(value);
  assert.equal(status, 1, stderr);
  assert.equal(stdout, "");
  assert.match(stderr, advice);
  assert.equal(stderr.match(/ Check list item (\d+)\.\n$/)?.[1], item && String(item), stderr);
  assert.doesNotMatch(stderr, /secret|hidden|4242/i);
}

test("name the first shape refusal without repeating the sample", () => {
  const row = { secretId: 4242 };
  const long = "hidden".repeat(17);
  const crowded = Object.fromEntries(Array.from({ length: 17 }, (_, i) => ["secret" + i, 4242]));
  for (const [value, advice, item] of [
    [{}, /limits\. An object has no fields\. Use 1–16/],
    [crowded, /limits\. An object has too many fields\. Use 1–16/],
    [{ "secret-id": 4242 }, /limits\. A field name is not allowed\. Start with an ASCII letter/],
    [{ secretId: null }, /limits\. A value is null\./],
    [{ secretId: "" }, /limits\. A string is empty\. Use 1–100/],
    [{ secretId: long }, /limits\. A string is too long\. Use 1–100/],
    [{ secretId: { secretInner: [4242] } }, /limits\. A flat record contains another object or list\./],
    [{ secretId: [] }, /limits\. A list is empty\. Use 1–1,000/],
    // The mismatch is past the size limit, so no item number appears.
    [[...Array(1000).fill(4242), "hidden"], /limits\. A list has too many items\. Use 1–1,000/],
    [[...Array(999).fill(4242), "hidden"], /limits\. A list item has a different type from item 1\./, 1000],
    [[[4242]], /limits\. A list contains another list\./, 1],
    [["hidden", row], /limits\. A list item has a different type from item 1\./, 2],
    [[row, "hidden"], /limits\. A list item has a different type from item 1\./, 2],
    [[true, { secretId: 4242 }], /limits\. A list item has a different type from item 1\./, 2],
    [[true, false, "hidden"], /limits\. A list item has a different type from item 1\./, 3],
    [[{ secretId: 4242 }, 4242], /limits\. A list item has a different type from item 1\./, 2],
    [[null, 4242], /limits\. A value is null\./, 1],
    [["hidden", long], /limits\. A string is too long\./, 2],
    [["hidden", null], /limits\. A value is null\./, 2],
    [[4242, null], /limits\. A value is null\./, 2],
    [["hidden", 4242e9], /^Staged input numbers must be between -1000000000 and 1000000000 inclusive\./, 2],
  ]) assertRefusal(value, advice, item);
});

test("accept records with matching fields in a different order", () => {
  const { status, stdout, stderr } = checkInput([{ secretId: 4242, secretName: "hidden" }, { secretName: "hidden", secretId: 4242 }]);
  assert.equal(status, 0, stderr);
  assert.equal(stdout, '{"mode":"input-only","ok":true,"inputEnvelope":"items"}\n');
  assert.equal(stderr, "");
});

test("number the first record that differs after correct rows", () => {
  const rows = [{ secretId: 4242, secretName: "hidden" }, { secretName: "hidden", secretId: 4242 }];
  for (const [bad, advice] of [
    [{ secretId: 4242 }, /limits\. A record has different field names from item 1\./],
    [{ secretId: 4242, secretLabel: "hidden" }, /limits\. A record has different field names from item 1\./],
    [{ secretId: "hidden", secretName: "hidden" }, /limits\. A field has a different type from the same field in item 1\./],
    [{ secretId: 4242e9, secretName: "hidden" }, /^Staged input numbers must be between -1000000000 and 1000000000 inclusive\./],
    [null, /limits\. A value is null\./],
  ]) assertRefusal({ secretRows: [...rows, bad, bad] }, advice, 3);
});

test("count the items wrapper toward the hosted request size", t => {
  const code = "export function buildReport(rows: unknown[]) { return rows.length; }";
  const size = items => Buffer.byteLength(JSON.stringify({ input: { items } }));
  const rows = Array.from({ length: 1000 }, () => ({ label: "x".repeat(100), note: "x".repeat(100), code: "x" }));
  let left = 262144 - size(rows);
  for (const row of rows) {
    const added = Math.min(left, 99);
    row.code += "x".repeat(added);
    left -= added;
  }
  const exact = JSON.stringify(rows);
  const over = exact.replace("x", "é"); // Same character count, one more UTF-8 byte.
  assert.equal(size(JSON.parse(exact)), 262144);
  assert.equal(size(JSON.parse(over)), 262145);

  const f = fixture(t, { code, input: exact });
  f.finish();
  assert.match(f.make(false, over), /request wrapper exceed the hosted 256 KiB limit/);
  assert(!existsSync(f.stage));
  f.make();
});
