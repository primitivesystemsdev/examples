// Synthetic records in temporary directories. The command runs as a separate process.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import { mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const script = join(import.meta.dirname, "check-preview.mjs");
const secret = "UNTRUSTED_TEXT";
const flag = "--max-credit-micro-usd";
const timeFlag = "--timeout-seconds";
const sha = data => hash("sha256", data);
const manifestText = (edit = {}) => JSON.stringify({
  name: "my-job", timeoutSeconds: 30, maxAttempts: 1,
  inputSchema: {
    type: "object", properties: { rate: { type: "number", description: `${secret} \u00e9` } },
    required: ["rate"], additionalProperties: false,
  },
  ...edit,
}, null, 2) + "\n";

const command = (...args) => invoke(script, ...args);
function invoke(file, ...args) {
  const child = spawnSync(process.execPath, [file, ...args], { env: {}, encoding: "utf8", timeout: 5000 });
  assert.ifError(child.error);
  assert.ok(!(child.stdout + child.stderr).includes(secret), "untrusted text was printed");
  return child;
}

function fails(child, ...patterns) {
  assert.equal(child.status, 1, child.stdout);
  assert.equal(child.stdout, "");
  for (const pattern of patterns) assert.match(child.stderr, pattern);
}

function fixture(t, name = "my-job", timeout = 30, manifest = manifestText({ name, timeoutSeconds: timeout })) {
  const root = mkdtempSync(join(tmpdir(), "preview check "));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const stage = join(root, "review");
  mkdirSync(join(stage, "jobs"), { recursive: true });
  const contents = {
    [`jobs/${name}.ts`]: `throw Error("${secret} entry");\n`,
    [`jobs/${name}.json`]: manifest,
    "jobs/calculation.ts": `throw Error("${secret} source");\n`,
  };
  const files = Object.entries(contents).map(([file, text]) => {
    writeFileSync(join(stage, file), text);
    return { file, bytes: Buffer.byteLength(text), digest: sha(text) };
  });
  const build = {
    schemaVersion: 1, status: "preview", mode: "offline", backend: "local-process", name, entry: `jobs/${name}.ts`,
    timeoutSeconds: timeout, maxAttempts: 1, bytes: 986, digest: "a".repeat(64), bodyHash: "b".repeat(64), note: secret,
    target: { baseUrl: null, projectId: null, environment: null },
  };
  const original = {
    comparison: {
      name, entrySha256: files[0].digest, manifestSha256: files[1].digest, sourceSha256: files[2].digest,
      inputSha256: sha("input"), resultSha256: sha("result"),
    },
    validate: { ...build, operation: "validate", planId: "plan_1", observedAt: "2026-01-01T00:00:00Z", files },
    preview: { ...build, operation: "deploy", planId: "plan_2", observedAt: "2026-01-02T00:00:00Z", files: structuredClone(files).reverse() },
  };
  const paths = {
    comparison: join(stage, "comparison.json"), validate: join(root, "validate.json"), preview: join(root, "preview.json"),
  };
  const args = [stage, paths.validate, paths.preview];
  function save(edit = () => {}) {
    const records = structuredClone(original);
    edit(records);
    for (const [key, value] of Object.entries(records)) writeFileSync(paths[key], JSON.stringify(value));
  }
  function run(edit, ...extra) {
    save(edit);
    return command(...args, ...extra);
  }
  return { root, stage, paths, args, files, contents, save, run };
}

test("matching files and previews pass despite new plan IDs, times and file order", t => {
  for (const name of ["my-job", "a", "a" + "1".repeat(30)]) {
    const child = fixture(t, name).run();
    assert.equal(child.status, 0, child.stderr);
    assert.equal(child.stderr, "");
    assert.ok(child.stdout.includes(`Both offline previews match the 3 staged files for ${name}.`));
    assert.match(child.stdout, /986 bytes/);
    assert.match(child.stdout, /does not approve or start a deployment/);
  }
});

