import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { poll } from "./service.mjs";

test("back off on every unfinished pass, cap the wait and reset after a save", async t => {
  const stop = new AbortController();
  const errors = [];
  t.mock.method(console, "error", (...args) => errors.push(args));
  const replies = ["idle", "pending", "lost", "failed", "error", "idle", "idle", "succeeded", "idle"];
  const delays = [];
  await poll({
    signal: stop.signal,
    async next() {
      const status = replies.shift();
      if (status === "error") throw new Error("private query");
      return { status };
    },
    async wait(ms, _, { signal }) {
      assert.equal(signal, stop.signal);
      delays.push(ms);
      if (!replies.length) stop.abort();
    },
  });
  assert.deepEqual(delays, [1000, 2000, 4000, 8000, 16000, 30000, 30000, 1000]);
  assert.deepEqual(errors, [
    ...Array(3).fill(["Report did not finish. Check its saved status."]),
    ["Report worker pass failed. Check database access and schema."],
  ]);
});

test("a stop during a pending pass skips both the wait and the next claim", async () => {
  const stop = new AbortController();
  let claims = 0;
  await poll({
    signal: stop.signal,
    async next() {
      claims++;
      stop.abort();
      return { status: "idle" };
    },
    wait: () => assert.fail("unexpected wait"),
  });
  assert.equal(claims, 1);
});

// Stage the actual installed layout. Only the pool is a stand-in.
// SIGKILL is a timeout guard for a stuck test child, never the normal stop.
function run(t, source) {
  const dir = mkdtempSync(join(tmpdir(), "report worker "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const name of ["queue.mjs", "report.mts", "input.mjs"]) {
    copyFileSync(new URL("../postgres-worker/" + name, import.meta.url), join(dir, name));
  }
  copyFileSync(new URL("service.mjs", import.meta.url), join(dir, "service.mjs"));
  writeFileSync(join(dir, "pool.mjs"), `
    import { EventEmitter, once } from "node:events";
    import assert from "node:assert/strict";
    export const pool = new EventEmitter();
    pool.end = async () => console.log("closed");
    ${source}
  `);
  const child = spawnSync(process.execPath, ["service.mjs"], {
    cwd: dir, env: {}, encoding: "utf8", timeout: 5000, killSignal: "SIGKILL",
  });
  assert.ifError(child.error);
  assert.doesNotMatch(child.stdout + child.stderr, /private/);
  return { code: child.status, out: child.stdout, err: child.stderr };
}

const posix = { skip: process.platform === "win32" };

test("SIGTERM lets the worker save the correct owner’s report before closing", posix, t => {
  const result = run(t, `
    const lease = ["private-owner", "private-id", "private-token"];
    let calls = 0;
    pool.query = async (sql, args) => {
      switch (++calls) {
        case 1:
          return { rows: [{ owner: lease[0], id: lease[1], claim_token: lease[2], status: "pending" }] };
        case 2:
          assert.deepEqual(args, lease);
          return { rows: [{ input: '{"month":"2026-11"}' }] };
        case 3: {
          assert.deepEqual(args, [lease[0], "2026-11-01"]);
          pool.emit("error", new Error("private connection"));
          const stopped = once(process, "SIGTERM");
          const guard = setTimeout(() => process.exit(2), 3000);
          process.kill(process.pid, "SIGTERM");
          await stopped;
          clearTimeout(guard);
          return { rows: [{ order_id: "private-order", total_cents: 300, charge_cents: [250], refunded_cents: 0 }] };
        }
        case 4:
          assert.deepEqual(args.slice(0, 3), lease);
          assert.deepEqual(JSON.parse(args[3]), {
            month: "2026-11", ordersChecked: 1, overpaidCents: 0, underpaidCents: 50,
            exceptions: [{ orderId: "private-order", problem: "underpaid", differenceCents: -50 }]
          });
          console.log("saved");
          return { rows: [{ status: "succeeded" }] };
        default:
          throw new Error("unexpected claim");
      }
    };
  `);
  assert.deepEqual(result, {
    code: 0, out: "Report worker polling.\nsaved\nclosed\n",
    err: "Report worker lost an idle connection.\n",
  });
});

test("SIGINT wakes an idle poll and closes the pool once", posix, t => {
  const result = run(t, `
    pool.query = async () => {
      console.log("claim");
      setImmediate(() => process.kill(process.pid, "SIGINT"));
      return { rows: [] };
    };
  `);
  assert.deepEqual(result, { code: 0, out: "Report worker polling.\nclaim\nclosed\n", err: "" });
});

test("query and close errors stay private and a failed close sets exit code 1", posix, t => {
  const result = run(t, `
    pool.query = async () => {
      setImmediate(() => process.kill(process.pid, "SIGTERM"));
      throw new Error("private query");
    };
    pool.end = async () => { throw new Error("private shutdown"); };
  `);
  assert.deepEqual(result, {
    code: 1, out: "Report worker polling.\n",
    err: "Report worker pass failed. Check database access and schema.\n" +
      "Report worker could not start or stop cleanly.\n",
  });
});

test("a broken pool import exits without exposing configuration", t => {
  const result = run(t, 'throw new Error("private configuration");');
  assert.deepEqual(result, { code: 1, out: "", err: "Report worker could not start or stop cleanly.\n" });
});
