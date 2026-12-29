"use client";

import { useState } from "react";

export function ImportProgress() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function check() {
    setBusy(true);
    setMessage("Checking the saved upload…");
    try {
      const reply = await fetch("/api/import-progress", { cache: "no-store", redirect: "error" });
      if (!reply.ok) throw Error();
      const { status, checkpointRows } = await reply.json();
      if (!Number.isSafeInteger(checkpointRows) || checkpointRows < 0 ||
          !["pending", "partial", "imported"].includes(status)) throw Error();
      setMessage(status === "imported"
        ? `Imported ${checkpointRows} invoices.`
        : `Checkpoint at ${checkpointRows} invoices. A batch may already have committed beyond this point. Ask the operator to check the original approval.`);
    } catch {
      setMessage("Could not verify progress. Keep the original upload and contact the operator.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Invoice import">
      <button type="button" disabled={busy} onClick={check}>Check saved import</button>
      <p role="status">{message}</p>
    </section>
  );
}
