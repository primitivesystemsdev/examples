// Worktrunk runs this from the project root. Preview before executing a test.
// This exercises a standalone, trusted calculation in a fresh queue only.
import { spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { isDeepStrictEqual } from "node:util";

const root = dirname(import.meta.dirname);
const sha = bytes => hash("sha256", bytes);
let stage = "reading the local worker, sample and expected answer";

function check(condition) {
  if (!condition) throw Error();
}

function read(name) {
  const file = join(root, name);
  const stat = lstatSync(file);
  check(stat.isFile() && stat.size <= 262144 && realpathSync(file) === file);
  return readFileSync(file);
}

function run() {
  check(realpathSync(process.cwd()) === root);
  const definition = read("first-job/job.json");
  const { spec, sha256 } = JSON.parse(definition);
  stage = "checking the entry path in first-job/job.json";
  check(typeof spec === "string" && typeof sha256 === "string" && /^[a-f0-9]{64}$/.test(sha256));
  const match = /^\.\/((?:[\w-]+\/)*[\w-]+\.(?:mjs|mts|ts))#[A-Za-z_$][\w$]*$/.exec(spec);
  check(match && !match[1].split("/").includes("node_modules"));
  const entry = match[1];
  stage = "reading the entry, worker and fixtures";
  const source = read(entry);
  const worker = read("first-job/worker.mjs");
  const validator = read("first-job/check-job-input.mjs");
  const input = read("sample.json");
  const expected = read("worktrunk/expected.json");
  const sourceHash = sha(source);
  const code = sha(JSON.stringify([root, process.version,
    ...[read("worktrunk/check-worker.mjs"), definition, source, worker, validator, input, expected].map(sha)
  ])).slice(0, 16);

  // A different worktree or changed bytes require another preview.
  if (process.argv.length === 2) {
    console.log("Review " + spec + ", the generated worker, sample.json and worktrunk/expected.json.");
    if (sha256 !== sourceHash) console.log("The source differs from the installed revision. Only this candidate will be tested.");
    console.log("After review, run one disposable test with wt check-worker " + code);
    return;
  }
  stage = "matching the reviewed files and checkout";
  check(process.argv.length === 3 && process.argv[2] === code);

  stage = "creating a temporary worker";
  const folder = mkdtempSync(join(realpathSync(tmpdir()), "check-worker-"));
  try {
    const put = (name, bytes) => {
      const dest = join(folder, name);
      mkdirSync(dirname(dest), { recursive: true, mode: 0o700 });
      writeFileSync(dest, bytes, { flag: "wx", mode: 0o600 });
    };
    // Only these captured bytes enter the test. Never copy a directory or queue.
    put("package.json", '{"type":"module"}');
    put(entry, source);
    put("first-job/job.json", JSON.stringify({ spec, sha256: sourceHash }));
    put("first-job/worker.mjs", worker);
    put("first-job/check-job-input.mjs", validator);

    function invoke(file, args, bytes) {
      const reply = spawnSync(process.execPath, [
        "--permission", "--allow-fs-read=" + folder,
        "--allow-fs-write=" + join(folder, "first-job"),
        "first-job/" + file, ...args
      ], {
        cwd: folder, input: bytes, env: {}, encoding: "utf8",
        maxBuffer: 524288, timeout: 15000, killSignal: "SIGKILL",
      });
      check(!reply.error && reply.status === 0);
      return JSON.parse(reply.stdout);
    }

    stage = "checking the expected JSON";
    check(invoke("check-job-input.mjs", [], expected).ok);
    const id = "candidate";
    const call = action => invoke("worker.mjs", [action, id], input);
    stage = "saving the synthetic request";
    call("request"); // Discard the receipt. Every call below starts another process.
    stage = "recovering the request after the caller exited";
    check(isDeepStrictEqual(call("confirm"), { id, status: "pending" }));
    stage = "running the selected calculation";
    const receipt = call("work-checked");
    check(receipt.id === id && receipt.status === "succeeded");
    stage = "checking the saved answer against worktrunk/expected.json";
    check(isDeepStrictEqual(call("result-checked"), JSON.parse(expected)));
    check(isDeepStrictEqual(call("confirm"), receipt));
    check(isDeepStrictEqual(invoke("worker.mjs", ["summary"]), { pending: 0, completed: 1 }));
    stage = "removing the disposable queue";
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  console.log("Passed. Recovered one pending request, verified one saved answer and removed the test queue.");
}

try {
  run();
} catch {
  console.error("Stopped while " + stage + ". Check the reviewed files and run wt check-worker for a new preview.");
  process.exitCode = 1;
}
