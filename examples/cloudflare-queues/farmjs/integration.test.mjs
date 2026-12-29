import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { requeue } from "../producer.mjs";
import worker from "../worker.mjs";
import { inventoryJobs } from "./integration.ts";

// Only the registration boundary is simulated. Never import Farm.js, open a
// network connection or execute the app's task callback in these checks.
class RuntimeError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}
const identity = (value) => value;
const farm = {
  JobsRuntimeError: RuntimeError,
  jobs: identity, defineJobsRuntime: identity, defineTasks: identity, task: identity,
};

function setup(t) {
  const sql = new DatabaseSync(":memory:");
  t.after(() => sql.close());
  sql.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
  const DB = {
    prepare(text) {
      return {
        bind(...args) {
          return {
            async run() { return { meta: { changes: sql.prepare(text).run(...args).changes } }; },
            async first() {
              const row = sql.prepare(text).get(...args);
              return row ? { ...row } : null;
            },
          };
        },
      };
    },
  };
  const pending = [];
  const state = {
    revision: Object.freeze({ id: "a".repeat(32), owner: "shop", stock: 300 }),
    sends: 0, lookups: 0, bindings: 0, mode: "send",
  };
  const env = {
    DB,
    REPORTS: {
      async send(body) {
        state.sends++;
        if (state.mode !== "lost") pending.push(structuredClone(body));
        if (state.mode !== "send") throw Error("simulated receipt loss");
      },
    },
  };
  const app = inventoryJobs(farm, async () => {
    state.bindings++;
    if (state.mode === "unavailable") throw Error("private binding details");
    return env;
  }, async (id) => {
    state.lookups++;
    return state.revision?.id === id ? state.revision : null;
  });
  assert.equal(state.lookups, 0);
  assert.equal(app.authorize, undefined);
  const runtime = app.runtime.create();
  const task = { key: "inventory", id: app.tasks.inventory.id };
  runtime.validateTask(task);
  assert.equal(state.bindings, 0);
  const { id } = state.revision;
  const trigger = () => runtime.trigger(task, { id });
  const status = () => runtime.status(task, id);
  const deliver = async () => {
    const body = pending.shift();
    assert.deepEqual(body, { id });
    const outcomes = [];
    const message = { body, ack: () => outcomes.push("ack"), retry: () => outcomes.push("retry") };
    await worker.queue({ messages: [message] }, env);
    assert.deepEqual(outcomes, ["ack"]);
  };
  return { env, id, pending, sql, state, runtime, task, trigger, status, deliver };
}

test("a lost reply still finishes under the original handle with one result", async (t) => {
  const h = setup(t);
  h.state.mode = "accepted-then-threw";
  await assert.rejects(h.trigger(), { status: 503 });
  assert.deepEqual(await h.status(), { status: "waiting" });
  h.state.mode = "send";
  assert.deepEqual(await h.trigger(), { handleId: h.id });
  assert.equal(h.state.sends, 1);
  for (let n = 0; n < 4; n++) await h.deliver();
  assert.equal(h.pending.length, 0);
  assert.deepEqual(await h.status(), {
    status: "completed",
    output: { stock: 300, trials: 100000, stockouts: 49415, totalShortfall: 1319085 },
  });
  h.state.revision = null;
  await assert.rejects(h.status(), { status: 404 });
  assert.equal(h.state.sends, 4);
});

test("an unsent message stays waiting until an explicit operator requeue", async (t) => {
  const h = setup(t);
  h.state.mode = "lost";
  await assert.rejects(h.trigger(), { status: 503 });
  for (let n = 0; n < 2; n++) assert.deepEqual(await h.status(), { status: "waiting" });
  assert.equal(h.pending.length, 0);
  assert.equal(h.state.sends, 1);
  h.state.mode = "send";
  assert.equal(await requeue(h.env, h.state.revision), true);
  await h.deliver();
  assert.equal(h.sql.prepare("SELECT trials FROM reports").get().trials, 25000);
  assert.deepEqual(await h.status(), { status: "waiting" });
});

test("two launches share one handle, and status checks the current authorization", async (t) => {
  const h = setup(t);
  const pair = await Promise.all([h.trigger(), h.trigger()]);
  assert.deepEqual(pair, [{ handleId: h.id }, { handleId: h.id }]);
  const original = h.state.revision;
  for (const bad of [{ owner: "other" }, { stock: 301 }]) {
    h.state.revision = { ...original, ...bad };
    await assert.rejects(h.status(), { status: 404 });
  }
  h.state.revision = original;
  h.sql.exec("UPDATE reports SET phase='revoked'");
  await assert.rejects(h.status(), { status: 404 });
  await assert.rejects(h.trigger(), { status: 404 });
  assert.equal(h.state.sends, 1);
});

test("reject the wrong task, untrusted fields and hosted rows", async (t) => {
  const h = setup(t);
  assert.throws(() => h.runtime.validateTask({ ...h.task, key: "other" }));
  await assert.rejects(h.runtime.trigger(h.task, { id: h.id, owner: "other" }), { status: 400 });
  await assert.rejects(h.runtime.status(h.task, "bad"), { status: 404 });
  assert.equal(h.state.lookups, 0);
  h.sql.prepare(`INSERT INTO reports(id,owner,stock,workspace,project,version,approved_until)
    VALUES(?, 'shop', 300, 'ws', 'project', 'v', 1)`).run(h.id);
  await assert.rejects(h.status(), { status: 404 });
  await assert.rejects(h.trigger(), { status: 503 });
  assert.equal(h.state.sends, 0);
});

test("a binding failure does not dispatch or disclose implementation details", async (t) => {
  const h = setup(t);
  h.state.mode = "unavailable";
  await assert.rejects(h.trigger(), { status: 503, message: /Report check unavailable/ });
  await assert.rejects(h.status(), { status: 503, message: /Report check unavailable/ });
  assert.equal(h.state.sends, 0);
  h.state.revision = null;
  await assert.rejects(h.status(), { status: 404 });
  assert.equal(h.state.bindings, 2);
});
