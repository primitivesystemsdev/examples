// Run from a trusted app with a completed synthetic request or an expected answer.
import { spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import {
  closeSync, constants, fstatSync, lstatSync, mkdirSync, opendirSync, openSync, readFileSync, readSync, statSync, writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { readSample } from "./sample.mjs";
import { checkSampleInput, toStagedInput } from "../check-job-input.mjs";
import { describeJob } from "../function-worker.mjs";

// These are trial limits, not a guess at the application's business rules.
const number = { type: "number", minimum: -1_000_000_000, maximum: 1_000_000_000 };
const shapeLimits = "The sample does not fit the staged shape limits.";
const nullValue = "A value is null. Null is not allowed in fields, records or lists.";
const mixedList = "A list item has a different type from item 1. Use one type throughout the list.";

// The input check, plans and example commands show the specific refusal.
// Pass fixed advice and a one-based item number, never a field name, value or other error text.
class ShapeRefusal extends Error {
  constructor(advice, item) {
    super(item ? `${advice} Check list item ${item}.` : advice);
  }
}

function refuse(advice, item) {
  throw new ShapeRefusal(`${shapeLimits} ${advice}`, item);
}

function scalar(value, access, item) {
  if (typeof value === "boolean") return [{ type: "boolean" }, `typeof ${access} === "boolean"`];
  // Match the hosted validator, which counts UTF-16 code units.
  if (typeof value === "string" && value && value.length <= 100) {
    return [{ type: "string", minLength: 1, maxLength: 100 },
      `typeof ${access} === "string" && ${access}.length > 0 && ${access}.length <= 100`];
  }
  if (typeof value === "number") {
    if (value >= number.minimum && value <= number.maximum) return [number, `inRange(${access})`];
    step = `Staged input numbers must be between ${number.minimum} and ${number.maximum} inclusive. Keep any saved request. Use a new ID for a different sample.`;
    throw new ShapeRefusal(step, item);
  }
  if (value === null) refuse(nullValue, item);
  if (value === "") refuse("A string is empty. Use 1–100 UTF-16 code units.", item);
  if (typeof value === "string") refuse("A string is too long. Use 1–100 UTF-16 code units.", item);
  refuse("A flat record contains another object or list. Use only booleans, strings and numbers inside it.", item);
}

function shape(sample, row, describe, item) {
  if (sample === null) refuse(nullValue, item);
  if (Array.isArray(sample)) refuse("A list contains another list. Use booleans, strings, numbers or flat records as items.", item);
  if (typeof sample !== "object") refuse(mixedList, item);
  const keys = Object.keys(sample);
  if (!keys.length) refuse("An object has no fields. Use 1–16 fields.", item);
  if (keys.length > 16) refuse("An object has too many fields. Use 1–16 fields.", item);
  const properties = {};
  const checks = [];
  for (const key of keys) {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(key)) {
      refuse("A field name is not allowed. Start with an ASCII letter, then use up to 39 ASCII letters, digits or underscores.", item);
    }
    const [schema, test] = describe(sample[key], `${row}.${key}`, item);
    properties[key] = schema;
    checks.push(`Object.hasOwn(${row}, "${key}") && ${test}`);
  }
  return { schema: { type: "object", properties, required: keys, additionalProperties: false }, checks };
}

// Use the same flat record for a single field (e.g. a date range) or a list item.
function recordCheck({ schema, checks }) {
  return `item !== null && typeof item === "object" && !Array.isArray(item) &&
            Object.keys(item).length === ${schema.required.length} &&
            ${checks.join(" &&\n            ")}`;
}

function field(value, access) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const record = shape(value, "item", scalar);
    return [record.schema,
      `((item: Record<string, unknown>) => ${recordCheck(record)})(${access} as Record<string, unknown>)`];
  }
  if (!Array.isArray(value)) return scalar(value, access);
  if (!value.length) refuse("A list is empty. Use 1–1,000 items.");
  if (value.length > 1000) refuse("A list has too many items. Use 1–1,000 items.");
  let items, predicate;
  if (typeof value[0] !== "object") {
    const [schema, test] = scalar(value[0], "item", 1);
    for (let i = 1; i < value.length; i++) {
      if (value[i] !== null && typeof value[i] === "object") refuse(mixedList, i + 1);
      if (scalar(value[i], "item", i + 1)[0].type !== schema.type) refuse(mixedList, i + 1);
    }
    items = schema;
    predicate = schema.type === "number" ? "inRange" : `item => ${test}`;
  } else {
    // Check each record, including its scalar limits. Field order can differ.
    const first = shape(value[0], "item", scalar, 1);
    items = first.schema;
    for (let i = 1; i < value.length; i++) {
      const { schema } = shape(value[i], "item", scalar, i + 1);
      if (schema.required.length !== items.required.length ||
          items.required.some(key => !Object.hasOwn(schema.properties, key))) {
        refuse("A record has different field names from item 1. Use the same names in every record. Order can differ.", i + 1);
      }
      if (items.required.some(key => schema.properties[key].type !== items.properties[key].type)) {
        refuse("A field has a different type from the same field in item 1. Use the same field types in every record.", i + 1);
      }
    }
    predicate = `item => ${recordCheck(first)}`;
  }
  return [{ type: "array", items, minItems: 1, maxItems: 1000 },
    `Array.isArray(${access}) && ${access}.length > 0 && ${access}.length <= 1000 && [...${access}].every(${predicate})`];
}

