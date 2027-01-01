// Print MCP client configuration for an unpacked Worker Planner 1.11.0 bundle.
// Reads only the two files listed here. Launches nothing and writes no files.
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";

const release = [
  ["server.mjs", 753933, "c19e9a4bbd078ddf879fd5ed7523954ffece2ebad613713ad118814c4c6b014f"],
  ["comparison.html", 519138, "8efa83a9b635672a7c528496cdf98aa5a51f3236d5cd867e41b2f34ebb115a00"],
];

// With control characters refused, a JSON string is also a valid TOML basic string.
const json = JSON.stringify;
function gooseRecipe(cmd, server) {
  const job = {
    mayRunInRequest: false, existingQueueMeetsDeadline: false,
    mayRunInBrowser: false, sharedPrivateDisk: false,
  };
  const live = { ...job, calculation: "other", jobSize: "unknown", data: "unknown" };
  const snapshot = { ...job, calculation: "standalone_typescript", jobSize: "small", data: "non_sensitive" };
  return json({
    title: "Where should my first export run?",
    description: "Compare a report that needs live orders with one that can use a saved snapshot.",
    instructions: "Use only Worker Planner. Stop if it is unavailable. Do not read files, run commands or start jobs.",
    prompt: [
      "My export takes 90 seconds. The request times out after 10 and the customer can close the tab.",
      "I have no queue or shared disk. Call choose_worker_placement once per case with the exact facts below.",
      "Read live orders at pickup time.",
      json(live),
      "Use only a small public snapshot and return a small result. No files, network or side effects.",
      json(snapshot),
      "For each, give me path, reason, nextCheck and the guide link. Explain what changes and stop.",
    ].join("\n"),
    extensions: [{
      type: "stdio", name: "worker_planner", cmd, args: [server],
      available_tools: ["choose_worker_placement"],
    }],
  }, null, 2);
}

const formats = {
  goose: gooseRecipe,
  codex: (command, server) => [
    "[mcp_servers.worker_planner]",
    `command = ${json(command)}`,
    `args = [${json(server)}]`,
    'enabled_tools = ["compare_worker_counts", "choose_worker_placement"]',
  ].join("\n"),
  claude: (command, server) =>
    json({ mcpServers: { worker_planner: { command, args: [server] } } }),
  copilot: (command, server) =>
    json({ mcpServers: { worker_planner: { type: "stdio", command, args: [server], tools: ["compare_worker_counts", "choose_worker_placement"] } } }),
  // With --config, skip editor imports and connect only for this invocation.
  mcporter: (command, server) => json({
    imports: [],
    mcpServers: {
      worker_planner: {
        command: [command, server],
        lifecycle: "ephemeral",
        allowedTools: ["compare_worker_counts", "choose_worker_placement"],
      },
    },
  }),
  // OpenCode V2. Keep both tools individually discoverable outside Code Mode.
  opencode: (command, server) => json({
    mcp: { servers: { worker_planner: { type: "local", command: [command, server], codemode: false } } },
  }),
  zed: (command, server) => JSON.stringify({
    context_servers: { worker_planner: { command, args: [server], remote: false } },
    agent: {
      profiles: {
        worker_planner: {
          name: "Worker Planner",
          tools: {},
          enable_all_context_servers: false,
          context_servers: { worker_planner: { tools: { compare_worker_counts: true, choose_worker_placement: true } } },
        },
      },
    },
  }, null, 2),
};

function check(ok) {
  if (!ok) throw new Error("Refused");
}

// Refuse control characters, line separators and ${...} editor substitutions.
function checkText(path) {
  // goose renders the entire recipe as a MiniJinja template, including paths.
  if (client === "goose") check(!/\{[{%#]/u.test(path));
  if (client === "opencode") check(!/\{(?:env|file):/u.test(path));
  check(path !== "" && path.isWellFormed() && !/[\p{Cc}\p{Zl}\p{Zp}]|\$\{/u.test(path));
}

function canonical(path) {
  checkText(path);
  const real = realpathSync.native(path);
  checkText(real);
  return real;
}

const [client, directory, ...extra] = process.argv.slice(2);
let problem = "Usage: node connect.mjs codex|claude|copilot|zed|opencode|mcporter|goose [directory]";
try {
  check(Object.hasOwn(formats, client) && extra.length === 0);

  problem = "connect: Invalid or unsupported path.";
  const root = canonical(directory ?? process.cwd());
  const command = canonical(process.execPath);

  problem = "connect: Both files must match release 1.11.0 and be regular files with no links.";
  // Check type and size of both files before opening either.
  for (const [name, size] of release) {
    const info = lstatSync(join(root, name));
    check(info.isFile() && info.nlink === 1 && info.size === size);
  }
  for (const [name, , sha256] of release) {
    const data = readFileSync(join(root, name));
    check(createHash("sha256").update(data).digest("hex") === sha256);
  }

  const server = canonical(join(root, "server.mjs"));
  process.stdout.write(`${formats[client](command, server)}\n`);
} catch {
  process.stderr.write(`${problem}\n`);
  process.exitCode = 1;
}