test("report an array mapping only when the comparison and job agree", t => {
  const mark = ({ comparison }) => { comparison.inputEnvelope = "items"; };
  fails(fixture(t).run(mark), /input envelope/);
  const schema = {
    type: "object", properties: { items: { type: "array", items: { type: "number" } } },
    required: ["items"], additionalProperties: false,
  };
  const { run } = fixture(t, "my-job", 30, manifestText({ inputSchema: schema }));
  const mapped = run(mark);
  assert.equal(mapped.status, 0, mapped.stderr);
  assert.match(mapped.stdout, /original array for local comparison/);
  fails(run(({ comparison }) => { comparison.inputEnvelope = secret; }), /input envelope/);
  // The same schema can describe an ordinary object with an items field.
  const ordinary = run();
  assert.equal(ordinary.status, 0, ordinary.stderr);
  assert.doesNotMatch(ordinary.stdout, /original array/);
});

test("an optional credit limit checks both estimates without changing the default", t => {
  const { run } = fixture(t);
  const estimates = (edit = () => {}) => ({ validate, preview }) => {
    for (const record of [validate, preview]) {
      Object.assign(record, { priceRevision: secret, reservedSeconds: 90, maxCreditMicroUsd: 1234, maxIncrementalMicroUsd: 0 });
    }
    edit(validate, preview);
  };

  const legacy = `Both offline previews match the 3 staged files for my-job.\nThe bundle is 986 bytes with SHA-256 ${"a".repeat(64)}.\nThis compares saved files only. It does not approve or start a deployment.\n`;
  for (const edit of [undefined, estimates(first => { first.maxCreditMicroUsd = secret; })]) {
    const child = run(edit);
    assert.deepEqual([child.status, child.stdout, child.stderr], [0, legacy, ""]);
  }

  for (const limit of ["1234", "2000", "9007199254740991"]) {
    const child = run(estimates(), flag, limit);
    assert.equal(child.status, 0, child.stderr);
    assert.ok(child.stdout.startsWith(legacy));
    assert.match(child.stdout, /reserves 90 seconds and up to 1234 micro-USD/);
    assert.ok(child.stdout.includes(`your limit of ${limit} micro-USD`));
    assert.match(child.stdout, /offline check did not contact an account, check a balance or approve a run/);
  }
  for (const limit of ["0", "1233"]) fails(run(estimates(), flag, limit), /exceeds --max-credit/);

  for (const [key, value] of [["priceRevision", "other"], ["maxCreditMicroUsd", 1235]]) {
    fails(run(estimates((_, second) => { second[key] = value; }), flag, "2000"), /differs between previews/);
  }
  fails(run(undefined, flag, "2000"), /VALIDATE_JSON needs an estimate/, /PREVIEW_JSON needs an estimate/);
  for (const [key, value] of [
    ["priceRevision", ""], ["priceRevision", "  "], ["priceRevision", 1], ["reservedSeconds", 30], ["reservedSeconds", "90"],
    ["maxCreditMicroUsd", 0], ["maxCreditMicroUsd", 1.5], ["maxCreditMicroUsd", secret],
    ["maxCreditMicroUsd", 2 ** 53], ["maxIncrementalMicroUsd", 1], ["maxIncrementalMicroUsd", undefined],
  ]) {
    const child = run(estimates((...both) => { for (const estimate of both) estimate[key] = value; }), flag, "2000");
    fails(child, /VALIDATE_JSON needs an estimate/, /PREVIEW_JSON needs an estimate/);
  }

  for (const limit of ["", "-1", "+1", "01", "1.0", "1e3", " 1", "1\n", "1usd", "9007199254740992", secret]) {
    const child = run(estimates(), flag, limit);
    assert.equal(child.status, 2, child.stderr);
    assert.equal(child.stdout, "");
    assert.match(child.stderr, /needs a nonnegative whole number of micro-USD/);
  }
  for (const extra of [[flag], [flag, "2000", secret], ["--other", "2000"]]) {
    fails(run(estimates(), ...extra), /Use node check-preview\.mjs/);
  }
});

// Estimates for a 900-second job. Pass other values for other limits.
const priced = (edit = () => {}, reservedSeconds = 960, maxCreditMicroUsd = 96000) => ({ validate, preview }) => {
  for (const record of [validate, preview]) {
    Object.assign(record, { priceRevision: "usage-usd-1", reservedSeconds, maxCreditMicroUsd, maxIncrementalMicroUsd: 0 });
  }
  edit(validate, preview);
};

