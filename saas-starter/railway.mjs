// Server command for one fixed, authorized window. With no arguments it
// reads only Postgres. --advance-approved can spend credit on approved days.
import { dailyReport } from "./daily-inventory.mjs";
import { inventoryInputs } from "./inventory-inputs.mjs";
import { runOnce } from "./report-once.mjs";

async function main(args) {
  const advance = args.length === 1 && args[0] === "--advance-approved";
  let config;
  try {
    if (args.length && !advance) throw Error("Unexpected arguments");
    config = inventoryInputs(advance);
  } catch {
    return { state: "invalid_config", exitCode: 1 };
  }
  const read = (sql, _jobs, who, from, through) =>
    dailyReport(sql, who, from, through);
  return runOnce(() => config, advance ? {} : { advance: read });
}

const { state, exitCode } = await main(process.argv.slice(2));
console.log(state);
process.exitCode = exitCode;
