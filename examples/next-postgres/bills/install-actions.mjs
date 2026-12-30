// Run from the Next.js package. Never import application code during setup.
import { hash } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";

const text = name => readFileSync(new URL(name, import.meta.url), "utf8");

function check(path, kind, optional = false) {
  const info = lstatSync(path, { throwIfNoEntry: false });
  if (!info && optional) return false;
  if (!(kind === "dir" ? info?.isDirectory() : info?.isFile())) {
    throw new Error(`Expected a regular ${kind} at ${path}. No links.`);
  }
  return true;
}

// Require this checkout's bundled bills query and its generated queue, not
// the month-end queue or an edited query that happens to use the same export.
function checkWorker() {
  check("postgres-worker", "dir");
  const server = "postgres-worker/server";
  check(server, "dir");
  const query = text("../../postgres-report/compose/bills.mts");
  const sha256 = hash("sha256", query);
  const schema = "primitive_app_" + hash("sha256", `v1:${sha256}:buildReport`).slice(0, 32);
  const queue = text("../../postgres-worker/queue.mjs").replaceAll("primitive_reports", schema);
  const files = {
    "query.mts": query,
    "job.json": JSON.stringify({ exportName: "buildReport", sha256, schema }, null, 2) + "\n",
    "queue.mjs": queue + `\nexport const reportSchema = "${schema}";\n`,
    "queue.d.mts": text("../../postgres-worker/queue.d.mts") + "\nexport const reportSchema: string;\n",
    "schema.sql": text("../../postgres-worker/schema.sql").replaceAll("primitive_reports", schema),
  };
  for (const [file, expected] of Object.entries(files)) {
    const path = server + "/" + file;
    check(path, "file");
    if (lstatSync(path).size !== Buffer.byteLength(expected) || !readFileSync(path).equals(Buffer.from(expected))) {
      throw new Error(`Check the original --bills worker. ${path} differs. Do not regenerate to recover a job.`);
    }
  }
}

export function installActions(args) {
  check("package.json", "file");
  const root = check("app", "dir", true);
  const src = check("src", "dir", true) && check("src/app", "dir", true);
  if (root === src) throw new Error("Use a package with exactly one of app or src/app.");
  const app = src ? "src/app" : "app";
  const lib = src ? "src/lib" : "lib";
  check(lib, "dir");
  check(lib + "/billing.ts", "file");
  if (readdirSync(lib).some(name => /^billing(?:\.|$)/i.test(name) && name !== "billing.ts")) {
    throw new Error("Ambiguous billing import. Review your adapter manually.");
  }
  const dest = app + "/_bills";
  if (readdirSync(app).some(name => /^_bills(?:\.|$)/i.test(name))) {
    throw new Error(`${dest} already exists or conflicts. Keep the original files.`);
  }
  checkWorker();
  const target = (src ? "../../../" : "../../") + "postgres-worker/server/queue.mjs";
  const overdue = text("overdue.ts").replace('"../../postgres-worker/queue.mjs"', JSON.stringify(target));
  if (!overdue.includes(JSON.stringify(target))) throw new Error("Check the queue import.");
  const files = {
    "actions.ts": text("actions.ts.template"),
    "overdue.ts": overdue,
    "saved.ts": text("saved.ts"),
    "SavedBills.tsx": text("SavedBills.tsx"),
  };
  if (!args.length) {
    return `Plan only. ${dest}/: ${Object.keys(files).join(", ")}. Review ${lib}/billing.ts. To create, append --write ${dest}`;
  }
  if (args.length !== 2 || args[0] !== "--write" || args[1] !== dest) {
    throw new Error("Run without arguments first. Use the exact planned folder.");
  }
  mkdirSync(dest, { mode: 0o700 });
  for (const [file, source] of Object.entries(files)) {
    writeFileSync(dest + "/" + file, source, { flag: "wx", mode: 0o600 });
  }
  return `Created ${dest}/. Review and typecheck before connecting a page. No request or worker started.`;
}

if (import.meta.main) {
  try {
    console.log(installActions(process.argv.slice(2)));
  } catch (error) {
    console.error(error.code ? "Check the app and any partial output. Keep existing files." : error.message);
    process.exitCode = 1;
  }
}