test("a longer time limit passes only within its credit limit", t => {
  for (const [timeout, reserved, credit] of [[31, 91, 9100], [900, 960, 96000], [3600, 3660, 366000]]) {
    const { run } = fixture(t, "my-job", timeout);
    const estimates = priced(undefined, reserved, credit);
    const child = run(estimates, timeFlag, `${timeout}`, flag, `${credit}`);
    assert.equal(child.status, 0, child.stderr);
    assert.equal(child.stderr, "");
    for (const text of [
      `show ${timeout} seconds and 1 attempt`, "Current pricing was not checked",
      `reserves ${reserved} seconds and up to ${credit} micro-USD`, "or approve a run",
    ]) assert.ok(child.stdout.includes(text), text);
    fails(run(estimates, timeFlag, `${timeout}`, flag, `${credit - 1}`), /exceeds --max-credit/);
  }
});

test("an explicit 30-second limit prints the default output", t => {
  const { run } = fixture(t);
  const estimates = priced(undefined, 90, 9000);
  for (const extra of [[], [flag, "9000"]]) {
    const expected = run(estimates, ...extra);
    const child = run(estimates, timeFlag, "30", ...extra);
    assert.equal(child.status, 0, child.stderr);
    assert.equal(child.stdout, expected.stdout);
  }
});

test("invalid time limits, a missing credit limit and misplaced flags fail", t => {
  const { run } = fixture(t, "my-job", 900);
  for (const value of ["", "0", "29", "3601", "10000", "0900", "+900", "-900", "900.0", "9e2", "0x384", " 900", "900 ", "900\n", "900s", secret]) {
    const child = run(priced(), timeFlag, value, flag, "96000");
    assert.equal(child.status, 2, child.stderr);
    assert.equal(child.stdout, "");
    assert.match(child.stderr, /whole number from 30 to 3600/);
  }
  const uncapped = run(priced(), timeFlag, "900");
  assert.equal(uncapped.status, 2, uncapped.stderr);
  assert.equal(uncapped.stdout, "");
  assert.match(uncapped.stderr, /requires --max-credit-micro-usd/);
  for (const extra of [
    [timeFlag], [timeFlag, "900", flag], [flag, "96000", timeFlag, "900"], [timeFlag, "900", timeFlag, "900"],
    [timeFlag, "900", flag, "96000", secret], [timeFlag, "900", "--other", "96000"], [`${timeFlag}=900`, flag, "96000"],
  ]) fails(run(priced(), ...extra), /Use node check-preview\.mjs/);
});

test("the time limit must match the manifest and both previews", t => {
  const extra = [timeFlag, "900", flag, "1000000"];
  const { run } = fixture(t, "my-job", 900);
  const mismatch = [/my-job\.json must set/, /VALIDATE_JSON must show/, /PREVIEW_JSON must show/];
  fails(run(priced()), ...mismatch);
  fails(run(priced(), timeFlag, "901", flag, "1000000"), ...mismatch);
  for (const [index, label] of ["VALIDATE_JSON", "PREVIEW_JSON"].entries()) {
    for (const [key, value] of [["timeoutSeconds", 30], ["timeoutSeconds", "900"], ["maxAttempts", 2]]) {
      const child = run(priced((...both) => { both[index][key] = value; }), ...extra);
      fails(child, new RegExp(`${label} must show 900 seconds and 1 attempt`));
      assert.doesNotMatch(child.stderr, /must set/);
    }
  }

  // These manifests match every saved hash, so only their settings are wrong.
  const settings = { timeoutSeconds: 900 };
  for (const manifest of [
    ...[{ timeoutSeconds: 30 }, { timeoutSeconds: "900" }, { timeoutSeconds: undefined }, { maxAttempts: 2 },
      { maxAttempts: undefined }, { name: secret }].map(edit => manifestText({ ...settings, ...edit })),
    "null", "[]", "{" + secret,
  ]) {
    const child = fixture(t, "my-job", 900, manifest).run(priced(), ...extra);
    fails(child, /my-job\.json must set name my-job, timeoutSeconds 900 and maxAttempts 1/);
    assert.doesNotMatch(child.stderr, /_JSON|comparison\.json/);
  }
  fails(fixture(t, "my-job", 30, manifestText(settings)).run(), /my-job\.json must set name my-job, timeoutSeconds 30/);
});

