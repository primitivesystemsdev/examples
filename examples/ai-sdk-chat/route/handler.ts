import type { DatabaseSync } from "node:sqlite";
import { isDeepStrictEqual } from "node:util";
import { inventoryChat } from "../inventory.ts";

// Load this from the app's authenticated action, never the client or the row being checked.
// Save proposal.id and the validated input when the app first proposes the action.
export type Scope = Readonly<Parameters<typeof inventoryChat>[1] & {
  messageId: string;
  input: Readonly<{ seed: number; stock: number; trials: number }>;
}>;

const maxBytes = 1024;
const jsonType = /^application\/json(?:\s*;\s*charset=(?:utf-8|"utf-8"))?$/i;
const reload = "Reload the saved request before taking further action";

function reply(status: number, message: string) {
  return new Response(message, { status });
}

// Count actual bytes because Content-Length can be missing or wrong.
async function readText(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let size = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      size += value.byteLength;
      if (size > maxBytes) return null;
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

function parseDecision(text: string) {
  const { id, approved }: { id?: unknown; approved?: unknown } = JSON.parse(text);
  // Match the panel's exact JSON so repeated or extra fields are rejected.
  if (typeof id !== "string" || !id || typeof approved !== "boolean" ||
      JSON.stringify({ id, approved }) !== text) throw new Error("Invalid decision");
  return { id, approved };
}

function matchedRequest(db: DatabaseSync, scope: Scope) {
  const panel = inventoryChat(db, scope);
  const saved = panel.read();
  const part = saved?.parts[0];
  if (!saved || saved.id !== scope.messageId || part?.type !== "tool-simulateInventory" ||
      !isDeepStrictEqual(part.input, scope.input)) return null;
  return { panel, saved };
}

// Run on the server for every document GET, including a reload after an uncertain decision.
// Pass the outgoing HTML response headers. The app owns the mapping from page to action.
export async function loadApprovalPage(
  db: DatabaseSync,
  request: Request,
  responseHeaders: Headers,
  authorizePage: (request: Request) => Promise<(Scope & { approvalPath: string }) | null>,
) {
  responseHeaders.set("Cache-Control", "private, no-store");
  if (request.method !== "GET") return null;
  try {
    const action = await authorizePage(request);
    if (!action) return null;
    const api = action.approvalPath;
    if (!api.startsWith("/") || api.startsWith("//") ||
        new URL(api, "https://app.invalid").pathname !== api) return null;
    const match = matchedRequest(db, action);
    return match ? { saved: match.saved, api } : null;
  } catch {
    return null;
  }
}

// Recheck the original record in the separate worker before selecting this action.
export function workApproved(db: DatabaseSync, scope: Scope): boolean {
  return matchedRequest(db, scope)?.panel.workSaved() ?? false;
}

// Authorize must check the current session, route, chat and action, plus CSRF for POST.
// The POST body is already consumed, so check CSRF using headers. Return null to deny.
export function createApprovalHandler(
  db: DatabaseSync,
  authorize: (request: Request) => Promise<Scope | null>,
) {
  async function handle(request: Request): Promise<Response> {
    if (request.method !== "GET" && request.method !== "POST") {
      const response = reply(405, "Method not allowed");
      response.headers.set("Allow", "GET, POST");
      return response;
    }

    let decision: ReturnType<typeof parseDecision> | undefined;
    if (request.method === "POST") {
      if (!jsonType.test(request.headers.get("Content-Type") ?? "")) {
        return reply(415, "Expected UTF-8 JSON");
      }
      try {
        const text = await readText(request);
        if (text === null) return reply(413, "Request too large");
        decision = parseDecision(text);
      } catch {
        return reply(400, "Invalid decision");
      }
    }

    // Check access after a slow upload, with no await before the database calls below.
    const scope = await authorize(request);
    if (!scope) return reply(404, "Not found");
    const match = matchedRequest(db, scope);
    if (!match) return reply(404, "Not found");
    if (!decision) return Response.json(match.saved);

    try {
      return match.panel.decide(decision);
    } catch (error) {
      // Keep this message in sync with decide() in inventory.ts.
      if (error instanceof Error && error.message === "No matching pending request") {
        return reply(409, reload);
      }
      throw error;
    }
  }

  return async (request: Request): Promise<Response> => {
    const response = await handle(request).catch(() => reply(500, reload));
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.delete("Connection"); // Invalid over HTTP/2.
    return response;
  };
}
