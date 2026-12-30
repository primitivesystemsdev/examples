// Check --mcp in an installed package. Offline, with no dependencies or credentials.
// node examples/first-worker-package/mcp.check.mjs /absolute/path/to/installed/examples/first-worker.mjs
import { deepEqual, equal, match, ok } from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";
import { createInterface } from "node:readline";

const [cli, ...extra] = process.argv.slice(2);
if (!cli || !isAbsolute(cli) || extra.length) {
  console.error("Usage: node mcp.check.mjs /absolute/path/to/installed/examples/first-worker.mjs");
  process.exit(2);
}

const cwd = mkdtempSync(join(tmpdir(), "first-worker-mcp-"));
// Home and temporary writes would land in the directory we check.
const env = { HOME: cwd, TMPDIR: cwd };
const child = spawn(process.execPath, [cli, "--mcp"], { cwd, env, stdio: ["pipe", "pipe", "inherit"] });
const exited = once(child, "exit");
const timer = setTimeout(() => child.kill("SIGKILL"), 15_000);
const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
child.stdin.on("error", () => {}); // An early exit is reported by the next read.

const send = message => child.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...message }) + "\n");
let id = 0;
async function request(method, params) {
  send({ id: ++id, method, params });
  let reply;
  do {
    const { value, done } = await lines.next();
    ok(!done, `The server stopped or timed out before answering ${method}.`);
    reply = JSON.parse(value); // Anything but protocol on stdout fails here.
    equal(reply.jsonrpc, "2.0");
  } while (reply.id === undefined); // Skip notifications.
  equal(reply.id, id);
  ok(reply.result, `${method} failed. ${JSON.stringify(reply.error)}`);
  return reply.result;
}
async function call(name, args) {
  const result = await request("tools/call", { name, arguments: args });
  ok(!result.isError, `${name} failed. ${JSON.stringify(result.content)}`);
  return result.structuredContent;
}

try {
  const protocolVersion = "2025-06-18";
  const hello = await request("initialize", {
    protocolVersion, capabilities: {}, clientInfo: { name: "first-worker-check", version: "1.0.0" },
  });
  equal(hello.protocolVersion, protocolVersion);
  equal(hello.serverInfo.name, "primitive-worker-planner");
  equal(hello.serverInfo.version, "1.4.0");
  send({ method: "notifications/initialized" });

  const { tools } = await request("tools/list", {});
  deepEqual(tools.map(tool => tool.name).sort(), ["choose_worker_placement", "compare_worker_counts"]);

  const placement = await call("choose_worker_placement", {
    mayRunInRequest: false, existingQueueMeetsDeadline: false,
    mayRunInBrowser: false, sharedPrivateDisk: true,
    calculation: "other", jobSize: "large", data: "sensitive",
  });
  equal(placement.path, "local_worker");

  // The standalone OpenCode plugin has its own selector test in verify.mjs.
  const chooser = tools.find(tool => tool.name === "choose_worker_placement");
  ok(chooser.inputSchema.properties.exampleFor);
  const monthly = await call(chooser.name, {
    mayRunInRequest: false, existingQueueMeetsDeadline: false,
    mayRunInBrowser: false, sharedPrivateDisk: false,
    calculation: "other", jobSize: "unknown", data: "sensitive", exampleFor: "nextjs_monthly",
  });
  equal(monthly.path, "database_queue");
  equal(monthly.example, undefined);
  match(monthly.nextReport.recovery, /orderReport\(id,\s*month\)\.confirm\(\)/);
  equal(monthly.nextReport.plan, "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --plan-next-report");
  ok(!JSON.stringify(monthly).includes("--init"));

  // One worker finishes the second job at 8000 ms. Two finish both on the deadline.
  const sizing = await call("compare_worker_counts", {
    source: "timings", deadlineMs: 4000, maxWorkers: 2,
    jobs: [{ arrivalMs: 0, runMs: 4000 }, { arrivalMs: 0, runMs: 4000 }],
  });
  equal(sizing.firstOnTimeSlots, 2);

  // Closing stdin must end the server without more output.
  child.stdin.end();
  ok((await lines.next()).done, "Unexpected output after the last reply.");
  deepEqual(await exited, [0, null]);

  // The CLI strips a trailing --separate-state, so check that it is still refused.
  for (const suffix of ["--json", "--separate-state", "extra"]) {
    const refused = spawnSync(process.execPath, [cli, "--mcp", suffix], {
      cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 10_000, killSignal: "SIGKILL",
    });
    equal(refused.status, 2, `--mcp ${suffix} was not refused.`);
    equal(refused.stdout, "");
    match(refused.stderr, /^Unexpected arguments\./);
  }
  deepEqual(readdirSync(cwd), []);
  console.log("MCP check passed.");
} finally {
  clearTimeout(timer);
  child.kill("SIGKILL");
  await exited;
  rmSync(cwd, { recursive: true, force: true });
}
