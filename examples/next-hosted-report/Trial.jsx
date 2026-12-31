"use client";

import { useLayoutEffect, useRef, useState } from "react";

const initial = { busy: false, json: "", text: "Check reads this request without starting another run." };
const messages = new Map([
  ["pending", "Pending. Check again later."],
  ["prepared", "No claim recorded yet. Confirm the original ID with the operator. Do not resend."],
  ["unknown", "Claimed without a confirmed receipt. Ask the operator to reconcile it in Runs. Do not resend."],
  ["missing", "Report unavailable. Check your access and the original request ID."],
  ["failed", "The run did not succeed. Stop and contact the operator."],
  ["different", "The hosted result differs from the saved answer. Stop and contact the operator."],
]);

// Reset the entire panel when the signed-in view or original request changes.
export default function Trial({ id, viewKey, checkAction, offerCsv }) {
  if (typeof viewKey !== "string" || !viewKey.trim()) return null;
  if (typeof id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id) || typeof checkAction !== "function") {
    return <p role="alert">Report check unavailable.</p>;
  }
  const csv = offerCsv === true;
  return <Report key={JSON.stringify([viewKey, id, csv])} id={id} checkAction={checkAction} offerCsv={csv} />;
}

function Report({ id, checkAction, offerCsv }) {
  const latest = useRef(null);
  const [view, setView] = useState(initial);

  // A history restore can keep this component mounted with the same props.
  // Drop both the answer and the pending check. Only a fresh click may read it again.
  useLayoutEffect(() => {
    function reset() {
      clearTimeout(latest.current?.timer);
      latest.current = null;
      setView(initial);
    }
    function onHistory(event) {
      if (event.persisted) reset();
    }
    window.addEventListener("pagehide", onHistory);
    window.addEventListener("pageshow", onHistory);
    return () => {
      window.removeEventListener("pagehide", onHistory);
      window.removeEventListener("pageshow", onHistory);
      reset(); // Unmount or hidden React Activity.
    };
  }, []);

  async function check() {
    if (latest.current?.waiting) return;
    const attempt = { waiting: true };
    latest.current = attempt;
    // Unlock the button only. The Server Action can't be canceled and may still reply.
    attempt.timer = setTimeout(() => {
      if (latest.current !== attempt) return;
      attempt.waiting = false;
      setView({
        busy: false, json: "",
        text: "No reply yet. You can check the same request again. Checking never starts another run.",
      });
    }, 30_000);
    setView({ busy: true, json: "", text: "Checking…" });

    let next;
    try {
      const reply = await checkAction(id);
      const matched = reply?.status === "matched" && reply.result != null;
      const csv = offerCsv && matched && typeof reply.result === "string" && reply.result.isWellFormed();
      const json = matched && !csv ? JSON.stringify(reply.result, null, 2) : "";
      next = {
        text: csv ? "Verified. Download the CSV below. The server checks access and the result again."
          : json ? "Verified. The hosted result matches the saved answer."
          : messages.get(reply?.status) ?? "Could not verify this report. Check access and the original records.",
        busy: false, json, csv,
      };
    } catch {
      next = { busy: false, json: "", text: "The check did not finish. Check the same request again." };
    }
    if (latest.current !== attempt) return; // Hidden, unmounted or replaced by a later click.
    clearTimeout(attempt.timer);
    latest.current = null;
    setView(next);
  }

  return (
    <section aria-label="Saved report" style={{ overflowWrap: "anywhere" }}>
      <p>Request <code>{id}</code></p>
      <button type="button" disabled={view.busy} onClick={check}>Check report</button>
      <p role="status">{view.text}</p>
      {view.csv && <a href={`/api/reports/${encodeURIComponent(id)}/csv`}>Download report.csv</a>}
      {view.json && (
        <pre role="region" aria-label="Verified result" tabIndex={0} style={{ maxHeight: 320, overflow: "auto" }}>
          {view.json}
        </pre>
      )}
    </section>
  );
}
