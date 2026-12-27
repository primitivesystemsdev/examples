"use client";

import { useRef, useState } from "react";

const messages = new Map([
  ["pending", "Pending. Check again later."],
  ["prepared", "No claim recorded yet. Confirm the original ID with the operator. Do not resend."],
  ["unknown", "Claimed without a confirmed receipt. Ask the operator to reconcile it in Runs. Do not resend."],
  ["missing", "Report unavailable. Check your access and the original request ID."],
  ["failed", "The run did not succeed. Stop and contact the operator."],
  ["different", "The hosted result differs from the saved answer. Stop and contact the operator."],
]);

// Reset the entire panel when the signed-in view or original request changes.
export default function Trial({ id, viewKey, checkAction }) {
  if (typeof viewKey !== "string" || !viewKey.trim()) return null;
  if (typeof id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id) || typeof checkAction !== "function") {
    return <p role="alert">Report check unavailable.</p>;
  }
  return <Report key={JSON.stringify([viewKey, id])} id={id} checkAction={checkAction} />;
}

function Report({ id, checkAction }) {
  const busy = useRef(false);
  const [view, setView] = useState({
    busy: false, json: "", text: "Check reads this request without starting another run.",
  });

  async function check() {
    if (busy.current) return;
    busy.current = true;
    setView({ busy: true, json: "", text: "Checking… If this stalls, reload and check the same request." });
    try {
      const reply = await checkAction(id);
      const json = reply?.status === "matched" && reply.result != null
        ? JSON.stringify(reply.result, null, 2) : "";
      setView({
        text: json ? "Verified. The hosted result matches the saved answer."
          : messages.get(reply?.status) ?? "Could not verify this report. Check access and the original records.",
        busy: false, json,
      });
    } catch {
      setView({ busy: false, json: "", text: "The check did not finish. Check the same request again." });
    } finally {
      busy.current = false;
    }
  }

  return (
    <section aria-label="Saved report" style={{ overflowWrap: "anywhere" }}>
      <p>Request <code>{id}</code></p>
      <button type="button" disabled={view.busy} onClick={check}>Check report</button>
      <p role="status">{view.text}</p>
      {view.json && (
        <pre role="region" aria-label="Verified result" tabIndex={0} style={{ maxHeight: 320, overflow: "auto" }}>
          {view.json}
        </pre>
      )}
    </section>
  );
}
