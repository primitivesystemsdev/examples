import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

test("GetTask reads the same approved forecast across restarts", async t => {
  const app = mkdtempSync(join(tmpdir(), "a2a-forecast-"));
  t.after(() => rmSync(app, { recursive: true, force: true }));
  for (const file of ["client.mjs", "task.mts"]) copyFileSync(new URL(file, import.meta.url), join(app, file));
  const run = (cwd, args, input) => execFileSync(process.execPath, args, { cwd, encoding: "utf8", input });
  run(app, [join(import.meta.dirname, "../first-worker.mjs"), "--init", "--forecast"]);
  const worker = join(app, "forecast-worker");
  const queue = join(worker, "first-job/requests.sqlite");
  const input = readFileSync(join(worker, "sample.json"));
  const approval = { viewer: "A", owner: "A", taskId: "forecast-1", contextId: "restock-1", key: "route-demo-1", input };
  const { forecastTask } = await import(pathToFileURL(join(app, "task.mts")).href);
  const get = async (lookup, id = approval.taskId, method = "GET") => {
    const response = await forecastTask(lookup)(new Request("https://example.invalid/tasks/" + id, {
      method, headers: { "A2A-Version": "1.0" },
    }));
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    return response;
  };
  const read = () => JSON.parse(run(app, ["client.mjs"]));
  const approved = async () => approval;
  assert.equal((await get(approved)).status, 503);
  assert.equal((await get(approved, approval.taskId, "POST")).status, 405);
  for (const query of ["?historyLength=0.5", "?historyLength=0&historyLength=1", "?key=other"]) {
    assert.equal((await get(approved, approval.taskId + query)).status, 400);
  }
  assert.equal(existsSync(queue), false);

  run(worker, ["route-demo.mjs", "save"]); // Discard the HTTP reply.
  const ref = { id: approval.taskId, contextId: approval.contextId };
  assert.deepEqual(read(), { ...ref, status: { state: "TASK_STATE_SUBMITTED" } });
  run(worker, ["first-job/worker.mjs", "work-checked", approval.key], input);
  const before = readFileSync(queue);
  assert.deepEqual(read(), {
    ...ref, status: { state: "TASK_STATE_COMPLETED" },
    artifacts: [{ artifactId: "stockout", parts: [{ data: { stockoutPercent: 6.23 }, mediaType: "application/json" }] }],
  });
  assert.equal((await get(approved, "other")).status, 404);
  assert.equal((await get(async () => ({ ...approval, viewer: "B" }))).status, 404);
  const changed = Buffer.concat([input, Buffer.from(" ")]);
  assert.equal((await get(async () => ({ ...approval, input: changed }))).status, 503);
  for (const change of [null, { viewer: "B", owner: "B" }, { contextId: "other" }, { input: changed }]) {
    let reads = 0;
    const reply = await get(async () => ++reads === 1 ? approval : change && { ...approval, ...change });
    assert.equal(reads, 2);
    assert.equal(reply.status, 404);
    assert.deepEqual(await reply.json(), { error: { code: 404, message: "Task not found." } });
  }
  assert.deepEqual(readFileSync(queue), before);
});
