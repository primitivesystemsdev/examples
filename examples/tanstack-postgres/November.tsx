import { useRef, useState } from "react";
import { orderReport, type ReportState } from "../lib/order-report";

type View = "idle" | "approved" | "saving" | "checking" | "unconfirmed" | ReportState;

function message(view: View): string {
  if (view === "idle") return "Check only reads the saved request.";
  if (view === "approved") return "Start sends one request.";
  if (view === "saving") return "Sending the request…";
  if (view === "checking") return "Checking the original request…";
  if (view === "unconfirmed") return "This demo ignored the reply. Check whether the request was saved.";
  switch (view.status) {
    case "pending": return "Saved. Wait at least two seconds before checking again.";
    case "succeeded": return `${view.result.ordersChecked} checked, ${view.result.exceptions.length} to review`;
    case "missing": return "No matching request found. Check the original account and database.";
    case "unknown": return "Could not confirm. The request may be saved. Check again when connected.";
    case "conflict": return "This ID was saved with different details. Find the original request.";
    case "failed": return "Report failed. Keep this request and investigate the worker.";
    case "rejected":
      if (view.code === 401) return "Sign in to the original account to check this report.";
      if (view.code === 403) return "Access denied. Check your report permission and the trusted origin.";
      return `Request rejected (${view.code}). Check the request format.`;
  }
}

// The key clears old results when the session changes. The server still checks access.
export function November({ ownerKey, demoStartFor }: { ownerKey: string | null; demoStartFor?: string }) {
  if (!ownerKey?.trim()) return null;
  const allowStart = demoStartFor === ownerKey;
  return <Report key={`${allowStart}:${ownerKey}`} allowStart={allowStart} />;
}

function Report({ allowStart }: { allowStart: boolean }) {
  const [job] = useState(() => orderReport("november", "2026-11"));
  const [view, setView] = useState<View>("idle");
  const busy = useRef(false);
  const canApprove = allowStart && (view === "idle" || view === "approved");
  const start = allowStart && view === "approved";
  const waiting = view === "saving" || view === "checking";
  const matched = typeof view === "object" && (view.status === "pending" || view.status === "succeeded");

  async function click() {
    if (busy.current) return;
    busy.current = true;
    setView(start ? "saving" : "checking");
    try {
      const reply = await (start ? job.saveOnce() : job.confirm());
      // Simulate losing a successful save reply. Keep explicit errors visible.
      const drop = start && (reply.status === "pending" || reply.status === "succeeded");
      setView(drop ? "unconfirmed" : reply);
    } catch {
      setView({ status: "unknown" });
    } finally {
      busy.current = false;
    }
  }

  return (
    <section aria-label="November report">
      {canApprove && (
        <div>
          <label>
            <input
              type="checkbox"
              autoComplete="off"
              checked={start}
              onChange={event => setView(event.currentTarget.checked ? "approved" : "idle")}
            />{" "}
            I approve a new report on an empty demo queue
          </label>
        </div>
      )}
      <button type="button" disabled={waiting} onClick={() => void click()}>
        {waiting ? "Wait" : start ? "Start" : "Check"}
      </button>{" "}
      <output>{message(view)}</output>
      {matched && <p><a href="/reports/november">Read saved status as JSON</a></p>}
    </section>
  );
}