function adapt(name, fn, sample, timeoutSeconds, inputEnvelope) {
  const { schema: inputSchema, checks } = shape(sample, "row", field);
  const manifest = { name, timeoutSeconds, maxAttempts: 1, inputSchema };
  const bounds = checks.some(test => test.includes("inRange"))
    ? `const inRange = (n: unknown) => typeof n === "number" && n >= ${number.minimum} && n <= ${number.maximum};\n` : "";
  const parameter = "Parameters<typeof calculate>[0]";
  const entry = `import { ${fn} as calculate } from "./calculation.ts";

type Input = ${inputEnvelope ? `{ items: ${parameter} }` : parameter};
${bounds}
export default {
  name: "${name}", timeoutSeconds: ${timeoutSeconds}, maxAttempts: 1,
  input: {
    parse(value: unknown): Input {
      const row = value as Record<string, unknown>;
      if (!row || typeof row !== "object" || Array.isArray(row) || Object.keys(row).length !== ${inputSchema.required.length} ||
          !(${checks.join(") ||\n          !(")})) {
        throw new Error("Invalid calculation input");
      }
      return value as Input;
    },
  },
  async run(input: Input) { return calculate(${inputEnvelope ? "input.items" : "input"}); },
};
`;
  return { entry, manifest };
}

// Stop listing once there is one entry too many.
function hasExactly(directory, expected) {
  const folder = opendirSync(directory);
  try {
    const found = [];
    let entry;
    while (found.length <= expected.length && (entry = folder.readSync())) found.push(entry.name);
    return found.length === expected.length && expected.every(name => found.includes(name));
  } finally {
    folder.closeSync();
  }
}

// Take one bounded snapshot. Refuse a link or pipe swapped in after the type check.
function readBytes(path, limit, exact = false) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const info = fstatSync(fd);
    if (!info.isFile()) throw new Error();
    if (info.size > limit || (exact && info.size !== limit)) return;
    const found = Buffer.alloc(info.size + 1);
    let size = 0;
    let count;
    while (size < found.length && (count = readSync(fd, found, size, found.length - size, null))) size += count;
    if (size === info.size) return found.subarray(0, size);
  } finally {
    closeSync(fd);
  }
}

function sameBytes(path, expected) {
  return readBytes(path, expected.length, true)?.equals(expected);
}

