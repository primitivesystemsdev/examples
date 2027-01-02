import { hash } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { salesRows } from "./report.mts";

// The app supplies these fields after authorization. Never trust upload metadata.
type Approval = Readonly<{ owner: string; id: string; sha256: string }>;
type Store = {
  getUpload(id: string): Promise<{ id: string; offset: number; size?: number; needsCompletion?: boolean }>;
  read(id: string): AsyncIterable<Uint8Array>;
};
type Reply =
  | { ok: false; outcome: "unknown" | "not_started" | "conflict" }
  | { ok: true; receipt: { id: string; status: "pending" | "succeeded" }; value?: unknown };
type Client = {
  requestJobChecked(id: string, bytes: Uint8Array): Promise<Reply>;
  readJobChecked(id: string, bytes: Uint8Array): Promise<Reply>;
};

export function initialize(db: DatabaseSync) {
  db.exec("CREATE TABLE uploads (id TEXT PRIMARY KEY, owner TEXT NOT NULL, input BLOB NOT NULL) STRICT");
}

function checkRef(ref: Approval) {
  if (typeof ref.owner !== "string" || !ref.owner.trim() ||
      typeof ref.id !== "string" || !/^[0-9a-f]{32}$/.test(ref.id) ||
      typeof ref.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(ref.sha256)) {
    throw new Error("Invalid approval.");
  }
}

function inspect(ref: Approval, bytes: Uint8Array) {
  if (hash("sha256", bytes) !== ref.sha256) throw new Error("Upload changed.");
  const text = Buffer.from(bytes).toString("utf8");
  if (/[^0-9\[\], \n\r\t]/.test(text)) throw new Error("Use integer counts in JSON arrays.");
  let input: unknown;
  try { input = JSON.parse(text); }
  catch { throw new Error("Expected valid JSON."); }
  return salesRows(input);
}

function saved(db: DatabaseSync, ref: Approval) {
  checkRef(ref);
  if (db.isTransaction) throw new Error("Use a dedicated autocommit connection.");
  const row = db.prepare("SELECT owner, input FROM uploads WHERE id = ?").get(ref.id);
  if (!row) return;
  if (row.owner !== ref.owner || !(row.input instanceof Uint8Array)) throw new Error("No access.");
  return Buffer.from(row.input);
}

async function confirm(client: Client, ref: Approval, bytes: Buffer) {
  const rows = inspect(ref, bytes);
  const id = "tus-" + ref.id;
  const reply = await client.readJobChecked(id, bytes);
  if (!reply.ok) throw new Error(reply.outcome);
  if (reply.receipt.id !== id) throw new Error("Unexpected job.");
  if (reply.receipt.status === "pending") return { status: "pending" } as const;
  if (reply.receipt.status !== "succeeded") throw new Error("Unexpected status.");
  const totals = reply.value;
  if (!Array.isArray(totals) || totals.length !== rows.length ||
      !totals.every(n => Number.isInteger(n) && n >= 0 && n <= 4000)) {
    throw new Error("Unexpected report.");
  }
  return { status: "succeeded", totals } as const;
}

export async function check(db: DatabaseSync, client: Client, ref: Approval) {
  const bytes = saved(db, ref);
  if (!bytes) throw new Error("No saved input.");
  return confirm(client, ref, bytes);
}

export async function finish(db: DatabaseSync, client: Client, store: Store, ref: Approval) {
  const previous = saved(db, ref);
  if (previous) return confirm(client, ref, previous);

  const file = await store.getUpload(ref.id);
  if (file.id !== ref.id || file.needsCompletion || file.size === undefined ||
      !Number.isSafeInteger(file.size) || file.size < 1 || file.size > 262144 ||
      file.offset !== file.size) throw new Error("Expected a complete upload up to 256 KiB.");

  const bytes = Buffer.alloc(file.size);
  let offset = 0;
  for await (const chunk of store.read(ref.id)) {
    if (offset + chunk.length > file.size) throw new Error("Upload grew.");
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  if (offset !== file.size) throw new Error("Short read.");
  inspect(ref, bytes);

  // Commit the original bytes before calling the worker. Only the insert winner submits.
  if (db.isTransaction) throw new Error("Use a dedicated autocommit connection.");
  const { changes } = db.prepare("INSERT INTO uploads VALUES (?, ?, ?) ON CONFLICT(id) DO NOTHING")
    .run(ref.id, ref.owner, bytes);
  if (!changes) return check(db, client, ref);
  const id = "tus-" + ref.id;
  const reply = await client.requestJobChecked(id, bytes);
  if (!reply.ok) throw new Error(reply.outcome);
  if (reply.receipt.id !== id) throw new Error("Unexpected job.");
  if (reply.receipt.status !== "pending" && reply.receipt.status !== "succeeded") {
    throw new Error("Unexpected status.");
  }
  return { status: reply.receipt.status };
}
