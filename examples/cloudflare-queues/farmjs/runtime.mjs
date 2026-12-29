import { checkReport, saveAndSend } from "../producer.mjs";
import { readReport } from "../worker.mjs";

// This runtime serves one task. Input and handle are both keys into the app's
// existing approved revisions. Neither a stock count nor an owner comes over HTTP.
export function inventoryRuntime({ JobsRuntimeError }, bindings, authorize) {
  const missing = () => new JobsRuntimeError("Report not found", 404);

  async function read(operation) {
    try {
      return await operation();
    } catch {
      throw new JobsRuntimeError("Report check unavailable. Keep the original revision id.", 503);
    }
  }

  async function revision(task, id) {
    if (task.key !== "inventory" || task.id !== "inventory" ||
        typeof id !== "string" || !/^[a-f0-9]{32}$/.test(id)) throw missing();
    const row = await read(() => authorize(id));
    if (!row || row.id !== id || typeof row.owner !== "string" || !row.owner.trim() ||
        !Number.isInteger(row.stock) || row.stock < 0 || row.stock > 10000) throw missing();
    return { id, owner: row.owner, stock: row.stock };
  }

  async function lookup(db, { id, owner, stock }) {
    const saved = await read(() => checkReport(db, owner, id));
    if (!saved || saved.stock !== stock || saved.phase === "revoked") throw missing();
    if (saved.phase === "ready") return { status: "waiting" };
    if (saved.phase === "failed") return { status: "failed" };
    if (saved.phase !== "done") return { status: "unknown" };

    const output = await read(() => readReport(db, owner, id));
    if (!output || output.stock !== stock) throw missing();
    return { status: "completed", output };
  }

  return {
    capabilities: {
      delay: false, schedule: false, debounce: false, tags: false, cancel: false,
      batchTrigger: false, queue: false, retry: false, ttl: false, concurrencyKey: false,
      idempotencyKey: false,
    },
    validateTask(task) {
      if (task.key !== "inventory" || task.id !== "inventory") {
        throw Error("Register only the inventory task");
      }
    },
    async trigger(task, input) {
      if (!input || typeof input !== "object" || Array.isArray(input) ||
          Object.keys(input).length !== 1 || !Object.hasOwn(input, "id")) {
        throw new JobsRuntimeError("Pass the approved revision id only", 400);
      }
      const row = await revision(task, input.id);
      const env = await read(bindings);
      let delivery;
      try {
        delivery = await saveAndSend(env, row);
      } catch {
        throw new JobsRuntimeError("Send unconfirmed. Check the original revision id.", 503);
      }
      // An identical request might already exist. Never resubmit it on a lookup.
      if (delivery === "exists") await lookup(env.DB, row);
      return { handleId: row.id };
    },
    async status(task, handleId) {
      const row = await revision(task, handleId);
      const env = await read(bindings);
      return lookup(env.DB, row);
    },
  };
}
