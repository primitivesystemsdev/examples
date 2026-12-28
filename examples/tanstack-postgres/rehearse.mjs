// Run from the trusted Start app, even if this file lives outside it.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const mode = process.argv[2];
assert(import.meta.main && process.argv.length === 3 && ["guide", "rehearse"].includes(mode),
  "Choose guide or rehearse from your Start app directory.");
const app = pathToFileURL(resolve("package.json"));
const require = createRequire(app);
const name = "@primitivesystemsdev/first-worker";
const use = name + "#primitive-tanstack-postgres";
const config = JSON.parse(readFileSync(app, "utf8"));
const declares = key => config.devDependencies?.[key] || config.dependencies?.[key];
assert(declares("@tanstack/react-start") && declares(name), "Run from the Start package that declares First Worker.");
const manifest = require.resolve(name + "/package.json");
const root = realpathSync(dirname(manifest));
const installed = require(manifest);
assert.equal(installed.name, name, "Check the installed First Worker package.");
assert(["0.49.0", "0.61.4", "0.61.5"].includes(installed.version),
  "This example supports First Worker 0.49.0, 0.61.4 or 0.61.5. Keep the original worker for saved requests.");

// Resolve the app's dependencies from its own package, without running its entry point.
registerHooks({ resolve(spec, context, next) {
  if (spec === "@tanstack/react-router" || spec === "@tanstack/intent/core") {
    return next(spec, { ...context, parentURL: app.href });
  }
  return next(spec === "../lib/report-access.server" ? spec + ".mjs" : spec, context);
} });

if (mode === "guide") {
  const { listIntentSkills, loadIntentSkill } = await import("@tanstack/intent/core");
  // Intent may report the app's pnpm link while Node resolves its target.
  const samePackage = s => s.packageName === name && realpathSync(s.packageRoot) === root;
  assert(listIntentSkills().skills.some(s => s.use === use && s.packageVersion === installed.version && samePackage(s)),
    "Intent did not list the installed guide. Check the app dependency and intent.skills.");
  const guide = loadIntentSkill(use);
  assert(guide.version === installed.version && samePackage(guide) && !guide.conflict, "Check conflicting installs before continuing.");
  process.stdout.write(guide.content);
} else {
  const tmp = realpathSync(tmpdir());
  assert(!tmp.startsWith(process.cwd() + "/") && tmp !== process.cwd(), "Choose a temporary directory outside the app.");
  const dir = mkdtempSync(join(tmp, "start-report-"));
  try {
    console.log("Temporary exercise directory:", dir);
    execFileSync(process.execPath, [join(root, "examples/first-worker.mjs"), "--init", "--postgres", "--tanstack"],
      { cwd: dir, env: {}, stdio: ["ignore", "ignore", "inherit"] });
    await rehearse(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function rehearse(dir) {
  const file = path => join(dir, path);
  const load = path => import(pathToFileURL(file(path)));
  mkdirSync(file("src/routes"), { recursive: true });
  mkdirSync(file("src/lib"));
  copyFileSync(file("postgres-worker/tanstack/route.ts.template"), file("src/routes/reports.$.ts"));
  copyFileSync(file("postgres-worker/tanstack/client.ts.template"), file("src/lib/order-report.ts"));
  writeFileSync(file("src/lib/report-access.server.mjs"), `
    export const reportOrigin = "https://shop.invalid";
    export const pool = { owner: "demo-alice" };
    export const authorizedReportOwner = async () => pool.owner;
  `);
  const { pool, reportOrigin } = await load("src/lib/report-access.server.mjs");
  const { Route } = await load("src/routes/reports.$.ts");
  const { orderReport } = await load("src/lib/order-report.ts");
  const { buildReport } = await load("postgres-worker/server/report.mts");
  const { workOne } = await load("postgres-worker/server/queue.mjs");

  // One synthetic request. Stand in for PostgreSQL, including the worker claim.
  let job;
  pool.query = async (sql, [owner, id, input, result] = []) => {
    if (sql.startsWith("INSERT INTO")) {
      assert(!job, "Expected only one insert");
      job = { owner, id, input, status: "pending" };
      return { rows: [job] };
    }
    if (sql.startsWith("SELECT input, status")) return { rows: owner === job.owner && id === job.id ? [job] : [] };
    if (sql.includes("WITH next_job AS")) return { rows: [{ ...job, claim_token: "demo" }] };
    if (sql.startsWith("SELECT input FROM")) return { rows: [job] };
    if (sql.includes("FROM primitive_reports.demo_orders")) {
      assert.deepEqual([owner, id], ["demo-alice", "2026-11-01"]);
      const rows = [
        [4200, [4200]], [2599, [2599, 2599]], [6000, [3000, 3000]],
        [1850, [1850, 1850], 1850], [7500, [5000]],
      ];
      return { rows: rows.map(([total_cents, charge_cents, refunded_cents = 0], i) =>
        ({ order_id: "order-" + (1001 + i), total_cents, charge_cents, refunded_cents })) };
    }
    assert(sql.includes("WITH held AS") && result && input === "demo");
    Object.assign(job, { status: "succeeded", result });
    return { rows: [job] };
  };

  const saves = [];
  const { GET, POST } = Route.options.server.handlers;
  const read = () => GET({ request: new Request(reportOrigin + "/reports/november") });
  globalThis.fetch = async (path, init) => {
    assert(["/reports", "/reports/requests/confirm"].includes(path));
    const request = new Request(reportOrigin + path, init);
    request.headers.set("origin", reportOrigin);
    const response = await POST({ request });
    if (path === "/reports") {
      saves.push(response.status);
      throw new Error("Lost reply");
    }
    return response;
  };
  const open = (month = "2026-11") => orderReport("november", month);
  assert.equal((await open().saveOnce()).status, "unknown");
  assert.deepEqual(saves, [202]);
  assert.equal((await open().confirm()).status, "pending");
  console.log("Simulated session and database. Lost the 202 and confirmed the original request is pending.");
  assert.equal((await open("2026-12").confirm()).status, "conflict");
  assert.equal((await workOne(pool, (input, key) => buildReport(pool, input, key))).status, "succeeded");
  pool.owner = "demo-bob";
  assert.equal((await open().confirm()).status, "missing");
  assert.equal((await read()).status, 404);
  pool.owner = "demo-alice";
  const answer = await open().confirm();
  assert.equal(answer.status, "succeeded");
  assert.deepEqual(saves, [202]);
  const receipt = await read();
  assert.equal(receipt.status, 200);
  assert.deepEqual(await receipt.json(), answer);
  assert.equal(answer.result.ordersChecked, 5);
  assert.deepEqual(answer.result.exceptions.map(e => e.differenceCents), [2599, -2500]);
  console.log("One save. One worker pickup. The confirmed result matched GET.");
  console.log("Another account saw no report. The wrong month returned a conflict.", answer.result);
}
