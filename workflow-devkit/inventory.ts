import { FatalError, getWorkflowMetadata, RetryableError, sleep } from "workflow";
import { client, isTransient, readRun, receiptId } from "./saved";
import { withStore } from "./store";

export async function inventory(ticket: string) {
  "use workflow";
  const id = await send(ticket, getWorkflowMetadata().workflowRunId);
  for (let i = 0; i < 3; i++) {
    if (i) await sleep("30s");
    const result = await read(id);
    if (result) return result;
  }
  // The job can still finish. Keep the receipt for a later read.
  return { outcome: "still_pending" } as const;
}

function classify(error: unknown): never {
  if (isTransient(error)) {
    throw new RetryableError("Transient jobs request failure", { retryAfter: "1s" });
  }
  throw new FatalError("Inspect the saved request before taking further action");
}

async function send(ticket: string, workflow: string) {
  "use step";
  const row = withStore(db => db.prepare(
    `UPDATE requests SET workflow = ? WHERE ticket = ? AND (workflow IS NULL OR workflow = ?)
     RETURNING stock, created, receipt`
  ).get(workflow, ticket, workflow));
  if (!row) throw new FatalError("No matching request");
  if (typeof row.receipt === "string") return row.receipt;
  if (Date.now() - Number(row.created) > 60_000) throw new FatalError("Too late to submit");
  let id: string;
  try {
    id = receiptId(await client().runs.create("inventory", {
      input: { seed: 41, stock: row.stock, trials: 100_000 },
      idempotencyKey: ticket,
    }));
  } catch (error) {
    classify(error);
  }
  withStore(db => db.prepare("UPDATE requests SET receipt = ? WHERE ticket = ?")
    .run(id, ticket));
  return id;
}
send.maxRetries = 1;

async function read(id: string) {
  "use step";
  return await readRun(id).catch(classify);
}
read.maxRetries = 1;
