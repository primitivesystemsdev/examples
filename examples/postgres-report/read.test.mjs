// Offline. Record the pg calls and control their replies without executing SQL.
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import { readReport } from "./read.mjs";

const key = { owner: "shop-7", id: "export-1" };
const input = { owner: "wrong-shop", id: "wrong-id", month: "2026-11" };
const setup = [
  "SET transaction_timeout = '150s'",
  "BEGIN ISOLATION LEVEL REPEATABLE READ, READ ONLY",
  "SET LOCAL statement_timeout = '120s'",
];
const select = (text, values = []) => ({ text, values, queryMode: "extended" });

function session(reply = () => {}) {
  const calls = [];
  const client = Object.assign(new EventEmitter(), {
    state: "I",
    getTransactionStatus() { return this.state; },
    async query(request) {
      calls.push(request);
      if (request === setup[1]) this.state = "T";
      if (request === "COMMIT" || request === "ROLLBACK") this.state = "I";
      const result = await reply(request, this);
      if (result) return result;
      if (typeof request === "string") return { command: request };
      return { command: "SELECT", rows: [{ total: 7 }] };
    },
    release(destroy) {
      calls.push(destroy === true ? "discard" : "reuse");
    },
  });
  const pool = { connect: async () => client };
  return {
    calls, client,
    run: build => readReport(pool, build, input, key),
    check(...expected) {
      assert.deepEqual(calls, [...setup, ...expected, "discard"]);
      assert.equal(client.listenerCount("error"), 0);
    },
  };
}

test("passes only the claimed identity and a query handle for one snapshot", async () => {
  const sql = "SELECT count(*)::int AS total FROM orders WHERE owner = $1";
  const s = session();
  let late;
  const output = await s.run(async (db, job) => {
    assert.deepEqual(job, { ...key, input });
    assert.deepEqual(Object.keys(db), ["query"]);
    late = db.query;
    const { rows } = await db.query(sql, [job.owner]);
    await db.query("SELECT 1");
    return rows[0];
  });
  assert.deepEqual(output, { total: 7 });
  await assert.rejects(late("SELECT 2"));
  s.check(select(sql, [key.owner]), select("SELECT 1"), "COMMIT");
});

test("serializes concurrent calls before finishing", async () => {
  const started = Promise.withResolvers();
  const resume = Promise.withResolvers();
  const s = session(q => {
    if (q.text === "SELECT 1") {
      started.resolve();
      return resume.promise;
    }
  });
  const result = s.run(db => Promise.all([db.query("SELECT 1"), db.query("SELECT 2")]));
  await started.promise;
  assert.deepEqual(s.calls, [...setup, select("SELECT 1")]);
  resume.resolve();
  assert.equal((await result).length, 2);
  s.check(select("SELECT 1"), select("SELECT 2"), "COMMIT");
});

test("a swallowed query rejection blocks later reads and success even before pg reports E", async () => {
  const failure = new Error("read failed");
  const s = session(q => { if (q.text) throw failure; });
  await assert.rejects(s.run(async db => {
    await db.query("SELECT 1").catch(() => {});
    await db.query("SELECT 2").catch(() => {});
    return "incomplete";
  }), failure);
  s.check(select("SELECT 1"), "ROLLBACK");
});

test("drains an abandoned query, refuses its queued sibling and discards the attempt", async () => {
  const started = Promise.withResolvers();
  const resume = Promise.withResolvers();
  const s = session(q => {
    if (q.text) {
      started.resolve();
      return resume.promise;
    }
  });
  const result = s.run(db => {
    db.query("SELECT 1");
    db.query("SELECT 2");
    return "too early";
  });
  await started.promise;
  assert.deepEqual(s.calls, [...setup, select("SELECT 1")]);
  resume.resolve();
  await assert.rejects(result, /Await each SELECT/);
  s.check(select("SELECT 1"), "ROLLBACK");
});

test("refuses driver configuration, callbacks and truncated text", async () => {
  for (const args of [[{ text: "SELECT 1" }], ["SELECT 1", () => {}], ["SELECT 1\0"]]) {
    const s = session();
    await assert.rejects(s.run(db => db.query(...args)), TypeError);
    s.check("ROLLBACK");
  }
});

test("rejects a non-SELECT reply or broken transaction even if the report catches it", async () => {
  for (const command of ["SET", "SELECT"]) {
    const s = session((q, client) => {
      if (!q.text) return;
      if (command === "SELECT") client.state = "E";
      return { command, rows: [] };
    });
    const sql = command === "SET" ? "SET LOCAL statement_timeout = 0" : "SELECT 1";
    await assert.rejects(s.run(db => db.query(sql).catch(() => "incomplete")));
    s.check(select(sql), "ROLLBACK");
  }
});

test("a COMMIT reply must confirm both the command and idle state", async () => {
  for (const command of ["ROLLBACK", "COMMIT"]) {
    const s = session((q, client) => {
      if (q !== "COMMIT") return;
      if (command === "COMMIT") client.state = "T";
      return { command };
    });
    await assert.rejects(s.run(() => "incomplete"));
    s.check("COMMIT", ...(command === "COMMIT" ? ["ROLLBACK"] : []));
  }
});

test("a failed setup never runs the report, even if rollback also fails", async () => {
  const failure = new Error("cannot set limit");
  const s = session(q => {
    if (q === setup[2]) throw failure;
    if (q === "ROLLBACK") throw new Error("rollback failed");
  });
  await assert.rejects(s.run(() => assert.fail("should not build")), failure);
  s.check("ROLLBACK");
});

test("a calculation failure rolls back and revokes the query handle", async () => {
  const s = session();
  let db;
  const failure = new Error("calculation failed");
  await assert.rejects(s.run(handle => { db = handle; throw failure; }), failure);
  await assert.rejects(db.query("SELECT 1"));
  s.check("ROLLBACK");
});

test("an idle client error during calculation invalidates the result", async () => {
  const s = session();
  await assert.rejects(s.run(() => {
    s.client.emit("error", new Error("disconnected"));
    return "incomplete";
  }), /transaction state/);
  s.check();
});
