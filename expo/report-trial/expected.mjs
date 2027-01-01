import { createHash } from "node:crypto";

// Work these two values out independently of buildExport.
export const rows = 2;
export const csv = Buffer.from("invoice,month,due_cents\na,2026-11,125\nc,2026-11,40\n");

export const bytes = csv.length;
export const digest = createHash("sha256").update(csv).digest("hex");
