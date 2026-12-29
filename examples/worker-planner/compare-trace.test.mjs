// Runs the client against the real dist/server.mjs. Run npm run build first.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const script = join(import.meta.dirname, "compare-trace.mjs");
const trace = "0,90000\n0,70000\n10000,40000\n";
const note = "Estimate only. Excludes startup, retries and contention.\n";

const run = (args, input, entry = script) =>
  spawnSync(process.execPath, [entry, ...args], { input, encoding: "utf8", timeout: 15_000 });

function succeeds(args, input) {
  const { status, stdout, stderr } = run(args, input);
  assert.equal(stderr, "");
  assert.equal(status, 0);
  return stdout;
}

test("100 s needs two workers, with no slack", () => {
  assert.equal(succeeds(["100000", "3"], trace),
    "Smallest worker count that meets 100000 ms is 2.\n" +
    "With 2, 0 of 3 late. Longest wait 60000 ms, longest total 100000 ms.\n" +
    "With 1, 2 of 3 late. Longest wait 150000 ms, longest total 190000 ms.\n" + note);
});

test("99 s needs three workers", () => {
  assert.equal(succeeds(["99000", "3"], trace),
    "Smallest worker count that meets 99000 ms is 3.\n" +
    "With 3, 0 of 3 late. Longest wait 0 ms, longest total 90000 ms.\n" +
    "With 2, 1 of 3 late. Longest wait 60000 ms, longest total 100000 ms.\n" + note);
});

test("89 s cannot be met by adding workers", () => {
  assert.equal(succeeds(["89000", "3"], trace),
    "No worker count meets 89000 ms. Run time alone is too long for 1 of 3. Shorten that work or raise the deadline.\n" +
    "With 3, 1 of 3 late. Longest wait 0 ms, longest total 90000 ms.\n" +
    "With 2, 2 of 3 late. Longest wait 60000 ms, longest total 100000 ms.\n" + note);
});

test("says when max-workers is too low", () => {
  assert.match(succeeds(["99000", "2"], trace), /^Meeting 99000 ms takes more than 2\./);
});

test("accepts exactly 128 jobs", () => {
  assert.match(succeeds(["128", "1"], "0,1\n".repeat(128)), /^Smallest worker count that meets 128 ms is 1\./);
});

test("accepts CRLF, equal arrivals, the last millisecond and 64 worker counts", () => {
  const input = "86400000,86400000\r\n86400000,1";
  assert.match(succeeds(["86400000", "64"], input), /^Smallest worker count that meets 86400000 ms is 2\./);
});

const good = ["100000", "3"];
const marker = "7654321";
const row = `0,${marker}\n`;
for (const [name, args, input, message] of [
  ["129 jobs", good, row.repeat(129), /more than 128 jobs/],
  ["10001 jobs", good, row.repeat(10_001), /more than 128 jobs/],
  ["empty input", good, "", /empty/],
  ["a header", good, `arrivalMs,runMs\n${row}`, /line 1/],
  ["a space", good, `0, ${marker}\n`, /line 1/],
  ["an extra column", good, `${row}0,1,${marker}\n`, /line 2/],
  ["a blank line", good, `${row}\n${row}`, /line 2/],
  ["arrivals out of order", good, `${marker},1\n0,1\n`, /line 2/],
  ["a zero run time", good, `${marker},0\n`, /line 1/],
  ["a leading zero", good, `00,${marker}\n`, /line 1/],
  ["a run over one day", good, `${marker},86400001\n`, /line 1/],
  ["an arrival beyond one day", good, `86400001,${marker}\n`, /line 1/],
  ["a BOM", good, `\uFEFF${row}`, /line 1/],
  ["invalid UTF-8", good, Buffer.concat([Buffer.from(row), Buffer.from([0xff])]), /utf-8/i],
  ["more than 256 KiB", good, Buffer.alloc(256 * 1024 + 1, row), /256 KiB/],
  ["no arguments", [], row, /^Usage/],
  ["a file argument", [...good, `${marker}.csv`], row, /^Usage/],
  ["a zero deadline", ["0", "3"], row, /^Usage/],
  ["a fractional deadline", ["1.5", "3"], row, /^Usage/],
  ["a deadline over one day", ["86400001", "3"], row, /^Usage/],
  ["zero workers", ["100000", "0"], row, /^Usage/],
  ["65 workers", ["100000", "65"], row, /^Usage/],
]) {
  test(`rejects ${name} without echoing it`, () => {
    const { status, stdout, stderr } = run(args, input);
    assert.equal(status, 1);
    assert.equal(stdout, "");
    assert.match(stderr, message);
    assert.ok(!stderr.includes(marker));
  });
}

test("a stream error cannot print its message or replay a partial trace", () => {
  const preload = `
    import { Readable } from "node:stream";
    const input = Readable.from((async function* () {
      yield Buffer.from("0,1\\n");
      throw new Error("${marker}");
    })());
    Object.defineProperty(process, "stdin", { value: input });
  `;
  const { status, stdout, stderr } = spawnSync(process.execPath, [
    "--import", "data:text/javascript," + encodeURIComponent(preload), script, ...good,
  ], { encoding: "utf8", timeout: 15_000 });
  assert.equal(status, 1);
  assert.equal(stdout, "");
  assert.match(stderr, /stdin/);
  assert.ok(!stderr.includes(marker));
});

// Stage a private sibling of the real build. Never replace the user's dist/server.mjs.
function isolatedClient(t, server) {
  const dir = mkdtempSync(join(import.meta.dirname, ".trace-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const entry = join(dir, "compare-trace.mjs");
  copyFileSync(script, entry);
  copyFileSync(join(import.meta.dirname, "schemas.mjs"), join(dir, "schemas.mjs"));
  mkdirSync(join(dir, "dist"));
  writeFileSync(join(dir, "dist/server.mjs"), server);
  const { error, status, stdout, stderr } = run(good, row, entry);
  assert.ifError(error);
  assert.equal(status, 1);
  assert.equal(stdout, "");
  assert.match(stderr, /^No valid result from the local planner\./);
  assert.ok(!stderr.includes(marker));
  return dir;
}

test("the client drops server stderr and a tool error containing the submitted timing", t => {
  const dir = isolatedClient(t, `
    import { writeFileSync } from "node:fs";
    import { createInterface } from "node:readline";
    for await (const line of createInterface({ input: process.stdin })) {
      const { id, method, params } = JSON.parse(line);
      if (method === "initialize") {
        const result = { protocolVersion: params.protocolVersion, capabilities: { tools: {} },
          serverInfo: { name: "test", version: "1" } };
        console.log(JSON.stringify({ jsonrpc: "2.0", id, result }));
      } else if (method === "tools/call") {
        const message = JSON.stringify(params.arguments.jobs);
        console.error(message);
        if (message.includes("${marker}")) writeFileSync(new URL("../called", import.meta.url), "");
        console.log(JSON.stringify({ jsonrpc: "2.0", id, error: { code: -32603, message } }));
      }
    }
  `);
  assert.ok(existsSync(join(dir, "called")));
});

test("a silent local planner times out and closes", t => {
  isolatedClient(t, "process.stdin.resume();");
});