test("a longer time limit needs matching estimates at the published price", t => {
  const { run } = fixture(t, "my-job", 900);
  const extra = [timeFlag, "900", flag, "1000000"];
  const wrong = [
    ["priceRevision", "usage-usd-2", /needs priceRevision usage-usd-1/],
    ["maxCreditMicroUsd", 95999, /maxCreditMicroUsd of 96000/],
    ["maxCreditMicroUsd", 96001, /maxCreditMicroUsd of 96000/],
    ["reservedSeconds", 90, /reservedSeconds of 960/],
    ["maxIncrementalMicroUsd", 1, /maxIncrementalMicroUsd of 0/],
  ];
  for (const [key, value, message] of wrong) {
    fails(run(priced((...both) => { for (const record of both) record[key] = value; }), ...extra), message);
    for (const index of [0, 1]) {
      const child = run(priced((...both) => { both[index][key] = value; }), ...extra);
      fails(child, /differs between previews|needs an estimate/);
    }
  }
  fails(run(undefined, ...extra), /VALIDATE_JSON needs an estimate/, /PREVIEW_JSON needs an estimate/);
});

const projectFlag = "--development-project";
const projectId = "prj_" + "c".repeat(32);
const planId = "plan_" + "d".repeat(32);
const confirmation = "The saved preview targets the specified development project.\nOnly the saved target was checked. Nothing was authenticated or uploaded.\n";
const guarded = [flag, "9000", projectFlag, projectId];
// Only the deploy preview names a target. The validate record keeps its null target.
const targeted = (edit = () => {}) => records => {
  priced(undefined, 90, 9000)(records);
  records.preview.target = { baseUrl: "https://primitivesystems.dev", projectId, environment: "development" };
  records.preview.planId = planId;
  edit(records);
};
const misplaced = [
  [projectFlag, projectId], [timeFlag, "30", projectFlag, projectId], [projectFlag, projectId, flag, "9000"],
  [flag, "9000", projectFlag], [flag, projectFlag, projectId], [...guarded, projectFlag, projectId],
  [flag, "9000", ...guarded], [...guarded, timeFlag, "30"], [...guarded, secret],
  [flag, "9000", `${projectFlag}=${projectId}`],
];

function hidesIds(child) {
  assert.doesNotMatch(child.stdout + child.stderr, /(prj|plan)_\w/i);
}

function rejects(child, ...patterns) {
  fails(child, ...patterns);
  hidesIds(child);
  assert.ok(!child.stderr.includes(confirmation));
}

test("a development project check adds only a confirmation on stderr", t => {
  for (const [timeout, edit, extra] of [
    [30, undefined, [flag, "9000"]],
    [30, undefined, [timeFlag, "30", flag, "9000"]],
    [900, priced(), [timeFlag, "900", flag, "96000"]],
  ]) {
    const { run } = fixture(t, "my-job", timeout);
    const before = run(targeted(edit), ...extra);
    assert.deepEqual([before.status, before.stderr], [0, ""]);
    const child = run(targeted(edit), ...extra, projectFlag, projectId);
    assert.deepEqual([child.status, child.stdout, child.stderr], [0, before.stdout, confirmation]);
    hidesIds(child);
  }
});