// Return a message for the first structural problem, or for all files that differ.
// Never print an unexpected filename or any file contents.
function stageProblem(output, files, example) {
  const root = resolve(output); // Drop a trailing slash, which would make lstat follow a link.
  // Resolving a missing directory or a link followed by ".." can select a different review.
  const inspect = path => lstatSync(path, { bigint: true, throwIfNoEntry: false });
  const requested = inspect(output);
  const directory = inspect(root);
  if (!requested?.isDirectory() || !directory?.isDirectory()) {
    return "The review directory is missing, a link or not a directory. Check the path. Nothing was created.";
  }
  if (requested.dev !== directory.dev || requested.ino !== directory.ino) {
    return "No match. The path selects a different directory after resolving '..'. Use a direct path to the original review.";
  }
  const paths = files.map(([file]) => file);
  const jobs = paths.filter(file => file.startsWith("jobs/")).map(file => file.slice(5));
  const top = ["jobs", ...paths.filter(file => !file.startsWith("jobs/"))];
  const partial = (where, names) => `No match. ${where} has partial or extra files. It must hold only ${names.join(", ")}. ` +
    "Check JOB_NAME or try another review directory.";
  if (!hasExactly(root, top)) return partial("The review directory", top);
  if (!inspect(join(root, "jobs"))?.isDirectory()) return "No match. jobs is a link or not a directory. No staged file was read.";
  if (!hasExactly(join(root, "jobs"), jobs)) return partial("jobs/", jobs);
  for (const file of paths) {
    if (!lstatSync(join(root, file)).isFile()) return `No match. ${file} is a link or not a regular file. No staged file was read.`;
  }

  const differs = files.filter(([file, data]) => !sameBytes(join(root, file), Buffer.from(data))).map(([file]) => file);
  if (!differs.length) return;
  if (example) {
    return ["No match. Check the entry, sample, expected answer and timeout.", ...differs.map(file => "- " + file)].join("\n");
  }
  let hint = "The three job files match. comparison.json has a different input or result hash, or was edited. " +
    "Check the request ID and original sample, or try another review directory.";
  if (!differs.includes("comparison.json")) {
    hint = "comparison.json matches the selected job, so the listed files may have been edited after staging.";
  } else if (differs.includes("jobs/calculation.ts")) {
    hint = "The calculation source differs. Check --name or try another review directory.";
  } else if (differs.some(file => file.startsWith("jobs/"))) {
    hint = "The calculation source matches, but its wrapper or manifest differs. " +
      "Check --timeout-seconds, --name and the sample, or try another review directory.";
  }
  return ["No match. These files differ from the expected contents for this request.", ...differs.map(file => "- " + file), hint].join("\n");
}

// Staging and the input-only check read, map and measure the sample the same way.
async function readStagedInput() {
  step = "Use at most 256 KiB of synthetic JSON. Check the original bytes with --check-input.";
  const { bytes: input, value } = await readSample();
  return { input, ...stagedInput(value) };
}

function stagedInput(value) {
  step = "Use a JSON object or a list of numbers, short strings, booleans or flat records.";
  const inputEnvelope = Array.isArray(value) ? "items" : undefined;
  const sample = toStagedInput(value, inputEnvelope);
  // The SDK sends compact JSON, and its input wrapper counts toward the hosted limit.
  step = "The sample and its request wrapper exceed the hosted 256 KiB limit. Try a smaller sample.";
  if (Buffer.byteLength(JSON.stringify({ input: sample })) > 262144) throw new Error();
  return { inputEnvelope, sample };
}

function manifestText(manifest) {
  const settings = JSON.stringify(manifest, null, 2) + "\n";
  step = "Reduce the number or length of field names to keep the manifest within 64 KiB.";
  if (Buffer.byteLength(settings) > 65536) throw new Error();
  return settings;
}

// Check the smallest possible manifest because the actual job settings are not known yet.
function checkMinimumManifest(sample) {
  step = shapeLimits;
  const { schema: inputSchema } = shape(sample, "row", field);
  manifestText({ name: "a", timeoutSeconds: 30, maxAttempts: 1, inputSchema });
}

// --try-function has already checked the original bytes. Leave detailed
// diagnostics to --check-stage-input and keep the local trial independent.
export function fitsStagedInput(bytes) {
  try {
    checkMinimumManifest(stagedInput(JSON.parse(bytes)).sample);
    return true;
  } catch {
    return false;
  }
}

// Read stdin only. Never look for an app, worker or review directory.
async function checkStageInput(extra) {
  step = "Use --check-stage-input < sample.json with no other arguments. Pipe or redirect one synthetic JSON value.";
  try {
    if (extra.length || process.stdin.isTTY) throw new Error();
    const { inputEnvelope, sample } = await readStagedInput();
    checkMinimumManifest(sample);
    console.log(JSON.stringify({ mode: "input-only", ok: true, inputEnvelope: inputEnvelope ?? null }));
  } catch (error) {
    console.error(error instanceof ShapeRefusal ? error.message : step);
    process.exitCode = 1;
  }
}

