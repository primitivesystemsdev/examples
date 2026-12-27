// Print MCP client configuration for an unpacked Worker Planner 1.2.0 bundle.
// Reads only the two files listed here. Launches nothing and writes no files.
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";

const release = [
  ["server.mjs", 727439, "a702234b8897c3200a7af5a694db06ab44b9a137f1b1f0f0ba8cd509683b839d"],
  ["comparison.html", 519138, "8efa83a9b635672a7c528496cdf98aa5a51f3236d5cd867e41b2f34ebb115a00"],
];

// With control characters refused, a JSON string is also a valid TOML basic string.
const json = JSON.stringify;
const formats = {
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
let problem = "Usage: node connect.mjs codex|claude|copilot|zed|opencode|mcporter [directory]";
try {
  check(Object.hasOwn(formats, client) && extra.length === 0);

  problem = "connect: Invalid or unsupported path.";
  const root = canonical(directory ?? process.cwd());
  const command = canonical(process.execPath);

  problem = "connect: Both files must match release 1.2.0 and be regular files with no links.";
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
