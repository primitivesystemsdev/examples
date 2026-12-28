import { confirm, submit, type QueryPool } from "../../postgres-worker/queue.mjs";

type Approval = { id: string; owner: string; before: string };
type Authorize = (id: string, action: "start" | "check") => Promise<Approval | null>;
type Reply =
  | { status: "denied" | "missing" | "conflict" | "pending" | "failed" | "unknown" }
  | { status: "succeeded"; overdue: number };

function validDate(value: string) {
  if (typeof value !== "string" || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// The server action chooses the operation. Only the statement ID comes from the browser.
export async function overdueBills(
  pool: QueryPool, authorize: Authorize, action: "start" | "check", id: unknown,
): Promise<Reply> {
  if (typeof id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id)) {
    return { status: "denied" };
  }

  try {
    const approved = await authorize(id, action);
    if (!approved || approved.id !== id || !validDate(approved.before)) return { status: "denied" };
    const { owner, before } = approved;
    const run = action === "start" ? submit : confirm;
    const saved = await run(pool, { owner, id, input: { before } });

    // Permissions or accounts can change while the queue is answering.
    const current = await authorize(id, "check");
    if (!current || current.id !== id || current.owner !== owner || current.before !== before) {
      return { status: "denied" };
    }
    switch (saved.status) {
      case "missing": case "conflict": case "pending": case "failed":
        return { status: saved.status };
      case "succeeded": {
        const { result } = saved;
        if (result && typeof result === "object" && "overdue" in result) {
          const { overdue } = result;
          if (typeof overdue === "number" && Number.isSafeInteger(overdue) && overdue >= 0) {
            return { status: "succeeded", overdue };
          }
        }
      }
    }
  } catch {
    // An INSERT can commit before the connection breaks. Never return a database error.
  }
  return { status: "unknown" };
}
