import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { reportMethods } from "../express-provider.mjs";
import { exportPosts } from "../posts.mjs";
import {
  gridReceipt, postsDatasource, readSavedExport, requestGridExport,
} from "./infinite.mjs";

const month = "2026-11";
const datasource = postsDatasource(month);
const block = {
  startRow: 0, endRow: 5, sortModel: [{ colId: "id", sort: "desc" }], filterModel: {},
  context: undefined,
};

function readBlock(overrides) {
  const replies = [];
  datasource.getRows({
    ...block,
    ...overrides,
    successCallback: (...args) => { replies.push(["success", ...args]); },
    failCallback: (...args) => { replies.push(["fail", ...args]); },
  });
  return replies;
}

function scroll(sort) {
  const rows = [];
  for (let startRow = 0; startRow < 1001; startRow += 5) {
    const replies = readBlock({
      startRow, endRow: startRow + 5, sortModel: [{ colId: "id", sort }],
    });
    assert.equal(replies.length, 1);
    const [kind, blockRows, total] = replies[0];
    assert.equal(kind, "success");
    assert.equal(total, 1001);
    assert.equal(blockRows.length, startRow === 1000 ? 1 : 5);
    rows.push(...blockRows);
  }
  return rows;
}

function toCsv(rows) {
  return ["id,title,month", ...rows.map(row => `${row.id},${row.title},${row.month}`)].join("\r\n");
}

// Only state getters exist, so reading rows from the grid would fail.
function gridWith({ id = {}, title = {}, filtered = false } = {}) {
  const idle = { hide: false, sort: null, rowGroup: false, pivot: false, aggFunc: null };
  return {
    getColumnState: () => [
      { ...idle, colId: "id", sort: "desc", sortIndex: 0, ...id },
      { ...idle, colId: "title", ...title },
    ],
    isAnyFilterPresent: () => filtered,
  };
}

test("reads every record in both directions", () => {
  for (const sort of ["asc", "desc"]) {
    assert.equal(toCsv(scroll(sort)), exportPosts({ month, order: sort.toUpperCase() }));
  }
});

const badBlocks = {
  "coerced start": { startRow: null },
  "invalid filter model": { filterModel: false },
  "no sort": { sortModel: [] },
  "missing sort model": { sortModel: undefined },
  "other column": { sortModel: [{ colId: "title", sort: "asc" }] },
  "two sorts": { sortModel: [{ colId: "id", sort: "asc" }, { colId: "title", sort: "asc" }] },
  "missing direction": { sortModel: [{ colId: "id" }] },
  "absolute sort": { sortModel: [{ colId: "id", sort: "asc", type: "absolute" }] },
  "extra sort state": { sortModel: [{ colId: "id", sort: "asc", nulls: "first" }] },
  "filter": { filterModel: { title: { filterType: "text", type: "contains", filter: "1" } } },
  "grouping": { rowGroupCols: [{ id: "month" }] },
  "other block size": { endRow: 10 },
  "misaligned block": { startRow: 2, endRow: 7 },
  "negative block": { startRow: -5, endRow: 0 },
  "block past the end": { startRow: 1005, endRow: 1010 },
};

test("fails unsupported blocks exactly once", () => {
  for (const [name, overrides] of Object.entries(badBlocks)) {
    assert.deepEqual(readBlock(overrides), [["fail"]], name);
  }
});

test("does not call a second callback when one throws", () => {
  for (const [expected, sortModel] of [["success", block.sortModel], ["fail", []]]) {
    const calls = [];
    const callback = name => () => {
      calls.push(name);
      throw new Error("Grid destroyed");
    };
    assert.throws(() => datasource.getRows({
      ...block, sortModel, successCallback: callback("success"), failCallback: callback("fail"),
    }), /Grid destroyed/);
    assert.deepEqual(calls, [expected]);
  }
});

