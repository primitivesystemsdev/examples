"use client";

import { useLayoutEffect, useState } from "react";
import { checkBills } from "./actions";
import { savedCheck, type View } from "./saved";

// viewKey is opaque and not secret. Change it with the viewer, permissions or statement context.
type Props = { viewKey: string; id: string };

const messages: Record<Exclude<View["status"], "succeeded">, string> = {
  idle: "",
  checking: "Checking the saved request…",
  pending: "Still pending. Check again later.",
  denied: "Access was not confirmed. Check your account and permissions.",
  missing: "No saved request found. Check the original account and statement.",
  conflict: "This statement ID belongs to a different request. Check the original statement.",
  failed: "The report failed. Ask the operator to check the worker.",
  unknown: "Could not confirm the result. Check again later. If this continues, reload the page.",
};

export function SavedBills({ viewKey, id }: Props) {
  if (typeof viewKey !== "string" || !viewKey.trim()) return null;
  // A new key discards the old result and any reply still on its way.
  return <BillsCheck key={JSON.stringify([viewKey, id])} id={id} />;
}

function BillsCheck({ id }: { id: string }) {
  const [view, setView] = useState<View>({ status: "idle" });
  const [control] = useState(() => savedCheck(() => checkBills(id), setView));
  useLayoutEffect(() => control.cancel, [control]);

  // aria-disabled keeps keyboard focus. The control ignores repeated clicks.
  return <div>
    <button type="button" aria-disabled={view.status === "checking"} onClick={control.check}>
      Check overdue bills for statement {id}
    </button>
    <p role="status">
      {view.status === "succeeded" ? `Overdue bills: ${view.overdue}` : messages[view.status]}
    </p>
  </div>;
}
