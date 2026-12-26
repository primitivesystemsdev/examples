import assert from "node:assert/strict";
import test from "node:test";
import { drizzle } from "drizzle-orm/postgres-js";
import { approveReport, confirmReport } from "./report.mts";

const alice = "demo-alice";
const original = { id: "november", month: "2026-11" };
const input = JSON.stringify({ month: original.month });

// Run Drizzle's real SQL builder and transaction callback. Script only the
// postgres.js responses, keeping transaction queries off the outer client.
function fixture({ loseReply = false, occupied = false } = {}) {
  const events = [];
  let approved = false;
  let job = occupied ? [input, "pending", null] : null;
  const client = {
    options: { parsers: {}, serializers: {} },
    async begin(run) {
      events.push("begin");
      let next = approved;
      let inserted;
      const tx = {
        unsafe(statement, args) {
          return { values() {
            if (statement.startsWith('update "ReportDraft"')) {
              events.push("update");
              assert.match(statement, /"owner" = \$2 .*"id" = \$3 .*"month" = \$4 .*"approved" = \$5/);
              const [value, owner, id, month, prior] = args;
              if (owner !== alice || id !== original.id || month !== original.month || prior !== approved) return [];
              next = value;
              return [[id]];
            }
            events.push("insert");
            assert.match(statement, /^insert into "primitive_reports"\."jobs" .*on conflict do nothing returning "status"$/);
            assert.deepEqual(args, [alice, original.id, input]);
            if (job) return [];
            inserted = [input, "pending", null];
            return [["pending"]];
          } };
        },
      };
      const reply = await run(tx).catch(error => {
        events.push("rollback");
        throw error;
      });
      events.push("commit");
      approved = next;
      job = inserted;
      if (loseReply) throw new Error("Lost commit reply");
      return reply;
    },
    unsafe(statement, args) {
      return { values() {
        events.push("read");
        assert.match(statement, /^select .*inner join "ReportDraft" on .*"owner" = .*"owner" and .*"id" = .*"id"/);
        assert.match(statement, /where .*"owner" = \$1 .*"id" = \$2 .*"month" = \$3 .*"approved" = \$4/);
        const [owner, id, month, required] = args;
        return owner === alice && id === original.id && month === original.month &&
          approved === required && job ? [job] : [];
      } };
    },
  };
  return {
    db: options => drizzle(client, options), events,
    finish(result, saved = input) { job = [saved, "succeeded", JSON.stringify(result)]; },
  };
}

test("a lost commit reply needs one read, even from a new app instance", async () => {
  const t = fixture({ loseReply: true });
  await assert.rejects(approveReport(t.db(), alice, original), /Lost commit reply/);
  assert.deepEqual(await confirmReport(t.db(), alice, original), { status: "pending" });
  assert.deepEqual(t.events, ["begin", "update", "insert", "commit", "read"]);
});

test("a pending job cannot approve an old draft", async () => {
  const t = fixture({ occupied: true });
  await assert.rejects(approveReport(t.db(), alice, original), /Job already exists/);
  assert.deepEqual(await confirmReport(t.db(), alice, original), { status: "missing" });
  assert.deepEqual(t.events, ["begin", "update", "insert", "rollback", "read"]);
});

test("only the owner's original approval exposes the finished answer", async () => {
  const t = fixture();
  const db = t.db();
  assert.deepEqual(await approveReport(db, alice, original), { status: "pending" });
  await assert.rejects(approveReport(db, alice, original), /No matching/);
  t.finish({ ordersChecked: 5 });
  assert.deepEqual(await confirmReport(db, "demo-bob", { ...original, owner: alice }), { status: "missing" });
  assert.deepEqual(await confirmReport(db, alice, { ...original, month: "2026-12" }), { status: "missing" });
  assert.deepEqual(await confirmReport(db, alice, original), { status: "succeeded", result: { ordersChecked: 5 } });
  t.finish({ ordersChecked: 6 }, '{"month":"2026-12"}');
  assert.deepEqual(await confirmReport(db, alice, original), { status: "conflict" });
  assert.equal(t.events.filter(e => e === "insert").length, 1);
});

test("a different owner or changed month never reaches the queue insert", async () => {
  const t = fixture();
  await assert.rejects(approveReport(t.db(), alice, { ...original, month: "2026-13" }), TypeError);
  assert.deepEqual(t.events, []);
  await assert.rejects(approveReport(t.db(), "demo-bob", { ...original, owner: alice }), /No matching/);
  await assert.rejects(approveReport(t.db(), alice, { ...original, month: "2026-12" }), /No matching/);
  assert.deepEqual(t.events, ["begin", "update", "rollback", "begin", "update", "rollback"]);
});

test("an app-wide cache cannot hide a separate worker's update", async () => {
  const t = fixture();
  await approveReport(t.db(), alice, original);
  t.finish({ ordersChecked: 5 });
  const cache = { strategy: () => "all", get: async () => [[input, "pending", null]] };
  const reply = await confirmReport(t.db({ cache }), alice, original);
  assert.deepEqual(reply, { status: "succeeded", result: { ordersChecked: 5 } });
  assert.equal(t.events.at(-1), "read");
});
