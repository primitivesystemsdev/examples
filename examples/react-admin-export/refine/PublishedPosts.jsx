import { useDataProvider, useTable } from "@refinedev/core";
import { useRef, useState } from "react";
import { receipt } from "./provider.mjs";

// Remount for a new signed-in view. Only getList runs on page load.
export function PublishedPosts() {
  const reports = useDataProvider()("reports");
  const { filters, sorters, setSorters, result, currentPage, setCurrentPage, pageCount, tableQuery } = useTable({
    resource: "published-posts",
    dataProviderName: "reports",
    syncWithLocation: false,
    pagination: { mode: "server", pageSize: 5 },
    filters: { permanent: [
      { field: "published", operator: "eq", value: true },
      { field: "month", operator: "eq", value: "2026-11" },
    ] },
    sorters: { initial: [{ field: "id", order: "desc" }] },
  });
  const variables = { filters, sorters };
  const id = receipt(variables);
  const [saved, setSaved] = useState("");
  const [started, setStarted] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const mounted = useRef(null);

  async function handle(save) {
    if (busy) return;
    setBusy(true);
    setStarted(true);
    try {
      if (save) {
        setSaved(id);
        await reports.create({ resource: "post-exports", variables });
        setMessage("Saved. Check the original ID after the worker runs.");
        return;
      }
      const { data } = await reports.getOne({ resource: "post-exports", id: saved });
      if (!mounted.current) return;
      if (data.status === "pending") return setMessage("Pending. Check again later.");
      if (data.status !== "succeeded" || typeof data.csv !== "string") throw new Error();
      const href = URL.createObjectURL(new Blob([data.csv], { type: "text/csv;charset=utf-8" }));
      setTimeout(() => URL.revokeObjectURL(href), 1000);
      Object.assign(document.createElement("a"), { href, download: saved + ".csv" }).click();
      setMessage("Download requested for " + saved + ".");
    } catch {
      setMessage("Unconfirmed. Check the original account and ID. Don't submit again.");
    } finally {
      setBusy(false);
    }
  }

  return <section ref={mounted} aria-label="Published posts for November 2026">
    <label>Saved export ID <input value={saved} disabled={busy}
      onChange={e => setSaved(e.target.value.trim())} /></label>
    <button type="button" disabled={busy || !saved} onClick={() => handle(false)}>
      Check and download if ready
    </button>
    <p role="status">{message}</p>
    <button type="button" onClick={() => {
      setCurrentPage(1);
      setSorters([{ field: "id", order: sorters[0].order === "desc" ? "asc" : "desc" }]);
    }}>Reverse ID order</button>
    <ul>{result.data.map(row => <li key={row.id}>{row.title}</li>)}</ul>
    <button type="button" disabled={currentPage <= 1} onClick={() => setCurrentPage(currentPage - 1)}>Previous</button>
    <button type="button" disabled={currentPage >= pageCount} onClick={() => setCurrentPage(currentPage + 1)}>Next</button>
    {!started && !saved && !tableQuery.isFetching && tableQuery.isSuccess &&
      <fieldset key={id}>
        <legend>All {result.total} November posts in {sorters[0].order} ID order</legend>
        <p>Keep this ID before you request the CSV. <code>{id}</code></p>
        <button type="button" onClick={() => handle(true)}>Request CSV</button>
      </fieldset>}
  </section>;
}