// Both sources must supply one unmodified line to the same inline-answer check.
const answerOptions = { env: {}, timeout: 10_000, maxBuffer: 65537, stdio: ["pipe", "pipe", "ignore"] };
function checkInlineAnswer(input, bytes) {
  const answer = spawnSync(process.execPath, [join(import.meta.dirname, "check-answer.mjs"), "--check-inline-answer"],
    { ...answerOptions, input });
  if (answer.error || answer.status !== 0 ||
      answer.stdout.toString() !== JSON.stringify({ mode: "inline-only", inlineBytes: bytes }) + "\n") throw new Error();
}

// Planning only. Read the saved result without running the job.
function checkSavedAnswer(worker, id, input, receipt) {
  step = "The saved result could not be read or does not match its confirmed receipt. " +
    "Keep the original queue and input. Do not resubmit. Planning needs result-checked (worker 0.20.0 or later).";
  const saved = spawnSync(process.execPath, [worker, "result-checked", id], { ...answerOptions, input });
  if (saved.error || saved.status !== 0 || saved.stdout.length !== receipt.bytes + 1 || saved.stdout.at(-1) !== 10 ||
      hash("sha256", saved.stdout.subarray(0, -1)) !== receipt.sha256) throw new Error();

  step = "The saved answer did not pass the inline check. Keep check-answer.mjs beside stage.mjs. " +
    "If the answer is null or has a truthy top-level artifactId, try a fresh sample that returns a different value.";
  checkInlineAnswer(saved.stdout, receipt.bytes);
}

// Like --expect-file, use a bare name in this app and check safe JSON. Replay
// compares bytes, so accept only result-checked output with its final LF optional.
function expectedAnswer(file) {
  step = "Use a regular .json file in this directory with the same naming rules as --expect-file. Avoid symbolic links.";
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,118}\.json$/.test(file) || !lstatSync(file).isFile()) throw new Error();
  step = "Use a complete expected answer up to 64 KiB, plus one optional final LF.";
  const raw = readBytes(file, 65537);
  if (!raw) throw new Error();
  const line = raw.at(-1) === 10 ? raw : Buffer.concat([raw, Buffer.from("\n")]);
  const json = line.subarray(0, -1);
  if (json.length > 65536) throw new Error();
  step = "Use the exact UTF-8 bytes of JSON.stringify for a safe, non-null answer. " +
    "Omit a truthy top-level artifactId. Only one final LF is optional.";
  if (!checkSampleInput(json).ok) throw new Error();
  checkInlineAnswer(line, json.length);
  return { bytes: json.length, sha256: hash("sha256", json) };
}

async function savedRequest(directory, id, planning, checking) {
  // Check the selected worker before running confirm, including direct stage.mjs calls.
  step = `Run ${planning ? "--plan-stage" : checking ? "--check-stage" : "--stage-job"} from your trusted app root with its original ${directory} directory and regular worker files.`;
  if (!lstatSync(directory).isDirectory() ||
      !["job.json", "worker.mjs", "check-job-input.mjs"].every(file => lstatSync(join(directory, file)).isFile())) {
    throw new Error();
  }

  const staged = await readStagedInput();
  const { input } = staged;

  const unchecked = checking ? " The review directory was not checked. Use --name LABEL to select a different worker." : "";
  step = `Confirm a completed request in ${directory}/ with the identical input bytes and job definition.${unchecked}`;
  const read = spawnSync(process.execPath, [join(directory, "worker.mjs"), "confirm", id],
    { env: {}, input, encoding: "utf8", timeout: 10_000, maxBuffer: 16384 });
  if (read.status !== 0) throw new Error();
  const receipt = JSON.parse(read.stdout);
  if (receipt.id === id && (receipt.status === "pending" || receipt.status === "conflict")) {
    const advice = receipt.status === "pending"
      ? "Pending. No result yet. Check for an active worker before pickup."
      : "Conflict. Recover the original input bytes and job definition.";
    step = `Confirm a completed request in ${directory}/ before continuing. ${advice} ` +
      `Use the read-only confirm command. Do not resubmit.${unchecked}`;
  }
  if (receipt.id !== id || receipt.status !== "succeeded" || !/^[0-9a-f]{64}$/.test(receipt.sha256)) throw new Error();

  step = "Missing or invalid result size. Run a fresh sample with a current worker in a separate app.";
  if (!Number.isSafeInteger(receipt.bytes) || receipt.bytes < 1) throw new Error();
  step = "The saved JSON result exceeds the hosted 64 KiB limit. Try a smaller sample.";
  if (receipt.bytes > 65536) throw new Error();

  step = "Restore the original single-file .ts or .mts calculation and its job.json.";
  const binding = JSON.parse(readFileSync(join(directory, "job.json"), "utf8"));
  return { ...staged, binding, answer: receipt };
}

