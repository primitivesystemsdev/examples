// Emit the compiled TanStack add-on. Keep the CLI's queue, schema and query together.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
function rewrite(path, from, to) {
  const source = read(path);
  assert.equal(source.split(from).length, 2, "Review the import in " + path);
  return source.replace(from, to);
}

function workerFiles() {
  const root = mkdtempSync(join(tmpdir(), "bills-addon-"));
  try {
    const cli = fileURLToPath(new URL("../../first-worker.mjs", import.meta.url));
    execFileSync(process.execPath, [cli, "--init", "--postgres", "--bills"], {
      cwd: root, env: {}, stdio: ["ignore", "pipe", "inherit"],
    });
    const names = [
      "LICENSE", "README.md", "package.json", "check-job-input.mjs",
      "server/queue.d.mts", "server/queue.mjs", "server/schema.sql", "server/job.json",
      "server/query.mts", "server/service.mjs", "server/read.mjs", "server/report.mjs",
      "server/pool.mjs", "server/demo.mjs",
    ];
    return Object.fromEntries(names.map(name => {
      const path = "postgres-worker/" + name;
      // Blank projects omit files named demo.*. The operator needs this
      // command to submit and confirm a request without a browser.
      const target = path === "postgres-worker/server/demo.mjs"
        ? "postgres-worker/server/request.mjs" : path;
      const contents = readFileSync(join(root, path), "utf8");
      return [target, name === "README.md" || name === "server/demo.mjs"
        ? contents.replaceAll("demo.mjs", "request.mjs") : contents];
    }));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const addOn = {
  id: "postgres-bills",
  name: "Overdue bills with PostgreSQL",
  version: "0.1.0",
  description: "Save one request, check it after a lost reply and calculate the count in a worker.",
  license: "MIT",
  type: "add-on",
  phase: "add-on",
  category: "tooling",
  modes: ["file-router"],
  readme: "## Overdue bills\n\n[Try a lost reply locally](bills-check/README.md). The app routes deny access until you connect your session and database.",
  packageAdditions: { scripts: { "test:bills": "node bills-check/check.mjs" } },
  files: {
    ...workerFiles(),
    "src/routes/api.bills.$id.ts": read("../api.bills.$id.ts"),
    "src/routes/api.bills.$id.start.ts": read("../api.bills.$id.start.ts"),
    "src/lib/bills-access.server.ts": read("access.ts.template"),
    "src/lib/bills.server.ts": rewrite("../bills.ts",
      '"../next-postgres/bills/overdue.ts"', '"./overdue.server.ts"')
      .replace(/^\/\/ For src\/lib\/bills\.server\.ts,[^\n]*\n\/\/ of overdue\.ts,[^\n]*\n/, ""),
    "src/lib/overdue.server.ts": rewrite("../../next-postgres/bills/overdue.ts",
      '"../../postgres-worker/queue.mjs"', '"../../postgres-worker/server/queue.mjs"'),
    "src/components/bills/check-bills.ts": read("../check-bills.ts"),
    "src/components/bills/saved.ts": read("../../next-postgres/bills/saved.ts"),
    "src/components/bills/SavedBills.tsx": rewrite("../../next-postgres/bills/SavedBills.tsx",
      '"./actions"', '"./check-bills"'),
    "bills-check/check.mjs": read("check.mjs.template"),
    "bills-check/sample-totals.mjs": rewrite("../../sample-totals.mjs",
      '"./check-job-input.mjs"', '"../postgres-worker/check-job-input.mjs"'),
    "bills-check/README.md": read("trial.md.template"),
    "bills-check/package.json": read("../../postgres-report/pglite/package.json"),
    "bills-check/package-lock.json": read("../../postgres-report/pglite/package-lock.json"),
    "bills-check/_dot_gitignore": "node_modules/\n",
  },
  deletedFiles: [],
};

const output = JSON.stringify(addOn, null, 2) + "\n";
if (process.argv.length === 2) process.stdout.write(output);
else if (process.argv.length === 4 && process.argv[2] === "--check") {
  assert.ok(readFileSync(process.argv[3], "utf8") === output, "Rebuild add-on.json from the worker and routes");
} else throw Error("Use node build.mjs or node build.mjs --check path/to/add-on.json");
