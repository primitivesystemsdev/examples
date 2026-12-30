// Connect from a new process each time. No model, provider or task extension.
import assert from "node:assert/strict";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { reply } from "./report-tool.mts";

async function read(session: string) {
  const env: Record<string, string> = {};
  for (const key of ["PGHOST", "PGDATABASE", "PGPORT", "PGUSER"]) {
    const value = process.env[key];
    if (value) env[key] = value;
  }
  const client = new Client({ name: "report-check", version: "1.0.0" });
  const transport = new StdioClientTransport({
    command: process.execPath, args: [join(import.meta.dirname, "demo-server.mts"), session],
    env, stderr: "ignore",
  });
  try {
    await client.connect(transport);
    const { tools, nextCursor } = await client.listTools();
    assert.equal(nextCursor, undefined);
    assert.deepEqual(tools.map(t => t.name), ["check_report"]);
    assert.equal(tools[0]?.annotations?.readOnlyHint, true);
    assert.deepEqual(tools[0]?.inputSchema.properties ?? {}, {});
    const response = await client.callTool({ name: "check_report", arguments: {} });
    assert.ok(!response.isError);
    const value = reply.parse(response.structuredContent);
    assert.deepEqual(response.content, [{ type: "text", text: JSON.stringify(value) }]);
    return value.status;
  } finally {
    await client.close();
  }
}

try {
  for (const session of ["other", "changed", "revoked"]) assert.equal(await read(session), "unknown");
  const status = await read("original");
  console.log(JSON.stringify({ status }));
  if (status === "unknown" || status === "failed") process.exitCode = 1;
} catch {
  // An assertion or transport error may contain a private reply.
  console.log(JSON.stringify({ status: "unknown" }));
  process.exitCode = 1;
}
