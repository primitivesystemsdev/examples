// Run after --check-stage and --compare-job. Never creates or modifies a queue or stage.
import { hash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { checkSampleInput, toStagedInput, workerRuntimeError } from "../check-job-input.mjs";
import { replay } from "./replay.mjs";

const digest = bytes => hash("sha256", bytes);
const requireMatch = ok => { if (!ok) throw Error(); };

function read(file, limit = 262144) {
  const stat = lstatSync(file);
  requireMatch(stat.isFile() && stat.size <= limit && realpathSync(file) === resolve(file));
  const bytes = readFileSync(file);
  requireMatch(bytes.length <= limit);
  return bytes;
}

function json(bytes) {
  requireMatch(checkSampleInput(bytes).ok);
  return JSON.parse(bytes);
}

const advice = {
  parser: "The staged parser rejected or changed this input. Compare its fields and list lengths with the first case.",
  calculation: "The calculation failed after parsing. Check its own input rules.",
  inline: "The result must round-trip as non-null inline JSON within 64 KiB, without a file reference.",
  different: "The staged answer differs from the expected JSON.",
  worker: "Check the reviewed entry, timeout and unexpected output.",
};

let stop = "Use node check.mjs --run-trusted STAGE ORIGINAL EXPECTED INPUT EXPECTED [INPUT EXPECTED ...] with 2 to 12 pairs.";
try {
  const [flag, stage, ...files] = process.argv.slice(2);
  requireMatch(flag === "--run-trusted" && stage && files.length >= 4 && files.length <= 24 && files.length % 2 === 0);
  const runtimeError = workerRuntimeError();
  stop = runtimeError || "Unset JOBS_API_KEY before the local check.";
  requireMatch(!runtimeError && !Object.hasOwn(process.env, "JOBS_API_KEY"));

  stop = "Check the original review with --check-stage before running any code.";
  const comparison = read(join(stage, "comparison.json"));
  const proof = json(comparison);
  const { name, inputEnvelope } = proof;
  requireMatch(typeof name === "string" && /^[a-z][a-z0-9-]{0,30}$/.test(name) && name !== "calculation");
  const entry = join(stage, "jobs", name + ".ts");
  const settings = read(join(stage, "jobs", name + ".json"), 65536);
  requireMatch(digest(settings) === proof.manifestSha256 && digest(read(entry)) === proof.entrySha256 &&
    digest(read(join(stage, "jobs/calculation.ts"))) === proof.sourceSha256);
  const manifest = json(settings);
  const { timeoutSeconds } = manifest;
  requireMatch(manifest.name === name && manifest.maxAttempts === 1 && Number.isInteger(timeoutSeconds) &&
    timeoutSeconds >= 30 && timeoutSeconds <= 3600);

  // Validate every fixture before importing the reviewed job. Case 1 already ran in --compare-job.
  const cases = [];
  let original;
  let largestRequestBytes = 0;
  for (let i = 0; i < files.length; i += 2) {
    const number = i / 2 + 1;
    stop = `Case ${number}. Check the original JSON, input envelope and 256 KiB wrapped request limit.`;
    const bytes = read(files[i]);
    const input = toStagedInput(json(bytes), inputEnvelope);
    const size = Buffer.byteLength(JSON.stringify({ input }));
    requireMatch(size <= 262144);
    largestRequestBytes = Math.max(largestRequestBytes, size);
    stop = `Case ${number}. Check the expected file and inline result limits.`;
    const expected = json(read(files[i + 1]));
    const answer = JSON.stringify(expected);
    requireMatch(expected !== null && !expected.artifactId && Buffer.byteLength(answer) <= 65536);
    if (i === 0) {
      stop = "Case 1. Check the exact original input bytes and the saved answer, including result field order.";
      original = input;
      requireMatch(digest(bytes) === proof.inputSha256 && digest(answer) === proof.resultSha256);
    } else {
      stop = `Case ${number}. Choose another input. This one repeats an earlier case.`;
      requireMatch(!isDeepStrictEqual(input, original) && !cases.some(item => isDeepStrictEqual(input, item.input)));
      cases.push({ number, input, expected });
    }
  }

  for (const { number, input, expected } of cases) {
    stop = `Case ${number}. ${advice.worker}`;
    const status = await replay({ entry, name, timeoutSeconds, input, expected }, timeoutSeconds * 1000);
    if (status !== "matched") {
      stop = `Case ${number}. ${advice[status]}`;
      throw Error();
    }
  }
  console.log(JSON.stringify({
    mode: "local", job: name, savedAnswerMatches: true, additionalMatches: cases.length,
    largestRequestBytes, comparisonSha256: digest(comparison),
  }));
} catch {
  console.error(stop);
  process.exitCode = 1;
}
