import { DefaultChatTransport, type UIMessage } from "ai";

// Use a dedicated approval panel so ordinary chat messages never submit decisions.
export function approvalTransport(api: string, request?: typeof fetch) {
  // One transport per saved action. A lost response can hide a committed decision.
  let sent = false;
  return new DefaultChatTransport({
    api,
    ...(request ? { fetch: request } : {}),
    prepareSendMessagesRequest({ messages, trigger }) {
      const part = messages.at(-1)?.parts[0];
      if (trigger !== "submit-message" || part?.type !== "tool-simulateInventory" ||
          part.state !== "approval-responded") throw new Error("Decide on this forecast first");
      if (sent) throw new Error("Check the saved request before deciding again");
      sent = true;
      const { id, approved } = part.approval;
      return { body: { id, approved } };
    },
  });
}

// Compare reads of the same immutable action. A late response can arrive after
// a worker finishes or another tab declines the proposal.
export function latestDecision(current: UIMessage | undefined, incoming: UIMessage): UIMessage {
  if (!current || current.id !== incoming.id) return incoming;
  return progress(incoming) > progress(current) ? incoming : current;
}

function progress(message: UIMessage) {
  const part = message.parts[0];
  if (part?.type !== "tool-simulateInventory") return 0;
  if (part.state === "approval-responded") return 1;
  if (part.state === "output-denied") return 3;
  if (part.state !== "output-available") return 0;
  return (part.output as { state?: unknown } | null)?.state === "done" ? 3 : 2;
}
