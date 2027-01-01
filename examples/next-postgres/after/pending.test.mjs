import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { setImmediate } from "node:timers/promises";
import { buildReport } from "../../postgres-worker/report.mts";
import { workOne } from "../../postgres-worker/queue.mjs";
import { handleReportRequest } from "../../postgres-worker/route.mjs";
import { recordPending } from "./pending.ts";

const origin = "https://app.example";

// The first mount also checks the default argument.
for (const [reports, mount] of [["/reports", undefined], ["/api/reports", "/api/reports"]]) {
  const confirm = reports + "/requests/confirm";

  function reply(after, record, { method = "POST", path = reports, status = 202 } = {}) {
    const request = new Request(origin + path, { method, body: method === "POST" ? "{}" : undefined });
    const response = Response.json({ status: "pending" }, { status });
    assert.equal(recordPending(request, response, after, record, mount), response);
    assert.equal(request.bodyUsed, false);
    assert.equal(response.bodyUsed, false);
  }

  test(`${reports} defers one fixed event`, async () => {
    const callbacks = [];
    const events = [];
    reply(callback => callbacks.push(callback), (...args) => events.push(args));
    assert.equal(callbacks.length, 1);
    assert.deepEqual(events, []);
    await callbacks[0]();
    assert.deepEqual(events, [["report_submission_pending"]]);
  });

  test(`${reports} ignores confirmations, other paths and other statuses`, () => {
    let scheduled = 0;
    const other = reports === "/reports" ? "/api/reports" : "/reports";
    for (const change of [
      { method: "GET" }, { method: "GET", path: reports + "/one" },
      { path: confirm }, { path: reports + "/" }, { path: reports + "/one" }, { path: other },
      ...[200, 400, 401, 409, 503].map(status => ({ status })),
    ]) {
      reply(() => { scheduled++; }, () => {}, change);
      assert.equal(scheduled, 0, JSON.stringify(change));
    }
  });

  test(`${reports} survives scheduling and recording failures`, async () => {
    const fail = () => { throw new Error("test failure"); };
    reply(fail, () => {});
    for (const record of [fail, async () => fail()]) {
      let finished;
      reply(callback => { finished = callback(); }, record);
      assert.equal(await finished, undefined);
      await setImmediate(); // Let any unhandled rejection fail this test.
    }
  });
}

// Call explicitly with a disposable, seeded database and no other worker.
// The test runner never opens a connection or reads a database URL.
export async function exercisePending(pool) {
  for (const reports of ["/reports", "/api/reports"]) {
    const confirm = reports + "/requests/confirm";
    const owner = "demo-alice";
    const id = "after-" + randomUUID();
    let scheduled = 0;
    const send = async path => {
      const request = new Request(origin + path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, input: { month: "2026-11" } }),
      });
      const response = await handleReportRequest(request, owner, pool, reports);
      // Count the callback, then drop it without running it.
      return recordPending(request, response, () => { scheduled++; }, () => {}, reports);
    };

    await send(reports); // Drop the receipt too.
    assert.equal(scheduled, 1);

    const pending = await send(confirm);
    assert.equal(pending.status, 202);
    assert.equal(pending.headers.get("location"), reports + "/" + id);
    assert.deepEqual(await pending.json(), { status: "pending" });

    let worked;
    const completed = await workOne(pool, (input, key) => {
      worked = key;
      return buildReport(pool, input, key);
    });
    assert.deepEqual(worked, { owner, id });
    assert.equal(completed.status, "succeeded");

    const done = await send(confirm);
    assert.equal(done.status, 200);
    assert.equal(done.headers.get("location"), reports + "/" + id);
    const { status, result } = await done.json();
    assert.equal(status, "succeeded");
    assert.equal(result.month, "2026-11");
    assert.equal(result.ordersChecked, 5);
    assert.equal(scheduled, 1); // Neither confirmation scheduled an event.
  }
}
