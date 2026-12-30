// Read a saved latency report in your app while the worker runs separately.
// Keep this file beside first-job/, the queue that accepted the request.
// When you submit, store the request ID, its owner and the exact input bytes.
// Return those stored bytes from loadApproved. Rebuilt JSON may not match.
// loadApproved must check the current viewer on every call, without caching.
// Take the viewer from the server session. Return null when access is not allowed.
// Each call reads once. "unavailable" does not prove the job is missing or failed.
import { readJobResult, readJobStatusChecked } from "./first-job/client.mjs";

export type Approved = { id: string; input: Uint8Array };
export type Report = { region: string; requests: number; p95Ms: number; overBudget: number };
export type SavedReport =
  | { state: "succeeded"; report: Report }
  | { state: "pending" | "unavailable" | "denied" };

export async function readSavedReport(
  loadApproved: () => Promise<Approved | null>,
): Promise<SavedReport> {
  try {
    const approved = await loadApproved();
    if (!approved) return { state: "denied" };
    const id = approved.id;
    const input = Buffer.from(approved.input); // Copy before waiting.
    const saved = await readSaved(id, input);

    // Access or the approved request may have changed during the read.
    const current = await loadApproved();
    if (!current) return { state: "denied" };
    return current.id === id && input.equals(current.input) ? saved : { state: "unavailable" };
  } catch {
    return { state: "unavailable" };
  }
}

async function readSaved(id: string, input: Uint8Array): Promise<SavedReport> {
  const status = await readJobStatusChecked(id, input);
  if (!status.ok || status.receipt.id !== id) return { state: "unavailable" };
  const { receipt } = status;
  if (receipt.status === "pending") return { state: "pending" };
  if (receipt.status !== "succeeded") return { state: "unavailable" };
  const result = await readJobResult(receipt);
  const report = result.ok ? parseReport(result.value) : null;
  return report ? { state: "succeeded", report } : { state: "unavailable" };
}

// Match the output of src/report.ts. Update both together.
function parseReport(value: unknown): Report | null {
  if (typeof value !== "object" || value === null || Object.keys(value).length !== 4) return null;
  const { region, requests, p95Ms, overBudget } = value as Record<string, unknown>;
  if (typeof region !== "string" || !region.trim()) return null;
  if (!isCount(requests) || requests < 1 || !isCount(overBudget) || overBudget > requests) return null;
  if (typeof p95Ms !== "number" || !Number.isFinite(p95Ms) || p95Ms < 0) return null;
  return { region, requests, p95Ms, overBudget };
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
