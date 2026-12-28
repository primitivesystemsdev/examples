// A single local forecast and the same calculation in checkpointed deliveries.
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { forecast } from "../bring-a-job/forecast.ts";
import { saveAndSend } from "./producer.mjs";
import worker, { readReport } from "./worker.mjs";

// Only the D1 calls used here, as in producer.test.mjs.
function d1(sqlite) {
  const prepare = (sql, args = []) => ({
    bind: (...values) => prepare(sql, values),
    async first() {
      const row = sqlite.prepare(sql).get(...args);
      return row ? { ...row } : null;
    },
    async run() {
      return { meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } };
    },
  });
  return { prepare };
}

export async function compare(stock, consumer = worker) {
  const id = "c".repeat(32);
  const owner = "synthetic-store";
  const sqlite = new DatabaseSync(":memory:");
  try {
    sqlite.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
    const pending = [];
    const REPORTS = { async send(body) { pending.push(structuredClone(body)); } };
    const env = { DB: d1(sqlite), REPORTS };
    await saveAndSend(env, { id, owner, stock });

    let deliveries = 0;
    while (pending.length) {
      if (++deliveries > 20) throw new Error("The queue did not drain in 20 deliveries");
      const outcomes = [];
      const message = {
        body: pending.shift(),
        ack: () => outcomes.push("ack"),
        retry: () => outcomes.push("retry"),
      };
      await consumer.queue({ messages: [message] }, env);
      if (outcomes.length !== 1 || outcomes[0] !== "ack") {
        throw new Error(`Expected one acknowledgement for delivery ${deliveries}`);
      }
    }

    const queued = await readReport(env.DB, owner, id);
    if (!queued) throw new Error("The queue drained without a finished report");
    const direct = { stock, ...forecast({ seed: 41, stock, trials: 100_000 }) };
    return { matches: JSON.stringify(queued) === JSON.stringify(direct), deliveries, queued, direct };
  } finally {
    sqlite.close();
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const stock = args.length === 1 && /^\d+$/.test(args[0]) ? Number(args[0]) : NaN;
  if (!Number.isSafeInteger(stock) || stock > 10_000) {
    console.error("Usage: node compare.mjs <synthetic stock count from 0 to 10000>");
    process.exitCode = 1;
  } else {
    const { matches, deliveries, queued, direct } = await compare(stock);
    console.log(`Saved after ${deliveries} simulated deliveries: ${JSON.stringify(queued)}`);
    console.log(`Single local forecast: ${JSON.stringify(direct)}`);
    if (!matches) {
      console.error("Results differ. Check the input and checkpoints before proceeding.");
      process.exitCode = 1;
    } else {
      console.log("Identical JSON. Check the full calculation against your request budget before adding a queue.");
    }
  }
}
