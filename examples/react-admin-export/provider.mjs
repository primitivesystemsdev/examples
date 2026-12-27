// Browser code. Merge these two methods into the app's existing data provider.
export function exportId(resource, { filter, sort }) {
  // Refuse an unsupported query instead of silently exporting different records.
  if (resource !== "posts" || !filter || Object.keys(filter).length !== 2 ||
      filter.published !== true || !["2026-10", "2026-11"].includes(filter.month) ||
      sort?.field !== "id" || !["ASC", "DESC"].includes(sort.order)) {
    throw new Error("Choose published October or November 2026 posts, sorted by ID.");
  }
  return `posts-${filter.month}-${sort.order}`;
}

// While mounted, follow the original request even if the filters change.
// After a reload, the same query identifies the same frozen report.
export async function checkListExport(provider, resource, params, originalId) {
  const id = originalId ?? exportId(resource, params);
  return { id, job: await provider.getExport(id) };
}

export function exportMethods(send) {
  async function read(id, method) {
    if (typeof id !== "string" || !/^posts-2026-1[01]-(ASC|DESC)$/.test(id)) {
      throw new Error("Unknown export.");
    }
    let response, body;
    try {
      response = await send(`/exports/${id}`, { method, cache: "no-store" });
      body = await response.json();
    } catch (error) {
      // A dropped response can hide a successful write. Check once, never resubmit.
      if (method === "POST") return read(id, "GET");
      throw error;
    }
    const { status, result } = body;
    if (response.status === 202 && status === "pending") return { status };
    if (response.status === 200 && status === "succeeded" && typeof result === "string") {
      return { status, csv: result };
    }
    throw new Error("Export unconfirmed. Check the original export.");
  }
  return {
    async requestExport(resource, params) {
      const id = exportId(resource, params);
      await read(id, "POST");
      return { id };
    },
    getExport(id) {
      return read(id, "GET");
    },
  };
}
