"use client";

import * as React from "react";
import { DataGrid } from "@mui/x-data-grid";
import { checkListExport } from "../provider.mjs";
import { pageSize, postsPage, reopen, rowCount } from "./report.mjs";

const columns = [
  { field: "id", headerName: "ID", type: "number", width: 85 },
  { field: "title", headerName: "Published post", sortable: false, flex: 1, minWidth: 140 },
  { field: "month", headerName: "Month", sortable: false, width: 110 },
];
const sizes = [pageSize];
const directions = ["desc", "asc"];

function Download({ id, csv }) {
  const [url, setUrl] = React.useState();
  React.useEffect(() => {
    const file = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    setUrl(file);
    return () => URL.revokeObjectURL(file);
  }, [csv]);
  return url && <a href={url} download={id + ".csv"}>Download {id}.csv</a>;
}

// Remount on each account change. The provider authorizes every request on the server.
export function PostsGrid({ provider }) {
  const [view, setView] = React.useState(() => reopen("posts-2026-11-DESC"));
  const { id, params, rows } = React.useMemo(() => postsPage(view), [view]);
  const [saved, setSaved] = React.useState("");
  const [mode, setMode] = React.useState("new");
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [csv, setCsv] = React.useState();
  const mounted = React.useRef(null);
  const sending = React.useRef(false);

  async function request() {
    if (sending.current || saved || busy || mode !== "new") return;
    sending.current = true;
    setSaved(id);
    setMode("saved");
    setBusy(true);
    setMessage("Saving the export…");
    try {
      const reply = await provider.requestExport("posts", params);
      if (reply.id !== id) throw new Error();
      setMessage("Request saved. Keep the ID and check it for the result.");
    } catch {
      setMessage("Save unconfirmed. Keep this ID and check it without requesting again.");
    } finally {
      setBusy(false);
    }
  }

  async function check() {
    if (busy || !saved) return;
    setCsv(undefined);
    setBusy(true);
    setMessage("Checking the saved export…");
    try {
      if (mode !== "saved") {
        setMode("lookup");
        setView(reopen(saved));
      }
      const { job } = await checkListExport(provider, "posts", params, saved);
      if (!mounted.current) return;
      setMode("saved");
      if (job.status === "pending") return setMessage("Pending. Check again after the worker runs.");
      if (job.status !== "succeeded" || typeof job.csv !== "string") throw new Error();
      setCsv(job.csv);
      setMessage("Ready. The file covers all pages of the saved export.");
    } catch {
      setMessage("Check the original account and export ID. Don’t request another export.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section ref={mounted} aria-label="Published post exports">
      <label>Published month{" "}
        <select value={view.month} onChange={event => setView({
          ...view, month: event.target.value, paginationModel: { page: 0, pageSize },
        })}>
          <option value="2026-10">October 2026</option>
          <option value="2026-11">November 2026</option>
        </select>
      </label>
      <div style={{ height: 410, width: "100%" }}>
        <DataGrid aria-label="Published posts" rows={rows} rowCount={rowCount} columns={columns}
          disableColumnFilter disableColumnMenu rowSelection={false}
          paginationMode="server" pageSizeOptions={sizes} paginationModel={view.paginationModel}
          onPaginationModelChange={paginationModel => setView(old => ({ ...old, paginationModel }))}
          sortingMode="server" sortingOrder={directions} sortModel={view.sortModel}
          onSortModelChange={sortModel => {
            if (sortModel.length === 1 && directions.includes(sortModel[0].sort)) {
              setView(old => ({ ...old, sortModel, paginationModel: { page: 0, pageSize } }));
            }
          }}
        />
      </div>
      <p>{mode === "saved"
        ? "Keep this ID before closing the tab. Checking follows the saved export even if the grid changes."
        : "Already requested a file? Paste its original ID and check it."}</p>
      <label>Saved export ID{" "}
        <input value={saved} readOnly={mode === "saved" || busy} autoComplete="off"
          onChange={event => setSaved(event.target.value.trim())} />
      </label>{" "}
      <button type="button" onClick={check} disabled={busy || !saved}>Check export</button>{" "}
      <button type="button" onClick={request} disabled={busy || mode !== "new" || !!saved}>Request all 1,001 rows</button>
      <p role="status">{message}</p>
      {csv && <Download id={saved} csv={csv} />}
    </section>
  );
}