test("a changed, missing or null preview target fails without printing IDs", t => {
  const { args, run } = fixture(t);
  const wrongUrl = /must target https:\/\/primitivesystems\.dev/;
  const wrongEnvironment = /must target the development environment/;
  const wrongProject = /does not target the project/;
  const wrongPlan = /needs a planId/;
  for (const [key, message, values] of [
    ["baseUrl", wrongUrl, ["http://primitivesystems.dev", "https://primitivesystems.dev/", "https://api.primitivesystems.dev",
      "https://primitivesystems.dev.example.com", ["https://primitivesystems.dev"]]],
    ["environment", wrongEnvironment, ["production", "Development", ["development"]]],
    ["projectId", wrongProject, ["prj_" + "e".repeat(32), projectId.toUpperCase(), planId, [projectId]]],
  ]) {
    for (const value of [undefined, null, secret, ...values]) {
      rejects(run(targeted(({ preview }) => { preview.target[key] = value; }), ...guarded), message);
    }
  }
  for (const value of [undefined, null, secret, []]) {
    rejects(run(targeted(({ preview }) => { preview.target = value; }), ...guarded), wrongUrl, wrongEnvironment, wrongProject);
  }
  for (const value of [undefined, null, secret, "plan_2", projectId, "plan_" + "D".repeat(32), planId + "d", planId + "\n", [planId]]) {
    rejects(run(targeted(({ preview }) => { preview.planId = value; }), ...guarded), wrongPlan);
  }

  // A correct target in the validate record cannot stand in for the preview.
  const moved = targeted(({ validate, preview }) => {
    Object.assign(validate, { target: preview.target, planId });
    Object.assign(preview, { target: null, planId: null });
  });
  rejects(run(moved, ...guarded), wrongUrl, wrongEnvironment, wrongProject, wrongPlan);
  run(targeted());
  rejects(command(args[0], args[2], args[1], ...guarded), /argument order/);
  // A correct target does not hide another failed check.
  rejects(run(targeted(), flag, "8999", projectFlag, projectId), /exceeds --max-credit/);
});

test("an invalid project ID, missing credit limit or misplaced project flag fails", t => {
  const { run } = fixture(t);
  for (const value of ["", secret, "c".repeat(32), planId, "prj_" + "C".repeat(32), projectId.slice(0, -1), projectId + "c", projectId + "\n", " " + projectId]) {
    const child = run(targeted(), flag, "9000", projectFlag, value);
    assert.deepEqual([child.status, child.stdout], [2, ""]);
    assert.match(child.stderr, /--development-project needs a project ID/);
    hidesIds(child);
  }
  for (const extra of misplaced) rejects(run(targeted(), ...extra), /Use node check-preview\.mjs/);
});

test("the worker CLI passes on a valid project flag and rejects misplaced ones", t => {
  const { args, run } = fixture(t);
  const expected = run(targeted(), ...guarded);
  const cli = (...extra) => {
    const child = spawnSync(process.execPath, [join(import.meta.dirname, "../first-worker.mjs"), "--check-preview", ...args, ...extra],
      { env: {}, encoding: "utf8", timeout: 10000 });
    assert.ifError(child.error);
    assert.ok(!(child.stdout + child.stderr).includes(secret), "untrusted text was printed");
    hidesIds(child);
    return child;
  };
  const child = cli(...guarded);
  assert.deepEqual([child.status, child.stdout, child.stderr], [0, expected.stdout, confirmation]);
  for (const extra of misplaced) {
    const invalid = cli(...extra);
    assert.deepEqual([invalid.status, invalid.stdout], [2, ""]);
    assert.match(invalid.stderr, /Unexpected arguments/);
  }
});

test("changed or invalid record fields fail with a specific correction", t => {
  const { run } = fixture(t);
  for (const [field, value, message] of [
    ["validate.schemaVersion", 2, /VALIDATE_JSON is not offline/],
    ["validate.operation", "deploy", /argument order/],
    ["preview.status", secret, /PREVIEW_JSON is not offline/],
    ["preview.mode", "hosted", /PREVIEW_JSON is not offline/],
    ["preview.backend", "aws", /PREVIEW_JSON is not offline/],
    ["preview.name", secret, /different job/],
    ["validate.entry", secret, /different job/],
    ["validate.timeoutSeconds", 31, /30 seconds and 1 attempt/],
    ["preview.maxAttempts", 2, /30 seconds and 1 attempt/],
    ["preview.bytes", 987, /Bundle size/],
    ["preview.digest", "c".repeat(64), /Bundle hash/],
    ["validate.bodyHash", secret, /Upload body hash/],
    ["validate.files", null, /exactly 3 files/],
    ["preview.files.3", { file: secret }, /exactly 3 files/],
    ["validate.files.0", null, /my-job\.ts does not match VALIDATE_JSON/],
    ["validate.files.1.bytes", 0, /my-job\.json does not match VALIDATE_JSON/],
    ["preview.files.0.digest", secret, /calculation\.ts does not match PREVIEW_JSON/],
    ["preview.files.0.file", "jobs/my-job.ts", /calculation\.ts does not match PREVIEW_JSON/],
    ["comparison.inputSha256", secret, /inputSha256/],
    ["comparison.resultSha256", "A".repeat(64), /resultSha256/],
  ]) {
    const child = run(records => {
      const parts = field.split(".");
      const key = parts.pop();
      parts.reduce((object, part) => object[part], records)[key] = value;
    });
    fails(child, message);
  }
  fails(run(({ validate, preview }) => { validate.bytes = preview.bytes = -1; }), /Bundle size/);
});