const badGrids = {
  "no sort": { id: { sort: null } },
  "other sort": { id: { sort: null }, title: { sort: "asc" } },
  "two sorts": { title: { sort: "asc", sortIndex: 1 } },
  "absolute sort": { id: { sortType: "absolute" } },
  "filter": { filtered: true },
  "unknown filter state": { filtered: null },
  "row group": { title: { rowGroup: true } },
  "pivot": { title: { pivot: true } },
  "aggregate": { title: { aggFunc: "count" } },
};

test("rejects unsupported grid state before saving or sending", async () => {
  for (const [name, overrides] of Object.entries(badGrids)) {
    const effects = [];
    const provider = reportMethods(async () => { effects.push("send"); }, () => "view-1");
    await assert.rejects(
      requestGridExport(month, gridWith(overrides), provider, () => { effects.push("save"); }),
      /^Error: (Sort by ID only|Clear filters)/,
      name,
    );
    assert.deepEqual(effects, [], name);
  }
});

test("does not send when the ID cannot be saved", async () => {
  let sent = 0;
  const provider = reportMethods(async () => { sent++; }, () => "view-1");
  await assert.rejects(
    requestGridExport(month, gridWith(), provider, async () => { throw new Error("Storage full"); }),
    /Storage full/,
  );
  assert.equal(sent, 0);
});

test("after a lost save, a different sort still recovers the original export", async t => {
  const root = mkdtempSync(join(tmpdir(), "grid-posts-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const name of ["route.mjs", "posts.mjs"]) {
    copyFileSync(new URL("../" + name, import.meta.url), join(root, name));
  }
  const run = (args, input) => execFileSync(process.execPath, args, { cwd: root, encoding: "utf8", input });
  const cli = fileURLToPath(new URL("../../first-worker.mjs", import.meta.url));
  run([cli, "--init", "--from", "./posts.mjs#exportPosts"]);
  const { exportHandler } = await import(pathToFileURL(join(root, "route.mjs")));
  let owner = "demo", view = "one", saved;
  const route = exportHandler(() => owner);
  const calls = [];
  const open = () => reportMethods(async (path, init) => {
    assert.equal(path, "/reports/exports/" + saved);
    assert.equal(init.headers["X-Report-View"], view);
    const reply = await route(new Request("https://app.invalid" + path.slice("/reports".length), init));
    calls.push(init.method);
    if (calls.length <= 2) {
      assert.equal(reply.status, 202);
      throw new Error("Reply lost");
    }
    return reply;
  }, () => view);

  const original = open();
  const live = { sort: "desc" };
  const grid = gridWith({ id: live });
  await assert.rejects(requestGridExport(month, grid, original, id => {
    assert.deepEqual(calls, []);
    saved = id;
    live.sort = "asc";
  }), /Reply lost/);
  assert.equal(saved, "posts-2026-11-DESC");
  assert.equal(gridReceipt(month, grid).id, "posts-2026-11-ASC");
  assert.deepEqual(calls, ["POST", "GET"]);

  owner = "other";
  view = "two";
  await assert.rejects(readSavedExport(saved, original), /Account changed/);
  await assert.rejects(readSavedExport(saved, open()), /unconfirmed/);
  const worker = "first-job/worker.mjs";
  const answer = run([worker, "work-checked", "published-v1.demo.2026-11.DESC"],
    JSON.stringify({ month, order: "DESC" }));
  assert.equal(JSON.parse(answer).status, "succeeded");
  await assert.rejects(readSavedExport(saved, open()), /unconfirmed/);
  owner = "demo";
  view = "three";
  const { job, sort } = await readSavedExport(saved, open());
  assert.equal(sort, "desc");
  assert.equal(job.status, "succeeded");
  assert.equal(job.csv, toCsv(scroll("desc")));
  assert.deepEqual(calls, ["POST", "GET", "GET", "GET", "GET"]);
  assert.deepEqual(JSON.parse(run([worker, "summary"])), { pending: 0, completed: 1 });
});
