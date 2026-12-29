// A single local forecast and the same calculation in checkpointed deliveries.
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { forecast } from "../bring-a-job/forecast.ts";
import { checkReport, saveAndSend } from "./producer.mjs";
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

export async function compare(stock, consumer = worker, { lostReply = false } = {}) {
  const id = "c".repeat(32);
  const owner = "synthetic-store";
  const sqlite = new DatabaseSync(":memory:");
  try {
    sqlite.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
    const pending = [];
    let deliveries = 0;
    let injected = false;
    const checkpoints = [];
    if (lostReply) sqlite.exec(`
      CREATE TEMP TABLE publications(id TEXT);
      CREATE TEMP TRIGGER published AFTER UPDATE ON reports WHEN NEW.phase='done'
      BEGIN INSERT INTO publications VALUES(NEW.id); END;
    `);
    const REPORTS = {
      async send(body) {
        pending.push(structuredClone(body));
        // The producer sends before delivery 1. Lose only the first continuation's reply.
        if (lostReply && deliveries === 1 && !injected) {
          injected = true;
          throw new Error("Message accepted, reply lost");
        }
      },
    };
    const env = { DB: d1(sqlite), REPORTS };
    await saveAndSend(env, { id, owner, stock });

    while (pending.length) {
      if (++deliveries > 20) throw new Error("The queue did not drain in 20 deliveries");
      const outcomes = [];
      const message = {
        body: pending.shift(),
        ack: () => outcomes.push("ack"),
        retry: () => outcomes.push("retry"),
      };
      await consumer.queue({ messages: [message] }, env);
      if (lostReply) {
        const saved = await checkReport(env.DB, owner, id);
        if (!saved) throw new Error("Missing checkpoint");
        checkpoints.push(saved.trials);
        if (deliveries === 1) {
          if (!injected || outcomes.length !== 1 || outcomes[0] !== "retry") {
            throw new Error("Expected one retry after the lost reply");
          }
          // Simulate the retry arriving before the already accepted continuation.
          pending.unshift(message.body);
          continue;
        }
      }
      if (outcomes.length !== 1 || outcomes[0] !== "ack") {
        throw new Error(`Expected one acknowledgement for delivery ${deliveries}`);
      }
    }

    const queued = await readReport(env.DB, owner, id);
    if (!queued) throw new Error("The queue drained without a finished report");
    const direct = { stock, ...forecast({ seed: 41, stock, trials: 100_000 }) };
    const result = { matches: JSON.stringify(queued) === JSON.stringify(direct), deliveries, queued, direct };
    if (lostReply) {
      const { writes } = sqlite.prepare("SELECT count(*) AS writes FROM publications").get();
      if (writes !== 1) throw new Error("Expected exactly one write of the finished report");
      return { ...result, checkpoints, writes };
    }
    return result;
  } finally {
    sqlite.close();
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const lostReply = args.length === 2 && args[1] === "--lost-reply";
  if (lostReply) args.pop();
  const stock = args.length === 1 && /^\d+$/.test(args[0]) ? Number(args[0]) : NaN;
  if (!Number.isSafeInteger(stock) || stock > 10_000) {
    console.error("Usage: node compare.mjs <synthetic stock count from 0 to 10000> [--lost-reply]");
    process.exitCode = 1;
  } else {
    const { matches, deliveries, queued, direct, checkpoints, writes } = await compare(stock, worker, { lostReply });
    if (lostReply) {
      console.log("First continuation accepted, reply lost. Retried the original message.");
      console.log(`Saved trials after each delivery: ${checkpoints.join(" -> ")}. Finished report writes: ${writes}.`);
    }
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