test("invalid job names stop before use as a path", t => {
  const { run } = fixture(t);
  for (const name of ["calculation", "", "My-job", "1job", "../job", "job\n", "j\u00f6b", "a".repeat(32), null, ["my-job"]]) {
    fails(run(({ comparison }) => { comparison.name = name; }), /valid job name/);
  }
});

test("same-size changes to each staged file are found, even when the saved records agree", t => {
  const { stage, files, contents, run } = fixture(t);
  for (const [index, key] of ["entrySha256", "manifestSha256", "sourceSha256"].entries()) {
    const { file } = files[index];
    const changed = Buffer.from(contents[file]);
    changed[0] ^= 1;
    writeFileSync(join(stage, file), changed);
    const line = label => new RegExp(`${file} does not match ${label}`);
    fails(run(), line("comparison.json"), line("VALIDATE_JSON"), line("PREVIEW_JSON"));

    const updated = run(({ validate, preview }) => {
      for (const record of [validate, preview]) record.files.find(item => item.file === file).digest = sha(changed);
    });
    fails(updated, line("comparison.json"));
    assert.doesNotMatch(updated.stderr, /_JSON/);

    const compared = run(({ comparison }) => { comparison[key] = sha(changed); });
    fails(compared, line("VALIDATE_JSON"), line("PREVIEW_JSON"));
    assert.doesNotMatch(compared.stderr, /comparison\.json/);
    writeFileSync(join(stage, file), contents[file]);
  }
});

test("linked job files and a linked jobs directory fail", { skip: process.platform === "win32" }, t => {
  const { root, stage, files, contents, run } = fixture(t);
  for (const { file } of files) {
    const target = join(root, "target");
    writeFileSync(target, contents[file]);
    rmSync(join(stage, file));
    symlinkSync(target, join(stage, file));
    fails(run(), /symbolic link/);
    rmSync(join(stage, file));
    writeFileSync(join(stage, file), contents[file]);
  }
  renameSync(join(stage, "jobs"), join(root, "jobs"));
  symlinkSync(join(root, "jobs"), join(stage, "jobs"));
  fails(run(), /symbolic link/);
});

test("missing files, invalid JSON and wrong arguments fail clearly", t => {
  const { stage, paths, args, run } = fixture(t);
  for (const [key, label] of [["comparison", /comparison\.json/], ["validate", /VALIDATE_JSON/], ["preview", /PREVIEW_JSON/]]) {
    run();
    writeFileSync(paths[key], "{" + secret);
    fails(command(...args), label, /not valid JSON/);
    writeFileSync(paths[key], "null");
    fails(command(...args), label);
    rmSync(paths[key]);
    fails(command(...args), label, /missing or unreadable/);
  }
  fails(command(), /Use node check-preview\.mjs/);
  fails(command(...args, secret), /Use node check-preview\.mjs/);
  assert.equal(run().status, 0);
  fails(command(args[0], args[2], args[1]), /argument order/);
  rmSync(join(stage, "jobs/calculation.ts"));
  fails(run(), /calculation\.ts is missing/);
});

function trial(t, seconds = 30, cost = (seconds + 60) * 100, answer = ["ok"]) {
  const { root, save, paths } = fixture(t, "my-job", seconds);
  const records = join(root, "records");
  const input = join(root, "my input.json");
  const bytes = '{"rate":3}\n';
  mkdirSync(records, { mode: 0o700 });
  writeFileSync(input, bytes);
  writeFileSync(join(records, "result.json"), JSON.stringify(answer) + "\n");
  save(data => {
    priced(undefined, seconds + 60, cost)(data);
    data.comparison.inputSha256 = sha(bytes);
    data.comparison.resultSha256 = sha(JSON.stringify(answer));
    writeFileSync(join(records, "comparison.json"), JSON.stringify(data.comparison));
  });
  const cli = join(import.meta.dirname, "../first-worker.mjs");
  const check = (...args) => invoke(cli, "--trial-settings", root, records, input, ...args);
  return { check, records, input, paths };
}

