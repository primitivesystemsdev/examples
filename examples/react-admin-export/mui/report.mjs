import { exportId } from "../provider.mjs";

export const rowCount = 1001;
export const pageSize = 5;

// Keep a receipt for the whole frozen month, independent of the visible page.
export function reopen(id) {
  const match = /^posts-(2026-1[01])-(ASC|DESC)$/.exec(id);
  if (!match) throw new Error("Check the saved export ID.");
  return {
    month: match[1],
    sortModel: [{ field: "id", sort: match[2].toLowerCase() }],
    paginationModel: { page: 0, pageSize },
  };
}

export function postsPage({ month, sortModel, paginationModel }) {
  const { page, pageSize: size } = paginationModel;
  if (size !== pageSize || !Number.isInteger(page) || page < 0 || page * size >= rowCount ||
      sortModel.length !== 1 || sortModel[0].field !== "id" ||
      !["asc", "desc"].includes(sortModel[0].sort)) {
    throw new Error("Use five rows per page and one ID sort.");
  }
  const params = {
    filter: { published: true, month },
    sort: { field: "id", order: sortModel[0].sort.toUpperCase() },
  };
  const id = exportId("posts", params);
  // Only stand in for the app's paged read. The worker uses posts.mjs independently.
  const start = page * size;
  const rows = Array.from({ length: Math.min(size, rowCount - start) }, (_, offset) => {
    const id = params.sort.order === "ASC" ? start + offset + 1 : rowCount - start - offset;
    return { id, title: `Post ${id}`, month };
  });
  return { id, params, rows };
}
