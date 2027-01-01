import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { placementExamples, describeExample } from "./placement-example.mjs";
import { choose, describePlacement, placementInputSchema } from "./placement.mjs";

const GUIDE = "https://github.com/primitivesystemsdev/examples/blob/main/docs/first-worker.md#";
const VALUES = {
  mayRunInRequest: [true, false],
  existingQueueMeetsDeadline: [true, false],
  mayRunInBrowser: [true, false],
  sharedPrivateDisk: [true, false],
  calculation: ["standalone_typescript", "other"],
  jobSize: ["small", "large", "unknown"],
  data: ["non_sensitive", "sensitive", "unknown"],
};
// The only facts that lead to a hosted comparison.
const HOSTED = {
  mayRunInRequest: false, existingQueueMeetsDeadline: false, mayRunInBrowser: false, sharedPrivateDisk: false,
  calculation: "standalone_typescript", jobSize: "small", data: "non_sensitive",
};
const ALL = Object.entries(VALUES).reduce(
  (inputs, [key, values]) => inputs.flatMap((input) => values.map((value) => ({ ...input, [key]: value }))),
  [{}],
);
const pathFor = (changes) => choose({ ...HOSTED, ...changes }).path;

test("only one of 288 combinations suggests a hosted comparison", () => {
  assert.equal(ALL.length, 288);
  assert.deepEqual(ALL.filter((input) => choose(input).path === "compare_hosted"), [HOSTED]);
});

test("changing any one fact removes the hosted suggestion", () => {
  for (const [changes, path] of [
    [{ mayRunInRequest: true }, "inline"],
    [{ existingQueueMeetsDeadline: true }, "existing_queue"],
    [{ mayRunInBrowser: true }, "browser"],
    [{ sharedPrivateDisk: true }, "local_worker"],
    [{ calculation: "other" }, "database_queue"],
    [{ jobSize: "large" }, "database_queue"],
    [{ jobSize: "unknown" }, "database_queue"],
    [{ data: "sensitive" }, "database_queue"],
    [{ data: "unknown" }, "database_queue"],
  ]) assert.equal(pathFor(changes), path, JSON.stringify(changes));
});

test("prefer an adequate queue and avoid a second runner", () => {
  const all = { mayRunInRequest: true, existingQueueMeetsDeadline: true, mayRunInBrowser: true, sharedPrivateDisk: true };
  assert.equal(pathFor(all), "existing_queue");
  assert.equal(pathFor({ ...all, existingQueueMeetsDeadline: false }), "inline");
  assert.equal(pathFor({ mayRunInBrowser: true, sharedPrivateDisk: true }), "browser");
  assert.equal(pathFor({ mayRunInBrowser: true, calculation: "other" }), "browser");
  assert.equal(pathFor({ sharedPrivateDisk: true, data: "sensitive", jobSize: "large" }), "local_worker");
});

