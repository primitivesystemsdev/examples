// A named Refine provider for the frozen posts example only.
import { reportMethods } from "../express-provider.mjs";
import { pageSize, postsPage, rowCount } from "../mui/report.mjs";

function unsupported() {
  throw new Error("Use one published month, ordered by ID, with five posts per page.");
}

function page({ filters, sorters }, currentPage = 1) {
  if (!Array.isArray(filters) || filters.length !== 2 ||
      !Array.isArray(sorters) || sorters.length !== 1 ||
      !Number.isSafeInteger(currentPage) || currentPage < 1) unsupported();

  const month = filters.find(f => f?.field === "month");
  const published = filters.find(f => f?.field === "published");
  const [sort] = sorters;
  if (month?.operator !== "eq" || published?.operator !== "eq" || published.value !== true ||
      sort?.field !== "id") unsupported();
  return postsPage({
    month: month.value,
    sortModel: [{ field: sort.field, sort: sort.order }],
    paginationModel: { page: currentPage - 1, pageSize },
  });
}

export function receipt(query) {
  return page(query).id;
}

export function postReportsProvider(send, currentView) {
  const reports = reportMethods(send, currentView);
  return {
    getApiUrl: () => "/reports",
    update: unsupported,
    deleteOne: unsupported,
    async getList({ resource, pagination, filters, sorters }) {
      if (resource !== "published-posts" || pagination?.pageSize !== pageSize ||
          pagination.mode !== "server") unsupported();
      const { rows } = page({ filters, sorters }, pagination.currentPage);
      return { data: rows, total: rowCount };
    },
    async create({ resource, variables }) {
      if (resource !== "post-exports") unsupported();
      const { params } = page(variables);
      return { data: await reports.requestExport("posts", params) };
    },
    async getOne({ resource, id }) {
      if (resource !== "post-exports") unsupported();
      return { data: { id, ...await reports.getExport(id) } };
    },
  };
}
