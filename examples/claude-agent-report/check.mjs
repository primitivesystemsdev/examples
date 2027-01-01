// Run in a throwaway copy. Uses real SDK tools and in-memory MCP transports.
// No model call, shell, network listener or account.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createReportServer } from "./saved-csv.mjs";

const worker = fileURLToPath(new URL("../first-export/worker.mjs", import.meta.url));
const id = "november";
const month = "2026-11";
const folder = mkdtempSync(join(tmpdir(), "saved CSV "));
const file = join(folder, "first-export.sqlite");

function run(command, requestId = id) {
  execFileSync(process.execPath, [worker, command, requestId, month], {
    cwd: folder, stdio: "ignore", timeout: 30_000, env: { NODE_V8_COVERAGE: undefined },
  });
}

async function read(expected, ticket = { folder, id, month }) {
  const before = [readdirSync(folder), readFileSync(file)];
  // Build a new server on each visit, after the worker process has exited.
  const server = createReportServer({ ...ticket });
  const client = new Client({ name: "report-check", version: "1.0.0" });
  const [outbound, inbound] = InMemoryTransport.createLinkedPair();
  try {
    await server.instance.connect(inbound);
    await client.connect(outbound);
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map(t => t.name), ["get_report_status"]);
    assert.deepEqual(tools[0].inputSchema.properties, {});
    assert.equal(tools[0].annotations.readOnlyHint, true);
    const call = args => client.callTool({ name: tools[0].name, arguments: args });
    const result = await call({});
    assert.deepEqual(result.content, [{ type: "text", text: expected }]);
    assert.equal(Boolean(result.isError), expected === "unverified");
    // Even a client that sends extra input cannot redirect the read to another ticket.
    const other = await call({ id: "second", folder: tmpdir(), month: "2026-10" });
    assert.deepEqual(other, result);
    console.log(expected);
  } finally {
    await client.close();
    await server.instance.close();
  }
  assert.deepEqual([readdirSync(folder), readFileSync(file)], before);
}

try {
  // Ignore the request and pickup replies to simulate the caller disconnecting.
  run("request");
  run("request", "second");
  await read("pending");
  run("work-checked");
  await read("succeeded");
  await read("pending", { folder, id: "second", month });
  await read("unverified", { folder, id, month: "2026-10" });
  await read("unverified", { folder, id: "missing", month });
  writeFileSync(file + "-journal", "incomplete restore", { flag: "wx" });
  await read("unverified");
} finally {
  // Only the directory created for this exercise.
  rmSync(folder, { recursive: true, force: true });
}