const examples = new Set(["--plan-example", "--stage-example", "--check-example"]);
let step;
async function main(args) {
  const command = args[0];
  if (command === "--check-stage-input") return checkStageInput(args.slice(1));
  const example = examples.has(command);
  const checking = command === "--check-stage" || command === "--check-example";
  const planning = command === "--plan-stage" || command === "--plan-example";
  if (checking || planning || example) args.shift();
  const destination = planning ? "" : checking ? " DIRECTORY" : " NEW_DIRECTORY";
  const usage = example ? `${command} FILE#EXPORT JOB_NAME EXPECTED.json${destination}`
    : `${checking || planning ? command + " " : ""}COMPLETED_ID JOB_NAME${destination} [--name LABEL]`;
  step = `Use node stage.mjs ${usage} [--timeout-seconds N] < sample.json. N is a whole number from 30 to 3600.`;
  const [source, name, ...options] = args;
  const expected = example ? options.shift() : undefined;
  const output = planning ? undefined : options.shift();
  if (!source || !name || (example && !expected) || (!planning && !output)) throw new Error();
  let directory = "first-job";
  if (!example && options[0] === "--name") {
    if (options.length < 2 || !/^[a-z0-9][a-z0-9-]{0,31}$/.test(options[1])) throw new Error();
    directory += "-" + options[1];
    options.splice(0, 2);
  }
  const [flag, seconds = "30"] = options;
  const timeoutSeconds = Number(seconds);
  if (options.length && !(options.length === 2 && flag === "--timeout-seconds")) throw new Error();
  if (!/^[1-9][0-9]{1,3}$/.test(seconds) || timeoutSeconds < 30 || timeoutSeconds > 3600) throw new Error();
  if (process.stdin.isTTY || !/^[a-z][a-z0-9-]{0,30}$/.test(name) || name === "calculation" ||
      (!example && !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(source)) || output?.startsWith("-")) throw new Error();

  // mkdir sees the caller's path. join() below will collapse parent components.
  if (command === "--stage-example") {
    step = "Choose a new private review directory with a direct path to its parent.";
    const parent = dirname(output);
    const requested = statSync(parent, { bigint: true });
    const resolved = statSync(resolve(parent), { bigint: true });
    if (!requested.isDirectory() || requested.dev !== resolved.dev || requested.ino !== resolved.ino) throw new Error();
  }

  const { input, inputEnvelope, sample, binding, answer } = example
    ? { ...await readStagedInput(), binding: { spec: source }, answer: expectedAnswer(expected) }
    : await savedRequest(directory, source, planning, checking);

  if (example) step = "Choose one regular ./file.ts#exportName or ./file.mts#exportName up to 256 KiB. Avoid symbolic links.";
  // Refuse local-only entries before opening their source. The staged package
  // is ESM, so .mts source keeps its meaning as calculation.ts.
  const [file, fn] = binding.spec.split("#");
  if (!/\.m?ts$/.test(file)) {
    if (!example) step = "Staging needs a single-file .ts or .mts calculation. Keep this worker local.";
    throw new Error();
  }
  if (example && (!file.startsWith("./") || file.split(/[/\\]/).includes("..") || lstatSync(file).size > 262144)) {
    throw new Error();
  }
  const { sha256 } = describeJob(process.cwd(), binding.spec);
  if (!example && sha256 !== binding.sha256) throw new Error();
  const code = example ? readBytes(file, 262144) : readFileSync(file);
  if (!code || hash("sha256", code) !== sha256) throw new Error();

  // Link the verified bytes without running them. The child keeps the experimental VM flag
  // out of direct stage.mjs calls. --check-stage skips this so older copies can still match.
  if (example || !checking) {
    step = "Could not check the entry for runtime imports. Keep check-entry.mjs beside stage.mjs. No review directory was created.";
    const link = spawnSync(process.execPath,
      ["--experimental-vm-modules", join(import.meta.dirname, "check-entry.mjs"), "--stdin", fn],
      { env: {}, input: code, encoding: "utf8", timeout: 10_000, maxBuffer: 16384, stdio: ["pipe", "pipe", "ignore"] });
    if (link.status === 1 && link.stdout) {
      const setup = "--init --from FILE#EXPORT --name LABEL" + (binding.state === "separate" ? " --separate-state" : "");
      step = example ? link.stdout.trim() : `${link.stdout.trim()}
No review directory was created. Keep ${directory}/ and its original code for local work.
To stage, extract a self-contained calculation into a new .ts or .mts file. Set up a separate worker
with ${setup} and an unused label, then finish a new request there.`;
    }
    if (link.status !== 0) throw new Error();
  }

  step = "Use numbers, short strings or booleans. A field can also hold a flat record of 1–16 such values or a list of 1–1,000 matching values or records.";
  const { entry, manifest } = adapt(name, fn, sample, timeoutSeconds, inputEnvelope);
  const settings = manifestText(manifest);
  // Staging writes these files in order. Checking compares and planning hashes the same bytes.
  const files = [
    ["package.json", '{"private":true,"type":"module"}\n'],
    ["jobs/calculation.ts", code],
    ["jobs/" + name + ".ts", entry],
    ["jobs/" + name + ".json", settings],
    ["comparison.json", JSON.stringify({
      name, entrySha256: hash("sha256", entry), manifestSha256: hash("sha256", settings),
      inputEnvelope, sourceSha256: sha256, inputSha256: hash("sha256", input), resultSha256: answer.sha256,
    }) + "\n"],
  ];
  if (planning) {
    if (!example) checkSavedAnswer(join(directory, "worker.mjs"), source, input, answer);
    console.log(JSON.stringify({
      schemaVersion: 1, stop: true, stagingAuthorized: false, submissionAuthorized: false,
      answerSource: example ? "expected-file" : undefined, inlineBytes: answer.bytes, timeoutSeconds,
      files: files.map(([path, data]) => ({ path, bytes: Buffer.byteLength(data), sha256: hash("sha256", data) })),
    }));
  } else if (checking) {
    step = "Could not finish reading the review directory. Check its permissions and stop anything that is changing it.";
    const problem = stageProblem(output, files, example);
    if (problem) {
      step = problem;
      throw new Error();
    }
    if (example) {
      console.log(`Match. All ${files.length} files match the entry, sample and expected answer. No app code ran. No request was made.`);
      return;
    }
    console.log(`Match. All ${files.length} files have the expected contents for ${name} from ${directory}/.
This proves matching contents only. It cannot show which request or staging run created the directory.
Imports were not checked. Look for missing files before comparing an older copy.
No staged code ran.`);
  } else {
    step = "Choose an unused output path in a private directory. Stop on a partial write.";
    mkdirSync(output, { mode: 0o700 });
    mkdirSync(join(output, "jobs"), { mode: 0o700 });
    for (const [file, data] of files) writeFileSync(join(output, file), data, { flag: "wx", mode: 0o600 });
    const origin = example ? "with your expected answer. No app code ran. No request was made" : "from " + directory + "/";
    console.log("Staged jobs/" + name + ".ts locally " + origin + ". Inspect all three job files before running them.");
    if (inputEnvelope) console.log("Keep the original array for --compare-job. The staged job accepts an object with that array in items.");
  }
}

if (import.meta.main) {
  try {
    await main(process.argv.slice(2));
  } catch (error) {
    const describe = (process.argv[2] === "--plan-stage" || examples.has(process.argv[2])) && error instanceof ShapeRefusal;
    console.error(describe ? error.message : step);
    process.exitCode = 1;
  }
}
