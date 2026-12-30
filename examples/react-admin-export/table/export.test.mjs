import assert from "node:assert/strict";
import test from "node:test";
import { reportMethods } from "../express-provider.mjs";
import { exportPosts } from "../posts.mjs";
import { requestTableExport, tableExport } from "./export.mjs";

const published = { id: "published", value: true };
const november = { id: "month", value: "2026-11" };

// Only getState() exists, so reading rows from the table would fail.
function tableWith(overrides) {
  const state = {
    columnFilters: [november, published],
    globalFilter: undefined,
    grouping: [],
    pagination: { pageIndex: 0, pageSize: 10 },
    sorting: [{ id: "id", desc: true }],
    ...overrides,
  };
  return { getState: () => state };
}

test("maps supported table state to the provider ID", () => {
  for (const month of ["2026-10", "2026-11"]) {
    for (const [desc, order] of [[false, "ASC"], [true, "DESC"]]) {
      const { id, params } = tableExport(tableWith({
        columnFilters: [published, { id: "month", value: month }],
        sorting: [{ id: "id", desc }],
      }));
      assert.equal(id, `posts-${month}-${order}`);
      assert.deepEqual(params, {
        filter: { published: true, month },
        sort: { field: "id", order },
      });
    }
  }
});

test("ignores the page and an empty search", () => {
  for (const globalFilter of ["", null, undefined]) {
    const pagination = { pageIndex: 7, pageSize: 5 };
    assert.equal(tableExport(tableWith({ globalFilter, pagination })).id, "posts-2026-11-DESC");
  }
});

const unsupported = {
  "no filters": { columnFilters: [] },
  "missing published": { columnFilters: [november] },
  "missing month": { columnFilters: [published] },
  "extra filter": { columnFilters: [november, published, { id: "title", value: "Post" }] },
  "duplicate month": { columnFilters: [{ id: "month", value: "2026-10" }, november, published] },
  "other month": { columnFilters: [{ id: "month", value: "2026-12" }, published] },
  "month array": { columnFilters: [{ id: "month", value: ["2026-11"] }, published] },
  "string published": { columnFilters: [november, { id: "published", value: "true" }] },
  "unpublished": { columnFilters: [november, { id: "published", value: false }] },
  "search": { globalFilter: "Post 1" },
  "grouping": { grouping: ["month"] },
  "no sort": { sorting: [] },
  "other sort": { sorting: [{ id: "title", desc: false }] },
  "two sorts": { sorting: [{ id: "id", desc: true }, { id: "title", desc: false }] },
  "missing direction": { sorting: [{ id: "id" }] },
};

for (const [name, overrides] of Object.entries(unsupported)) {
  test(`rejects ${name} before saving or sending`, async () => {
    const effects = [];
    const provider = reportMethods(async () => { effects.push("send"); }, () => "view-1");
    await assert.rejects(
      requestTableExport(tableWith(overrides), provider, () => { effects.push("save"); }),
      /^Error: (Use only month|Choose published)/,
    );
    assert.deepEqual(effects, []);
  });
}

test("does not send when the ID cannot be saved", async () => {
  let sent = 0;
  const provider = reportMethods(async () => { sent++; }, () => "view-1");
  await assert.rejects(
    requestTableExport(tableWith(), provider, () => { throw new Error("Storage full"); }),
    /Storage full/,
  );
  assert.equal(sent, 0);
});

test("checks the saved ID from a new session with GET only", async () => {
  const calls = [];
  const reports = new Map();
  let dropReplies = true;

  // Test transport for the documented response contract.
  async function send(path, init) {
    calls.push({ path, ...init });
    const id = path.split("/").at(-1);
    if (init.method === "POST") reports.set(id, { status: "pending" });
    if (dropReplies) throw new TypeError("Reply lost");
    const report = reports.get(id);
    return Response.json(report, { status: report.status === "pending" ? 202 : 200 });
  }

  let savedId;
  const firstPage = reportMethods(send, () => "view-1");
  await assert.rejects(
    requestTableExport(tableWith(), firstPage, id => { savedId = id; }),
    /Reply lost/,
  );
  assert.equal(savedId, "posts-2026-11-DESC");

  // The first page is gone. Only savedId carries over to the new session.
  dropReplies = false;
  const reopened = reportMethods(send, () => "view-2");
  assert.deepEqual(await reopened.getExport(savedId), { status: "pending" });

  reports.set(savedId, {
    status: "succeeded",
    result: exportPosts({ month: "2026-11", order: "DESC" }),
  });
  const { csv } = await reopened.getExport(savedId);
  const ids = csv.split("\r\n").slice(1).map(row => Number(row.split(",")[0]));
  assert.deepEqual(ids, Array.from({ length: 1001 }, (_, index) => 1001 - index));

  assert.deepEqual(calls.map(call => [call.method, call.headers["X-Report-View"]]), [
    ["POST", "view-1"],
    ["GET", "view-1"], // The provider's one automatic check.
    ["GET", "view-2"],
    ["GET", "view-2"],
  ]);
  for (const call of calls) {
    assert.equal(call.path, `/reports/exports/${savedId}`);
    assert.equal(call.body, undefined);
  }
});
