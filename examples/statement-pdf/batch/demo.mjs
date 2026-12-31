import { snapshot } from "../fixture.mjs";
import { runBatch } from "./batch.mjs";

const [action, folder, ...other] = process.argv.slice(2);
if (!folder || other.length || !["start", "resume", "check"].includes(action)) {
  throw Error("Usage: node batch/demo.mjs start|resume|check PRIVATE_FOLDER");
}

// Stand-in for a server lookup. This synthetic operator may see all 200 accounts.
const approved = {
  owner: "demo-operator",
  revision: "november-r1",
  statements: Array.from({ length: 200 }, (_, i) => ({
    month: snapshot.month,
    account: "AC-" + String(10001 + i),
    sites: [snapshot.sites[i % snapshot.sites.length]],
  })),
};

const result = await runBatch(folder, () => approved, action, action === "start" ? 73 : 200);
console.log(JSON.stringify(result));
