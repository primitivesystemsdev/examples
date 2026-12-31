// Browser code for the AG Grid Community Infinite Row Model.
import { pageSize, postsPage, reopen, rowCount } from "../mui/report.mjs";

function idSort(items) {
  if (!Array.isArray(items) || items.length !== 1) throw new Error("Sort by ID only.");
  const { colId, sort, type, ...extra } = items[0];
  if (colId !== "id" || !["asc", "desc"].includes(sort) ||
      (type ?? "default") !== "default" || Object.keys(extra).length) {
    throw new Error("Sort by ID only.");
  }
  return [{ field: "id", sort }];
}

// Scrolling only reads. The datasource has no provider, so it cannot start an export.
export function postsDatasource(month) {
  function readBlock({
    startRow, endRow, sortModel, filterModel,
    successCallback, failCallback, context, api, ...extra
  }) {
    if (!Number.isSafeInteger(startRow) || endRow !== startRow + pageSize ||
        (filterModel != null && (typeof filterModel !== "object" || Array.isArray(filterModel) ||
          Object.keys(filterModel).length)) ||
        Object.keys(extra).length) {
      throw new Error("Use unfiltered five-row blocks.");
    }
    const paginationModel = { page: startRow / pageSize, pageSize };
    return postsPage({ month, sortModel: idSort(sortModel), paginationModel }).rows;
  }
  return {
    getRows(request) {
      let rows;
      try {
        rows = readBlock(request);
      } catch {
        request.failCallback();
        return;
      }
      // Stay outside the try so a throwing callback cannot trigger a second one.
      request.successCallback(rows, rowCount);
    },
  };
}

// Read the live grid state without sending anything. The same state gives the same receipt.
export function gridReceipt(month, api) {
  const columns = api.getColumnState();
  if (!Array.isArray(columns) || api.isAnyFilterPresent() !== false ||
      columns.some(({ rowGroup, pivot, aggFunc }) => rowGroup || pivot || aggFunc)) {
    throw new Error("Clear filters, groups, pivots and aggregates before saving.");
  }
  const sorted = columns.filter(({ sort }) => sort)
    .map(({ colId, sort, sortType }) => ({ colId, sort, type: sortType }));
  const { id, params } = postsPage({
    month, sortModel: idSort(sorted), paginationModel: { page: 0, pageSize },
  });
  return { id, params };
}

// Call from an explicit user action. The ID must be saved before the POST.
export async function requestGridExport(month, api, provider, saveId) {
  const { id, params } = gridReceipt(month, api);
  await saveId(id);
  return provider.requestExport("posts", params);
}

// Pass a reportMethods provider for the signed-in view that requested the export.
export async function readSavedExport(id, provider) {
  const { month, sortModel } = reopen(id);
  return { id, month, sort: sortModel[0].sort, job: await provider.getExport(id) };
}
