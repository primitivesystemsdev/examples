// Pipe the original worker's result-checked into this after a successful local comparison.
import { hash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";

function read(path) {
  if (!lstatSync(path).isFile()) throw new Error();
  return readFileSync(path);
}

function matched(path, digest) {
  const bytes = read(path);
  if (hash("sha256", bytes) !== digest) throw new Error();
  return bytes;
}

class Problem extends Error {}
const tooLarge = "The inline answer exceeds 64 KiB. Try a smaller sample.";

let step = "Pipe result-checked into node check-answer.mjs STAGE ORIGINAL_INPUT.";
try {
  const [stage, input] = process.argv.slice(2);
  if (process.argv.length !== 4 || process.stdin.isTTY) throw new Error();
  step = "Use the original stage and comparison.json after a successful local comparison.";
  const jobs = join(stage, "jobs");
  if (!lstatSync(stage).isDirectory() || !lstatSync(jobs).isDirectory()) throw new Error();
  const proof = JSON.parse(read(join(stage, "comparison.json")));
  const { name } = proof;
  if (typeof name !== "string" || !/^[a-z][a-z0-9-]{0,30}$/.test(name) || name === "calculation") throw new Error();

  step = "Check all three staged files against comparison.json. Keep the original stage intact.";
  matched(join(jobs, "calculation.ts"), proof.sourceSha256);
  matched(join(jobs, name + ".ts"), proof.entrySha256);
  const settings = JSON.parse(matched(join(jobs, name + ".json"), proof.manifestSha256));
  const { timeoutSeconds } = settings;
  if (settings.name !== name || settings.maxAttempts !== 1 ||
      !Number.isInteger(timeoutSeconds) || timeoutSeconds < 30 || timeoutSeconds > 3600) throw new Error();

  step = "Use the exact original input bytes, including whitespace.";
  matched(input, proof.inputSha256);
  step = "Check the original worker, request ID and saved result. Do not submit again.";
  // result-checked prints the original JSON followed by LF. Hash those bytes
  // before parsing so whitespace or a repeated field cannot hide a mismatch.
  const parts = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > 65537) throw new Problem(tooLarge);
    parts.push(chunk);
  }
  const saved = Buffer.concat(parts);
  const json = saved.at(-1) === 10 ? saved.subarray(0, -1) : saved;
  if (hash("sha256", json) !== proof.resultSha256) throw new Error();
  const inlineBytes = json.length;
  if (inlineBytes > 65536) throw new Problem(tooLarge);
  const answer = JSON.parse(json.toString("utf8"));
  if (answer === null) {
    throw new Problem("The saved answer is null. For a fresh sample, return an explicit value such as { found: false }.");
  }
  if (answer.artifactId) {
    throw new Problem("A top-level artifactId signals a file. For an ordinary label, use another field in a fresh sample.");
  }
  console.log(JSON.stringify({
    mode: "local", job: name, inlineBytes, timeoutSeconds, nextjsTimeoutSupported: timeoutSeconds <= 120,
  }));
} catch (error) {
  console.error(error instanceof Problem ? error.message : step);
  process.exitCode = 1;
}
