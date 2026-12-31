"use client";

import * as React from "react";
import { AllCommunityModule } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { gridReceipt, postsDatasource, readSavedExport, requestGridExport } from "./infinite.mjs";

const month = "2026-11";
const modules = [AllCommunityModule];
const columns = [
  { field: "id", headerName: "ID", width: 100, initialSort: "desc", sortingOrder: ["desc", "asc"] },
  { field: "title", headerName: "Published post", sortable: false, flex: 1 },
  { field: "month", headerName: "Month", sortable: false, width: 120 },
];
const sortLabel = id => id.endsWith("-ASC") ? "ID ascending" : "ID descending";

function Download({ id, csv }) {
  const [url, setUrl] = React.useState();
  React.useEffect(() => {
    const next = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [csv]);
  return url && <a href={url} download={`${id}.csv`}>Download {id}.csv</a>;
}

// Remount when the signed-in view changes. The server must authorize every request.
export function PostsGrid({ reports }) {
  const [datasource] = React.useState(() => postsDatasource(month));
  const [receipt, setReceipt] = React.useState();
  const [originalId, setOriginalId] = React.useState("");
  const [requested, setRequested] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [file, setFile] = React.useState();
  const grid = React.useRef(null);
  const working = React.useRef(false); // Blocks a second click before React renders.
  const sent = React.useRef(false); // Never resets, even if the reply is lost.

  function preview({ api }) {
    try {
      setReceipt(gridReceipt(month, api));
    } catch {
      setReceipt(undefined);
    }
  }

  async function run(label, action) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setFile(undefined);
    setMessage(label);
    try {
      setMessage(await action());
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  const request = () => run("Requesting all rows…", async () => {
    if (sent.current || originalId || !receipt) return "Check the original export.";
    try {
      const reply = await requestGridExport(month, grid.current.api, reports, async id => {
        if (id !== receipt.id) throw new Error("The grid changed.");
        sent.current = true;
        setOriginalId(id);
        setRequested(true);
      });
      if (reply.id !== receipt.id) throw new Error("Wrong export.");
      return "Request saved. Keep the ID and check it for the file.";
    } catch {
      return sent.current
        ? "Save unconfirmed. Keep this ID and only check it."
        : "Nothing was sent. Review the ID sort and try again.";
    }
  });

  const check = () => run("Checking the original export…", async () => {
    try {
      const saved = await readSavedExport(originalId, reports);
      if (saved.id !== originalId) throw new Error("Wrong export.");
      if (saved.job.status === "pending") return "Still pending. Check the same ID later.";
      if (saved.job.status !== "succeeded" || typeof saved.job.csv !== "string") throw new Error("No file.");
      setFile({ id: saved.id, csv: saved.job.csv });
      return `Ready. All rows for ${saved.month}, ${sortLabel(saved.id)}.`;
    } catch {
      return "Check failed. Confirm the ID and account, then check again.";
    }
  });

  // After a request, keep showing its ID even if the grid sort changes.
  const shownId = requested ? originalId : receipt?.id;
  const restoring = !requested && !!originalId;

  return (
    <section aria-label="Published post exports">
      <div style={{ height: 260, width: "100%" }}>
        <AgGridReact ref={grid} modules={modules} columnDefs={columns} datasource={datasource}
          rowModelType="infinite" cacheBlockSize={5} maxBlocksInCache={1} rowBuffer={0}
          onGridReady={preview} onSortChanged={preview} onFilterChanged={preview} />
      </div>
      {!restoring && <p>{shownId
        ? <>All published posts for {month}, {sortLabel(shownId)}. Export ID <code>{shownId}</code></>
        : "Export needs one ID sort and no filters or groups."}</p>}
      <button type="button" onClick={request} disabled={busy || requested || !!originalId || !receipt}>
        Export all rows
      </button>
      <p>{requested
        ? "Copy this ID before you reload or close the tab. It stays the same when the grid sort changes."
        : restoring
          ? "Check the ID you entered to reopen that export."
          : "Already requested a file? Enter the original ID. For a new export, keep the ID above before you start."}</p>
      <label>Original export ID{" "}
        <input value={originalId} readOnly={requested || busy} autoComplete="off" onChange={event => {
          setOriginalId(event.target.value.trim());
          setFile(undefined);
          setMessage("");
        }} />
      </label>{" "}
      <button type="button" onClick={check} disabled={busy || !originalId}>Check</button>
      <p role="status">{message}</p>
      {file && <Download key={file.id} id={file.id} csv={file.csv} />}
    </section>
  );
}