test("every result is safe text with a real guide heading", () => {
  const doc = readFileSync(new URL("../../docs/first-worker.md", import.meta.url), "utf8");
  const anchors = [...doc.matchAll(/^#{1,6} (.+)$/gm)].map(([, heading]) =>
    heading.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, "").replaceAll(" ", "-"));
  for (const input of ALL) {
    const result = choose(input);
    assert.deepEqual(Object.keys(result), ["path", "reason", "nextCheck", "guide"]);
    assert.ok(result.guide.startsWith(GUIDE) && anchors.includes(result.guide.slice(GUIDE.length)), result.guide);
    const hosted = result.path === "compare_hosted";
    assert.equal(/primitive|hosted/i.test(result.reason + result.nextCheck), hosted);
    if (result.path === "local_worker") {
      assert.match(result.reason, /private directory/);
      assert.match(result.reason, /both processes can write/);
    }
    if (hosted) {
      assert.doesNotMatch(result.reason, /no shared disk/);
      assert.match(result.reason, /needs separate approval/);
      assert.match(result.nextCheck, /limits and price/);
    }
    const text = describePlacement(result);
    for (const key of ["reason", "nextCheck", "guide"]) assert.ok(text.includes(result[key]));
    assert.doesNotMatch(text, /[<>?`]|undefined|\[object/);
  }
});

test("default saved-job plans separate a lost reply from a fresh trial", () => {
  const local = choose({ ...HOSTED, sharedPrivateDisk: true });
  const database = choose({ ...HOSTED, data: "sensitive" });
  const hosted = choose(HOSTED);
  for (const decision of [local, database, hosted]) {
    assert.match(decision.nextCheck, /^If a save is uncertain, skip setup and do not resubmit.*owner, ID and input.*original store and stop.*For a new trial with approval/);
    assert.doesNotMatch(decision.reason, /Save the request/);
  }
  assert.match(local.reason, /same machine.*persistent local disk/);
  assert.match(local.nextCheck, /stop the app.*one result under the original ID/);
  assert.equal(local.guide, GUIDE + "where-will-the-worker-run");
  assert.match(database.nextCheck, /local test database.*only the owner/);
  assert.match(hosted.reason, /owner, request ID and input in durable storage.*scratch space can disappear/);
  assert.match(hosted.nextCheck, /review the function and its imports.*separate approval.*same synthetic input.*standalone process/);
});

test("check lost replies before choosing between approved revisions and live rows", () => {
  const facts = { ...HOSTED, calculation: "other", data: "sensitive", jobSize: "unknown" };
  const decision = choose(facts);
  assert.equal(decision.path, "database_queue");
  assert.match(decision.nextCheck, /^If a save is uncertain, skip setup and do not resubmit.*original store and stop/);
  assert.match(decision.nextCheck, /approved statement.*immutable.*revision.*ordered inputs.*unchanged.*access.*Only if later edits.*live PostgreSQL/);
  assert.ok(describePlacement(decision).includes(decision.nextCheck));
});

test("live queries get a conditional next step before the sample orders preview", () => {
  for (const facts of ALL) {
    const decision = choose(facts);
    const eligible = decision.path === "database_queue" && facts.calculation === "other" && facts.jobSize !== "large";
    assert.equal(decision.nextCheck.includes("approved statement"), eligible);
    assert.equal(decision.nextCheck.includes("live PostgreSQL"), eligible);
  }
  const decision = choose({ ...HOSTED, calculation: "other", data: "sensitive", jobSize: "unknown" });
  assert.match(describePlacement(decision), /original owner, ID and input.*read-only TypeScript query.*newer rows.*64 KiB/);
  assert.match(decision.nextCheck, /disposable database.*change one matching row before pickup.*Only the owner/);
  const preview = describeExample(placementExamples[decision.path]);
  assert.match(preview, /skip setup.*sample orders.*--init --postgres/s);
});

test("the database guide separates recovery from a trial without a query file", () => {
  const doc = readFileSync(new URL("../../docs/first-worker.md", import.meta.url), "utf8");
  const { guide } = choose({ ...HOSTED, calculation: "other" });
  const section = doc.split("\n## ").find(part =>
    guide === GUIDE + part.split("\n")[0].toLowerCase().replaceAll(" ", "-").replaceAll("?", ""));
  assert.ok(section);
  assert.match(section, /postgres-report\/README\.md#check-the-request.*postgres-worker\/route\.md.*#preview-a-live-query/s);
  const trial = doc.split("### Preview a live query\n")[1].split("\n## ")[0];
  const cli = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.77.0";
  assert.ok(trial.includes(cli + " --where --demo query\n"));
  assert.ok(trial.includes(cli + " --init --postgres --bills\n"));
});

test("rejects missing, unknown and mistyped facts without echoing values", () => {
  const bad = [undefined, null, true, "private-value", [], {}, Object.create(HOSTED)];
  bad.push({ ...HOSTED, extra: "private-value" }, { ...HOSTED, [Symbol("private-value")]: true });
  bad.push(Object.defineProperty({ ...HOSTED }, "data", { enumerable: false }));
  for (const key of Object.keys(HOSTED)) {
    const { [key]: _, ...missing } = HOSTED;
    bad.push(missing, { ...missing, extra: true });
    for (const value of [undefined, null, 0, 1, "true", "private-value", [HOSTED[key]], Object(HOSTED[key])]) {
      bad.push({ ...HOSTED, [key]: value });
    }
  }
  const safeError = (error) => error instanceof TypeError && !error.message.includes("private-value");
  bad.forEach((input, i) => assert.throws(() => choose(input), safeError, `invalid case ${i}`));
});

test("rejects getters without running them", () => {
  let reads = 0;
  for (const key of Object.keys(HOSTED)) {
    const input = Object.defineProperty({ ...HOSTED }, key, { enumerable: true, get: () => { reads += 1; return HOSTED[key]; } });
    assert.throws(() => choose(input), TypeError);
  }
  assert.equal(reads, 0);
});

test("accepts frozen or null-prototype input and returns fresh values", () => {
  const input = Object.freeze(Object.assign(Object.create(null), HOSTED));
  const first = choose(input);
  const expected = { ...first };
  first.reason = "changed";
  assert.deepEqual(choose(input), expected);
});

test("the input schema has exactly the seven required facts and their allowed values", () => {
  const schema = placementInputSchema();
  assert.deepEqual(JSON.parse(JSON.stringify(schema)), schema);
  const { description, properties, examples, ...rest } = schema;
  assert.deepEqual(rest, {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    type: "object",
    required: Object.keys(VALUES),
    additionalProperties: false,
  });
  assert.deepEqual(Object.keys(properties), Object.keys(VALUES));
  for (const [key, values] of Object.entries(VALUES)) {
    const { description: help, ...shape } = properties[key];
    assert.ok(typeof help === "string" && help.length > 0, key);
    assert.deepEqual(shape, typeof values[0] === "boolean" ? { type: "boolean" } : { type: "string", enum: values });
  }
  assert.match(properties.jobSize.description, /at most 256 KiB including wrappers.*at most 64 KiB.*under one hour per attempt/);
  assert.match(description, /stop and ask.*never source code or job data.*not defaults.*4 KiB/);
  assert.equal(examples.length, 2);
});

test("one changed fact in the schema examples moves the same workload to another route", () => {
  const [queued, compared] = placementInputSchema().examples;
  assert.deepEqual(Object.keys(VALUES).filter((key) => queued[key] !== compared[key]), ["existingQueueMeetsDeadline"]);
  assert.equal(choose(queued).path, "existing_queue");
  assert.equal(choose(compared).path, "compare_hosted");
});

test("schema changes and choose() do not affect each other or later schemas", () => {
  const expected = structuredClone(placementInputSchema());
  const decision = choose(HOSTED);
  const schema = placementInputSchema();
  for (const property of Object.values(schema.properties)) {
    property.enum?.splice(0, Infinity, "invented");
    property.type = "null";
    property.description = "changed";
  }
  schema.required.length = 0;
  schema.examples[0].data = "invented";
  schema.examples.pop();
  delete schema.properties.data;
  schema.additionalProperties = true;
  assert.deepEqual(placementInputSchema(), expected);
  assert.deepEqual(choose(HOSTED), decision);
  assert.throws(() => choose({ ...HOSTED, jobSize: "invented" }), TypeError);

  const input = placementInputSchema().examples[1];
  choose(input).path = "changed";
  input.data = "sensitive";
  assert.equal(choose(input).path, "database_queue");
  assert.deepEqual(placementInputSchema(), expected);
});
