// One disposable queue. No HTTP listener, app account or existing queue.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { checkListExport, exportId, exportMethods } from "./provider.mjs";
import { postsPage, reopen } from "./mui/report.mjs";

const root = mkdtempSync(join(tmpdir(), "posts-export-"));
const cli = fileURLToPath(new URL("../first-worker.mjs", import.meta.url));
function run(...args) {
  return execFileSync(process.execPath, args, { cwd: root, encoding: "utf8" });
}

// Match the approved server record, including the exact JSON bytes from route.mjs.
function report(action, owner, month) {
  const key = `published-v1.${owner}.${month}.DESC`;
  const input = JSON.stringify({ month, order: "DESC" });
  return JSON.parse(execFileSync(process.execPath, ["first-job/worker.mjs", action, key], {
    cwd: root, encoding: "utf8", input,
  }));
}

try {
  for (const file of ["posts.mjs", "route.mjs"]) {
    copyFileSync(new URL(file, import.meta.url), join(root, file));
  }
  run(cli, "--init", "--from", "./posts.mjs#exportPosts");
  const october = report("request", "demo", "2026-10");
  const neighbor = report("request", "neighbor", "2026-11");
  const { exportHandler } = await import(pathToFileURL(join(root, "route.mjs")));
  const params = {
    filter: { month: "2026-11", published: true },
    sort: { field: "id", order: "DESC" },
  };
  const id = exportId("posts", params);
  // Community Data Grid supplies only the current page, sorted by ID.
  const grid = postsPage({
    month: "2026-11", sortModel: [{ field: "id", sort: "desc" }],
    paginationModel: { page: 3, pageSize: 5 },
  });
  assert.deepEqual(grid.params, params);
  assert.equal(grid.id, id);
  assert.deepEqual(grid.rows.map(row => row.id), [986, 985, 984, 983, 982]);
  assert.throws(() => postsPage({ ...reopen(id), sortModel: [{ field: "title", sort: "asc" }] }));
  assert.throws(() => reopen("posts-2026-11"));
  const route = exportHandler(() => "demo");
  const requests = [];
  let accepted = false;
  const client = exportMethods(async (path, init) => {
    requests.push(init.method);
    const response = await route(new Request("https://app.invalid" + path, init));
    if (init.method === "POST") {
      accepted = response.status === 202;
      throw new Error("Lost reply");
    }
    return response;
  });

  await assert.rejects(client.requestExport("posts", {
    ...params, filter: { ...params.filter, author: 17 },
  }));
  assert.deepEqual(requests, []);
  assert.deepEqual(await client.requestExport("posts", grid.params), { id });
  assert.equal(accepted, true);
  assert.deepEqual(requests, ["POST", "GET"]);

  // Reopen the list on a different page with no ID in component state.
  const reopenedRoute = exportHandler(() => "demo");
  const reopened = exportMethods(async (path, init) => {
    requests.push(init.method);
    assert.equal(init.method, "GET");
    return reopenedRoute(new Request("https://app.invalid" + path, init));
  });
  const restored = postsPage(reopen(id));
  assert.deepEqual(restored.params, params);
  assert.equal(restored.id, id);
  const list = { page: 3, perPage: 25, ...restored.params };
  const wrongSort = { ...list, sort: { field: "id", order: "ASC" } };
  await assert.rejects(checkListExport(reopened, "posts", wrongSort), /unconfirmed/);
  const pending = await checkListExport(reopened, "posts", list);
  assert.deepEqual(pending, { id, job: { status: "pending" } });
  const selected = report("work-checked", "demo", "2026-11");
  assert.equal(selected.id, "published-v1.demo.2026-11.DESC");
  assert.equal(selected.status, "succeeded");
  assert.deepEqual(JSON.parse(run("first-job/worker.mjs", "pending")), {
    ids: [october.id, neighbor.id], more: false,
  });
  // Once the toolbar has the ID, changing the sort must not switch reports.
  const { job: { status, csv } } = await checkListExport(reopened, "posts", wrongSort, pending.id);
  assert.equal(status, "succeeded");
  const lines = csv.split("\r\n");
  assert.equal(lines.length, 1002);
  assert.deepEqual(restored.rows.map(row => row.id), [1001, 1000, 999, 998, 997]);
  assert.deepEqual(lines.slice(1, 6), restored.rows.map(row => [row.id, row.title, row.month].join(",")));
  const last = postsPage({ ...reopen("posts-2026-10-ASC"), paginationModel: { page: 200, pageSize: 5 } });
  assert.deepEqual(last.rows, [{ id: 1001, title: "Post 1001", month: "2026-10" }]);
  assert.equal(lines[0], "id,title,month");
  for (let i = 1; i <= 1001; i++) {
    const id = 1002 - i;
    assert.equal(lines[i], `${id},Post ${id},2026-11`);
  }
  assert.deepEqual(requests, ["POST", "GET", "GET", "GET", "GET"]);

  const request = new Request(`https://app.invalid/exports/${id}`);
  assert.equal((await exportHandler(() => null)(request)).status, 404);
  assert.equal((await exportHandler(() => "other")(request)).status, 503);
  assert.deepEqual(JSON.parse(run("first-job/worker.mjs", "summary")), { pending: 2, completed: 1 });
  console.log("1 POST, 4 checks, 1 completed export. Recovered 1,001 rows after a lost reply.");
} finally {
  rmSync(root, { recursive: true, force: true });
}
