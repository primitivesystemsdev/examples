// Pipe the original worker's result-checked here. Only --check-inline-answer skips the stage checks.
import { deepStrictEqual } from "node:assert/strict";
import { hash } from "node:crypto";
import { lstatSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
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

let step = "Pipe result-checked into node check-answer.mjs STAGE ORIGINAL_INPUT [--rehearse].";
try {
  if (process.argv[2] === "--check-inline-answer") {
    step = "Pipe the original worker's unmodified result-checked output into --check-inline-answer.";
    if (process.argv.length !== 3 || process.stdin.isTTY) throw new Error();
    const json = await readAnswer();
    console.log(JSON.stringify({ mode: "inline-only", inlineBytes: json.length }));
  } else {
    await checkComparison();
  }
} catch (error) {
  console.error(error instanceof Problem ? error.message : step);
  process.exitCode = 1;
}

async function checkComparison() {
  const [stage, input, option, ...extra] = process.argv.slice(2);
  if (!input || extra.length || (option !== undefined && option !== "--rehearse") || process.stdin.isTTY) throw new Error();
  if (option && Object.hasOwn(process.env, "JOBS_API_KEY")) throw new Problem("Unset JOBS_API_KEY for the offline rehearsal.");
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
  const originalBytes = matched(input, proof.inputSha256);
  step = "Check the original worker, request ID and saved result. Do not submit again.";
  const json = await readAnswer(proof);
  step = "Offline rehearsal failed. Use Node 24.24+ on 24.x, a private temp directory and the intact terminal helper beside this file.";
  const rehearsal = option ? await rehearse(proof, timeoutSeconds, originalBytes, json) : undefined;
  console.log(JSON.stringify({
    mode: "local", job: name, inlineBytes: json.length, timeoutSeconds, nextjsTimeoutSupported: timeoutSeconds <= 120, rehearsal,
  }));
}

async function readAnswer(proof) {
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
  if (proof !== undefined && hash("sha256", json) !== proof.resultSha256) throw new Error();
  if (json.length > 65536) throw new Problem(tooLarge);
  const answer = JSON.parse(json.toString("utf8"));
  // Before comparison there is no digest. Require exactly one complete worker
  // line, including its LF, to reject truncated numbers and noncanonical JSON.
  if (proof === undefined && !saved.equals(Buffer.from(JSON.stringify(answer) + "\n"))) throw new Error();
  if (answer === null) {
    throw new Problem("The saved answer is null. For a fresh sample, return an explicit value such as { found: false }.");
  }
  if (answer.artifactId) {
    throw new Problem("A top-level artifactId signals a file. For an ordinary label, use another field in a fresh sample.");
  }
  return json;
}

// Only the CLI's opt-in branch imports the terminal helper. Substitute the
// SDK before loading hosted.mjs so no HTTP client or real key is involved.
async function rehearse(comparison, timeoutSeconds, originalBytes, json) {
  const { registerHooks } = await import("node:module");
  const stub = "data:text/javascript,export class Jobs { constructor() { return Jobs.fixture } }";
  let substituted = false;
  const { Jobs } = await import(stub);
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (specifier !== "@primitivesystemsdev/sdk") return next(specifier, context);
      substituted = true;
      return { shortCircuit: true, url: stub };
    },
  });
  const { runTrial } = await import("./terminal.mjs").finally(() => hooks.deregister());
  if (!substituted) throw new Error();
  const { name, entrySha256, manifestSha256, sourceSha256 } = comparison;
  const projectId = "prj_" + "1".repeat(32), workspaceId = "ws_" + "2".repeat(32);
  const env = { JOBS_PROJECT_ID: projectId, JOBS_WORKSPACE_ID: workspaceId };
  const target = { projectId, environment: "development", baseUrl: "https://primitivesystems.dev" };
  const scope = { ...target, workspaceId, backend: "aws" };
  const versionId = "ver_" + "3".repeat(32), id = "run_" + "4".repeat(32);
  const plan = { schemaVersion: 1, operation: "deploy", name,
    digest: "5".repeat(64), planId: "plan_" + "6".repeat(32) };
  const version = { name, id: versionId, digest: plan.digest, active: true, timeoutSeconds, maxAttempts: 1 };
  const reservedSeconds = timeoutSeconds + 60;
  const quote = { reservedSeconds, maxCreditMicroUsd: reservedSeconds * 100 };
  const entry = "jobs/" + name + ".ts";
  const files = [{ file: entry, digest: entrySha256 }, { file: "jobs/" + name + ".json", digest: manifestSha256 },
    { file: "jobs/calculation.ts", digest: sourceSha256 }];

  async function scenario(lost) {
    const dir = mkdtempSync(join(tmpdir(), "offline-trial-"));
    try {
      const save = (key, value) => writeFileSync(join(dir, key + ".json"), value, { flag: "wx", mode: 0o600 });
      save("comparison", JSON.stringify(comparison));
      save("result", json);
      save("preview", JSON.stringify({ ...plan, ...quote, mode: "offline", status: "preview", backend: "local-process",
        target, entry, files, timeoutSeconds, maxAttempts: 1, priceRevision: "usage-usd-1", maxIncrementalMicroUsd: 0 }));
      save("deployed", JSON.stringify({ ...plan, mode: "hosted", status: "active", backend: "aws", scope, versionId }));
      const simulated = [];
      Jobs.fixture = {
        me: () => ({ ...scope, scopes: ["read", "run"], expiresAt: null }),
        estimate: () => quote,
        usage: () => ({ currency: "USD", availableSeconds: reservedSeconds, remainingProjectSeconds: reservedSeconds }),
        jobs: { list: () => ({ items: [{ name, activeVersionId: versionId, versions: [version] }] }) },
        runs: {
          snapshot() { throw new Error(); },
          create(job, { input }) {
            simulated.push({ job, input });
            if (lost) throw new Error("Simulated lost reply");
            return { job, id, versionId, status: "queued", statusUrl: "/v1/runs/" + id, createdAt: "2026-01-01T00:00:00Z" };
          },
        },
      };
      const review = await runTrial(["review", dir, "simulation"], env, originalBytes);
      const reply = await runTrial(["submit", dir, "--use-credit", review.reviewSha256],
        { ...env, JOBS_API_KEY: "simulation" }, originalBytes);
      const reopened = await runTrial(["read", dir], env);
      const input = JSON.parse(originalBytes);
      deepStrictEqual(simulated, [{ job: name, input: Array.isArray(input) ? { items: input } : input }]);
      deepStrictEqual(reopened, lost ? { status: "unknown" } : { status: "unverified", runId: id });
      deepStrictEqual(reply, lost ? { status: "unknown" } : { status: "accepted", runId: id });
      return { simulatedRuns: simulated.length, reopened: reopened.status };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  return { simulationOnly: true, receiptSaved: await scenario(false), replyLost: await scenario(true) };
}
