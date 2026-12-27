"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { orderReport, type ReportState } from "../lib/order-report";

type Props = { viewKey: string | null; id: string; month: string };
type Result = Extract<ReportState, { status: "succeeded" }>["result"];
type Confirm = ReturnType<typeof orderReport>["confirm"];
const unknown = "Could not confirm this report. Check the same request again later.";

export function SavedOrderReport({ viewKey, id, month }: Props) {
  if (typeof viewKey !== "string" || !viewKey.trim()) return null;
  let confirm: Confirm;
  try {
    // Validate the saved pair without making a request.
    confirm = orderReport(id, month).confirm;
  } catch {
    return <p role="status">Check the saved report ID and month.</p>;
  }
  return <Report key={JSON.stringify([viewKey, id, month])} month={month} confirm={confirm} />;
}

function describe(reply: Exclude<ReportState, { status: "pending" }>): string | Result {
  switch (reply.status) {
    case "succeeded": return reply.result;
    case "missing": return "No matching report. Check the original account and request.";
    case "conflict": return "This ID belongs to a different request. Check the original month.";
    case "failed": return "The report failed. Ask the operator to check the worker.";
    case "unknown": return unknown;
    case "rejected":
      if (reply.code === 401) return "Sign in to the account that requested this report.";
      if (reply.code === 403) return "Check report permissions and the site origin.";
      return `Report check rejected (${reply.code}). Check the saved request.`;
  }
}

// The route sends two seconds. Ignore malformed or implausible delays.
function retrySeconds(header: string | null) {
  if (!header) return 2;
  const date = new Date(header);
  const seconds = /^\d+$/.test(header) ? Number(header)
    : date.toUTCString() === header ? Math.ceil((date.getTime() - Date.now()) / 1000) : 0;
  return seconds > 0 && seconds <= 86_400 ? seconds : 2;
}

function wait(seconds: number) {
  return `Pending. Wait at least ${seconds} second${seconds === 1 ? "" : "s"} before checking again.`;
}

function Report({ month, confirm }: { month: string; confirm: Confirm }) {
  const [view, setView] = useState<string | Result | null>("");
  const active = useRef<AbortController | null>(null);
  const notBefore = useRef(0);
  useLayoutEffect(() => () => {
    active.current?.abort();
    setView(""); // Also clear a page hidden by React Activity.
  }, []);

  async function check() {
    if (active.current) return;
    const left = Math.ceil((notBefore.current - Date.now()) / 1000);
    if (left > 0) return setView(wait(left));

    const controller = new AbortController();
    active.current = controller;
    const timeout = setTimeout(() => {
      controller.abort();
      setView(unknown);
    }, 30_000);
    function release() {
      clearTimeout(timeout);
      controller.signal.removeEventListener("abort", release);
      if (active.current === controller) active.current = null;
    }
    controller.signal.addEventListener("abort", release, { once: true });
    setView(null);
    try {
      const reply = await confirm(controller.signal);
      if (controller.signal.aborted) return;
      if (reply.status !== "pending") return setView(describe(reply));
      const seconds = retrySeconds(reply.retryAfter);
      notBefore.current = Date.now() + seconds * 1000;
      setView(wait(seconds));
    } catch {
      if (!controller.signal.aborted) setView(unknown);
    } finally {
      release();
    }
  }

  return <section aria-label={`Order report for ${month}`}>
    <h2>Order report for {month}</h2>
    <button type="button" disabled={view === null} onClick={check}>Check report</button>
    <div role="status">
      {view === null ? "Checking your saved report…" : typeof view === "string" ? view : <dl>
        <dt>Orders checked</dt><dd>{view.ordersChecked}</dd>
        <dt>Orders to review</dt><dd>{view.exceptions.length}</dd>
        <dt>Overpaid, including possible duplicates (cents)</dt><dd>{view.overpaidCents}</dd>
        <dt>Underpaid (cents)</dt><dd>{view.underpaidCents}</dd>
      </dl>}
    </div>
  </section>;
}
