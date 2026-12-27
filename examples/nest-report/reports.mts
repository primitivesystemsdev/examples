import { readFile } from "node:fs/promises";
import {
  readJobResult, readJobStatusChecked, requestJobChecked,
} from "./forecast-worker/first-job/client.mjs";

const unknown = { code: 503, body: { status: "unknown" } };

// One approved revision in a single-user demo. A real app must look it up
// for the authenticated owner on both routes before touching the queue.
export class StockReports {
  async report(revision: string, action: "save" | "read") {
    if (revision !== "r2") return { code: 404, body: { status: "not_found" } };
    const id = "warehouse-4-r2";
    try {
      const input = await readFile(new URL("./plan.json", import.meta.url));
      const check = action === "save" ? requestJobChecked : readJobStatusChecked;
      const reply = await check(id, input);
      if (!reply.ok) {
        return reply.outcome === "conflict" ? { code: 409, body: { status: "conflict" } } : unknown;
      }
      if (reply.receipt.status === "pending") return { code: 202, body: { status: "pending" } };

      const result = await readJobResult(reply.receipt);
      if (!result.ok || !result.value || typeof result.value !== "object") return unknown;
      const { trials, stockouts } = result.value as Record<string, unknown>;
      if (trials !== 1_000_000 || typeof stockouts !== "number" ||
          !Number.isInteger(stockouts) || stockouts < 0 || stockouts > trials) return unknown;
      return { code: 200, body: { status: "succeeded", trials, stockouts } };
    } catch {
      return unknown;
    }
  }
}