test("trial settings print only three checked fields and leave records alone", t => {
  for (const seconds of [30, 75, 120, 121, 300, 3600]) {
    const { check, records } = trial(t, seconds);
    const cost = (seconds + 60) * 100;
    const limit = String(cost + 1);
    if (seconds > 120) fails(check(flag, limit), /120 seconds/);
    const child = check(flag, limit, ...(seconds > 120 ? ["--terminal"] : []));
    assert.deepEqual([child.status, child.stdout, child.stderr], [0, `my-job ${seconds} ${cost}\n`, ""]);
    assert.deepEqual(readdirSync(records).sort(), ["comparison.json", "result.json"]);
  }
});

test("trial settings need an explicit limit, matching saved files and no prior attempt", t => {
  const { check, records, input, paths } = trial(t);
  const settings = () => check(flag, "9000");
  for (const extra of [[], [flag, "9e3"], [flag, "9000", "--use-credit"], [flag, "9000", "--terminal", "--terminal"]]) {
    const child = check(...extra);
    assert.deepEqual([child.status, child.stdout], [2, ""]);
  }
  fails(check(flag, "8999"), /exceeds/);
  fails(trial(t, 30, 1234).check(flag, "9000"), /usage-usd-1/);
  writeFileSync(input, '{"rate":3}');
  fails(settings(), /original input bytes/);
  writeFileSync(input, '{"rate":3}\n');
  writeFileSync(join(records, "result.json"), JSON.stringify(secret));
  fails(settings(), /inline answer/);
  writeFileSync(join(records, "comparison.json"), "{}");
  fails(settings(), /differs from the stage/);
  writeFileSync(paths.preview, "{}");
  fails(settings(), /PREVIEW_JSON/);
  for (const file of ["deployed.json", "trial.sqlite"]) {
    const prior = trial(t);
    writeFileSync(join(prior.records, file), "");
    fails(prior.check(flag, "9000"), /existing deployment or trial/);
  }
});

test("explain a matched answer the trial cannot compare, without printing it", t => {
  const saved = value => trial(t, 30, 9000, value).check(flag, "9000");
  fails(saved(null), /answer is null/);
  fails(saved({ artifactId: secret }), /top-level artifactId/);
  for (const answer of [false, 0, { nested: { artifactId: secret } }]) {
    const child = saved(answer);
    assert.deepEqual([child.status, child.stdout, child.stderr], [0, "my-job 30 9000\n", ""]);
  }
});

test("terminal preflight accepts only the saved answer bytes with at most one final newline", t => {
  const answer = { city: "São Paulo", items: 7 };
  const { records, check } = trial(t, 30, 9000, answer);
  const path = join(records, "result.json");
  const json = JSON.stringify(answer);
  const inspect = () => check(flag, "9000", "--terminal");
  for (const text of [json, json + "\n"]) {
    writeFileSync(path, text);
    assert.equal(inspect().stdout, "my-job 30 9000\n");
  }
  for (const text of [
    json + "\n\n", JSON.stringify(answer, null, 2), json.replace("7", "7.0000000000000001"),
    '{"city":"' + secret + '",' + json.slice(1),
  ]) {
    assert.deepEqual(JSON.parse(text), answer);
    writeFileSync(path, text);
    fails(inspect(), /result\.json/, /result-checked/);
  }
  // The Next.js preparation step reads a JSON value.
  writeFileSync(path, JSON.stringify(answer, null, 2));
  assert.equal(check(flag, "9000").stdout, "my-job 30 9000\n");
});

test("trial settings refuse a linked answer", { skip: process.platform === "win32" }, t => {
  const { records, check } = trial(t);
  const file = join(records, "result.json");
  renameSync(file, file + ".copy");
  symlinkSync(file + ".copy", file);
  fails(check(flag, "9000"), /regular file/);
});
