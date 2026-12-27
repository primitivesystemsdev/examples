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

// Stage the actual installed layout. Only the pool is a stand-in unless testing missing exports.
// SIGKILL is a timeout guard for a stuck test child, never the normal stop.
function run(t, source, args = [], modules = {}) {
  const dir = mkdtempSync(join(tmpdir(), "report worker "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const name of ["queue.mjs", "report.mts", "input.mjs"]) {
    if (name in modules) {
      writeFileSync(join(dir, name), modules[name]);
      continue;
    }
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
  const child = spawnSync(process.execPath, ["service.mjs", ...args], {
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

test("unknown or extra arguments fail before loading the pool", t => {
  for (const args of [
    ["--private"], ["--closed-month", "--private"], ["--closed-month", "--closed-month"],
    ["--once", "--once"], ["--closed-month", "--once"], ["--once", "--closed-month", "--private"],
  ]) {
    const result = run(t, 'throw new Error("pool loaded");', args);
    assert.deepEqual(result, { code: 2, out: "", err: "Usage: node service.mjs [--once] [--closed-month]\n" });
  }
});

test("--closed-month finishes paging and saves once after SIGTERM", posix, t => {
  const result = run(t, `
    const lease = ["private-owner", "private-id", "private-token"];
    const order = { total_cents: 300, charge_cents: [300], refunded_cents: 0 };
    let calls = 0;
    pool.query = async (sql, args) => {
      switch (++calls) {
        case 1:
          assert.match(sql, /AS deadline/);
          return { rows: [{ owner: lease[0], id: lease[1], claim_token: lease[2], status: "pending",
            deadline: "2026-12-01T00:30:00.000000Z" }] };
        case 2:
          assert.deepEqual(args, lease);
          return { rows: [{ input: '{"month":"2026-11"}' }] };
        case 3: {
          assert.deepEqual(args, [lease[0], "2026-11-01", null, 1000]);
          const stopped = once(process, "SIGTERM");
          process.kill(process.pid, "SIGTERM");
          await stopped;
          return { rows: Array.from({ length: 1000 }, (_, i) => ({ ...order, order_id: String(i + 1000) })) };
        }
        case 4:
          assert.deepEqual(args, [lease[0], "2026-11-01", "1999", 1000]);
          return { rows: [{ ...order, order_id: "2000", charge_cents: [250] }] };
        case 5:
          assert.deepEqual(args.slice(0, 3), lease);
          assert.deepEqual(JSON.parse(args[3]), {
            month: "2026-11", ordersChecked: 1001, overpaidCents: 0, underpaidCents: 50,
            exceptions: [{ orderId: "2000", problem: "underpaid", differenceCents: -50 }]
          });
          console.log("saved");
          return { rows: [{ status: "succeeded" }] };
        default:
          console.log("unexpected query");
          throw new Error();
      }
    };
  `, ["--closed-month"]);
  assert.deepEqual(result, { code: 0, out: "Closed-month report worker polling.\nsaved\nclosed\n", err: "" });
});

test("--closed-month drops a late page after losing the renewal", posix, t => {
  const result = run(t, `
    import { mock } from "node:test";
    mock.timers.enable({ apis: ["setTimeout"] });
    const page = Promise.withResolvers();
    const deadline = "2026-12-01T00:30:00.000000Z";
    let calls = 0;
    pool.query = async (sql, args) => {
      switch (++calls) {
        case 1:
          return { rows: [{ owner: "owner", id: "job", claim_token: "token", status: "pending", deadline }] };
        case 2:
          return { rows: [{ input: '{"month":"2026-11"}' }] };
        case 3:
          mock.timers.tick(120_000);
          return page.promise;
        case 4:
          assert.deepEqual(args, ["owner", "job", "token", deadline]);
          console.log("renewal lost");
          process.kill(process.pid, "SIGINT");
          return { rows: [] };
        default:
          console.log("unexpected query");
          throw new Error();
      }
    };
    pool.end = async () => {
      // A page already running can finish after the queue has given up.
      page.resolve({ rows: Array.from({ length: 1000 }, (_, i) => ({
        order_id: String(i + 1000), total_cents: 300, charge_cents: [300], refunded_cents: 0,
      })) });
      await new Promise(resolve => setImmediate(resolve));
      console.log("closed");
    };
  `, ["--closed-month"]);
  assert.deepEqual(result, {
    code: 0, out: "Closed-month report worker polling.\nrenewal lost\nclosed\n",
    err: "Report did not finish. Check its saved status.\n",
  });
});

const uncertain = "Report worker could not confirm the outcome. Check the saved status before retrying.\n";
const unfinished = "Report did not finish. Check its saved status.\n";
const setupError = "Report worker could not start or stop cleanly.\n";

test("--once closes after the first idle claim without waiting or polling", t => {
  const result = run(t, `
    import { mock } from "node:test";
    mock.timers.enable({ apis: ["setTimeout"] });
    let claims = 0, closes = 0;
    pool.query = async () => { claims++; return { rows: [] }; };
    pool.end = async () => { closes++; };
    process.on("exit", () => {
      assert.equal(claims, 1);
      assert.equal(closes, 1);
    });
  `, ["--once"]);
  assert.deepEqual(result, { code: 0, out: '{"status":"idle"}\n', err: "" });
});

// Exercise both installed queue methods and report builders, including the final fenced write.
function oneReport(t, finish, { long = false, brokenReport = false } = {}) {
  return run(t, `
    const lease = ["private-owner", "private-id", "private-token"];
    let calls = 0, closes = 0;
    pool.end = async () => { closes++; };
    process.on("exit", () => {
      assert.equal(calls, 4);
      assert.equal(closes, 1);
    });
    pool.query = async (sql, args) => {
      switch (++calls) {
        case 1:
          assert.equal(/AS deadline/.test(sql), ${long});
          return { rows: [{ owner: lease[0], id: lease[1], claim_token: lease[2], status: "pending",
            deadline: "2026-12-01T00:30:00.000000Z" }] };
        case 2:
          assert.deepEqual(args, lease);
          return { rows: [{ input: '{"month":"2026-11"}' }] };
        case 3:
          assert.deepEqual(args, [lease[0], "2026-11-01", ...(${long} ? [null, 1000] : [])]);
          if (${brokenReport}) throw new Error("private report");
          return { rows: [] };
        case 4:
          assert.deepEqual(args.slice(0, 3), lease);
          assert.equal(args[3] === null, ${brokenReport});
          ${finish}
        default:
          throw new Error("unexpected claim");
      }
    };
  `, long ? ["--once", "--closed-month"] : ["--once"]);
}

test("--once saves a report and prints only its status", t => {
  const result = oneReport(t, 'return { rows: [{ status: "succeeded" }] };');
  assert.deepEqual(result, { code: 0, out: '{"status":"succeeded"}\n', err: "" });
});

test("--once --closed-month waits for an in-flight save after SIGTERM", posix, t => {
  const result = oneReport(t, `
    const stopped = once(process, "SIGTERM");
    const guard = setTimeout(() => process.exit(2), 3000);
    process.kill(process.pid, "SIGTERM");
    await stopped;
    clearTimeout(guard);
    assert.equal(closes, 0);
    return { rows: [{ status: "succeeded" }] };
  `, { long: true });
  assert.deepEqual(result, { code: 0, out: '{"status":"succeeded"}\n', err: "" });
});

test("--once reports neither success nor idle after a lost or uncertain write", t => {
  for (const finish of [
    "return { rows: [] };",
    'throw new Error("private write reply");',
    'return { rows: [{ status: "private-unknown" }] };',
  ]) {
    assert.deepEqual(oneReport(t, finish), { code: 1, out: "", err: uncertain });
  }
});

test("--once exits unsuccessfully for both retryable and final report errors", t => {
  for (const status of ["pending", "failed"]) {
    const result = oneReport(t, `return { rows: [{ status: "${status}" }] };`, { brokenReport: true });
    assert.deepEqual(result, { code: 1, out: "", err: unfinished });
  }
});

test("--once withholds the idle status when cleanup fails", t => {
  const result = run(t, `
    pool.query = async () => ({ rows: [] });
    pool.end = async () => { throw new Error("private shutdown"); };
  `, ["--once"]);
  assert.deepEqual(result, { code: 1, out: "", err: setupError });
});

test("--once refuses missing exports before importing the pool or claiming", t => {
  for (const modules of [
    { "report.mts": "export const buildReport = null;" },
    { "queue.mjs": "export const workOne = null;" },
  ]) {
    const result = run(t, 'console.log("pool loaded");', ["--once"], modules);
    assert.deepEqual(result, { code: 1, out: "", err: setupError });
  }
});

test("--once stopped during pool setup closes without claiming or reporting idle", posix, t => {
  const result = run(t, `
    pool.query = async () => { console.log("unexpected claim"); return { rows: [] }; };
    let closes = 0;
    pool.end = async () => { closes++; };
    process.on("exit", () => assert.equal(closes, 1));
    const stopped = once(process, "SIGTERM");
    const guard = setTimeout(() => process.exit(2), 3000);
    process.kill(process.pid, "SIGTERM");
    await stopped;
    clearTimeout(guard);
  `, ["--once"]);
  assert.deepEqual(result, { code: 1, out: "", err: uncertain });
});
