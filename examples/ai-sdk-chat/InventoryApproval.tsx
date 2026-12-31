"use client";

import { useChat } from "@ai-sdk/react";
import { useState } from "react";
import type { UIMessage } from "ai";
import { approvalTransport, latestDecision } from "./approval";

type Props = { saved: UIMessage; api: string };

export function InventoryApproval({ saved, api }: Props) {
  return <Decision key={JSON.stringify([api, saved.id])} saved={saved} api={api} />;
}

function Decision({ saved, api }: Props) {
  // useChat ignores new messages for the same ID. Keep the furthest saved state,
  // so a late, older read cannot reopen the action.
  const [latest, setLatest] = useState(saved);
  if (latestDecision(latest, saved) !== latest) setLatest(saved);
  // useChat reads the latest transport on each send. Keep the decision guard across renders.
  const [transport] = useState(() => approvalTransport(api));
  const { messages, addToolApprovalResponse, sendMessage, status, error } = useChat({
    id: saved.id,
    messages: [saved],
    transport,
  });
  const local = messages.at(-1);
  // Keep the local reply unless the server is further along.
  const part = latestDecision(local, latest).parts[0];
  const confirmed = part?.type === "tool-simulateInventory" &&
    (part.state === "output-available" || part.state === "output-denied");
  const check = <button type="button" onClick={() => window.location.reload()}>Check saved request</button>;
  if (part?.type !== "tool-simulateInventory") {
    return <div role="alert">Could not read the decision. {check}</div>;
  }

  async function decide(id: string, approved: boolean) {
    await addToolApprovalResponse({ id, approved });
    await sendMessage();
  }

  return (
    <section aria-label="Inventory simulation">
      <h2>30-day inventory simulation</h2>
      <p>Request <code>{saved.id}</code></p>
      <pre>{JSON.stringify(part.input, null, 2)}</pre>
      {part.state === "approval-requested" && (
        <>
          <button type="button" disabled={status !== "ready"}
            onClick={() => decide(part.approval.id, true)}>Run simulation</button>
          <button type="button" disabled={status !== "ready"}
            onClick={() => decide(part.approval.id, false)}>Decline</button>
        </>
      )}
      {part.state === "output-denied" && <p>Declined</p>}
      {part.state === "output-available" && <pre>{JSON.stringify(part.output, null, 2)}</pre>}
      {error && !confirmed && <p role="alert">Could not confirm the decision. Check the saved request before taking another action.</p>}
      {check}
    </section>
  );
}
