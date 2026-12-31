import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { postReportsProvider, receipt } from "./provider.mjs";

const month = { field: "month", operator: "eq", value: "2026-11" };
const published = { field: "published", operator: "eq", value: true };
const filters = [published, month];
const sorters = [{ field: "id", order: "desc" }];
const pagination = { mode: "server", currentPage: 4, pageSize: 5 };
const list = { resource: "published-posts", filters, sorters, pagination };
const resource = "post-exports";

test("Refine pages start at one. Only exact filters and one ID sort can start a job", async () => {
  let calls = 0;
  const provider = postReportsProvider(() => { calls++; }, () => "a");
  const asc = [{ field: "id", order: "asc" }];
  const other = { filters: [{ ...month, value: "2026-10" }, published], sorters: asc };
  assert.equal(receipt(other), "posts-2026-10-ASC");
  const last = await provider.getList({ ...list, ...other, pagination: { ...pagination, currentPage: 201 } });
  assert.deepEqual(last, { data: [{ id: 1001, title: "Post 1001", month: "2026-10" }], total: 1001 });
  for (const change of [
    { filters: [published, { ...month, operator: "ne" }] },
    { filters: [published, { operator: "or", value: [month] }] },
    { filters: [month, month] }, { filters: [...filters, published] },
    { filters: [month, { ...published, value: false }] },
    { sorters: [...asc, ...sorters] }, { sorters: [{ field: "title", order: "desc" }] },
  ]) {
    await assert.rejects(provider.getList({ ...list, ...change }));
    await assert.rejects(provider.create({ resource, variables: { filters, sorters, ...change } }));
  }
  await assert.rejects(provider.getList({ ...list, pagination: { ...pagination, currentPage: 0 } }));
  await assert.rejects(provider.getOne({ resource, id: "bad" }));
  assert.equal(calls, 0);
});

test("create returns the ID and a late reply cannot cross views", async () => {
  let view = "initial";
  const id = receipt(list);
  const provider = postReportsProvider(async (_, { method }) => {
    if (method === "GET") view = "other";
    return Response.json({ status: "pending" }, { status: 202 });
  }, () => view);
  assert.deepEqual(await provider.create({ resource, variables: { filters, sorters } }), { data: { id } });
  await assert.rejects(provider.getOne({ resource, id }), /Account changed/);
});

test("lose both replies, reopen by ID, and read all rows after a separate worker runs", async t => {
  const root = mkdtempSync(join(tmpdir(), "refine-posts-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const name of ["route.mjs", "posts.mjs"]) {
    copyFileSync(new URL("../" + name, import.meta.url), join(root, name));
  }
  const run = (args, input) => execFileSync(process.execPath, args, { cwd: root, encoding: "utf8", input });
  const cli = fileURLToPath(new URL("../../first-worker.mjs", import.meta.url));
  run([cli, "--init", "--from", "./posts.mjs#exportPosts"]);
  const { exportHandler } = await import(pathToFileURL(join(root, "route.mjs")));
  let account = "demo", view = "first";
  const route = exportHandler(() => account);
  const calls = [];
  const id = receipt(list);
  assert.equal(id, "posts-2026-11-DESC");
  const open = () => postReportsProvider(async (path, init) => {
    assert.equal(path, "/reports/exports/" + id);
    assert.equal(init.headers["X-Report-View"], view);
    assert.equal(init.credentials, "same-origin");
    const reply = await route(new Request("https://app.invalid" + path.slice("/reports".length), init));
    calls.push(init.method);
    if (calls.length <= 2) {
      assert.equal(reply.status, 202);
      throw new Error("Dropped response");
    }
    return reply;
  }, () => view);
  const first = open();
  const page = await first.getList(list);
  assert.deepEqual(page.data.map(row => row.id), [986, 985, 984, 983, 982]);
  assert.deepEqual(calls, []);
  await assert.rejects(first.create({ resource, variables: { filters, sorters } }), /Dropped/);
  assert.deepEqual(calls, ["POST", "GET"]);
  account = "other";
  view = "second";
  await assert.rejects(first.getOne({ resource, id }), /Account changed/);
  await assert.rejects(open().getOne({ resource, id }), /unconfirmed/);
  account = "demo";
  view = "third";
  const restored = open();
  await restored.getList({ ...list, sorters: [{ field: "id", order: "asc" }] });
  assert.deepEqual(await restored.getOne({ resource, id }), { data: { id, status: "pending" } });
  const worker = "first-job/worker.mjs";
  const result = run([worker, "work-checked", "published-v1.demo.2026-11.DESC"],
    JSON.stringify({ month: "2026-11", order: "DESC" }));
  assert.equal(JSON.parse(result).status, "succeeded");
  const { data } = await restored.getOne({ resource, id });
  assert.equal(data.status, "succeeded");
  const rows = data.csv.split("\r\n");
  assert.equal(rows.length, 1002);
  assert.equal(rows[0], "id,title,month");
  for (let i = 1; i <= 1001; i++) {
    const key = 1002 - i;
    assert.equal(rows[i], [key, "Post " + key, "2026-11"].join(","));
  }
  account = null;
  await assert.rejects(restored.getOne({ resource, id }), /unconfirmed/);
  assert.equal(calls.filter(method => method === "POST").length, 1);
  assert.deepEqual(JSON.parse(run([worker, "summary"])), { pending: 0, completed: 1 });
});
