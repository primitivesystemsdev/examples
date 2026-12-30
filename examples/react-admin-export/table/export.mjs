// Browser code. Reads TanStack Table v8 state, never its rows or current page.
import { exportId } from "../provider.mjs";

export function tableExport(table) {
  const { columnFilters, globalFilter, grouping, sorting } = table.getState();
  // Count filters before building the object, which would hide duplicates.
  if (columnFilters?.length !== 2 || sorting?.length !== 1 ||
      typeof sorting[0].desc !== "boolean" || grouping?.length ||
      !["", null, undefined].includes(globalFilter)) {
    throw new Error("Use only month and published filters with one ID sort. Clear search and grouping.");
  }
  const [{ id: field, desc }] = sorting;
  const params = {
    filter: Object.fromEntries(columnFilters.map(({ id, value }) => [id, value])),
    sort: { field, order: desc ? "DESC" : "ASC" },
  };
  return { id: exportId("posts", params), params };
}

export async function requestTableExport(table, provider, saveId) {
  const { id, params } = tableExport(table);
  await saveId(id); // Save before the POST so a closed page can still be checked.
  await provider.requestExport("posts", params);
  return id;
}
