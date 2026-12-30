// Aider's /run starts at the repository root. Never guess which package serves the page.
import { spawnSync } from "node:child_process";
import { lstatSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const planner = fileURLToPath(new URL("../next-postgres/plan-route.mjs", import.meta.url));
const stop = "No setup authorized. For a saved request, keep the original worker, route and database. Check the same ID without submitting again.";

export function review(root, args) {
  const refuse = (reason) => ({ status: 2, text: `Stop. ${reason} ${stop}` });
  if (args.length !== 1) return refuse("Choose one package, e.g. apps/web or . for the root.");
  let cwd = root;
  try {
    if (args[0] !== ".") {
      for (const part of args[0].split("/")) {
        if (!/^[\w-][\w.-]*$/.test(part)) return refuse("Use a relative package path without links or traversal.");
        cwd = join(cwd, part);
        if (!lstatSync(cwd).isDirectory()) return refuse("Check the package path for links or files.");
      }
    }
    // Keep diagnostics, absolute paths and environment settings out of chat.
    const { status, stdout } = spawnSync(process.execPath, ["--max-old-space-size=98", planner, "--json"], {
      cwd, env: {}, encoding: "utf8", timeout: 5000, maxBuffer: 16384,
    });
    const plan = JSON.parse(stdout);
    if (plan.schemaVersion !== 1 || plan.stop !== true || plan.setupAuthorized !== false) {
      return refuse("Check the planner version.");
    }
    if (status === 2 && plan.ok === false && /^REFUSED_[A-Z_]+$/.test(plan.code)) {
      return refuse(`${plan.code}. Inspect the layout locally.`);
    }
    if (status !== 0 || plan.ok !== true) return refuse("Check the planner output locally.");
    if (plan.workerStatus === "existing" && plan.nextStep === "REVIEW_EXISTING_WORKER") {
      return { status: 0, text: `Keep the existing postgres-worker. Skip setup. ${stop}` };
    }
    const mount = plan.code === "PLAN_REPORTS" ? "/reports"
      : plan.code === "PLAN_API_REPORTS" ? "/api/reports" : null;
    const route = `${plan.layout}${mount}/[[...path]]/route.ts`;
    if (!mount || plan.reportPath !== mount || plan.workerStatus !== "missing" ||
        plan.nextStep !== "REVIEW_BEFORE_SETUP" || !["app", "src/app"].includes(plan.layout) ||
        plan.route !== route) {
      return refuse("Review the route by hand.");
    }
    const page = mount === "/api/reports" ? "Keep the existing /reports page. " : "";
    return {
      status: 0,
      text: `${page}Review ${mount} for the monthly worker at ${route}. Check rewrites, session, owner, origin and shared PostgreSQL primary. ${stop}`,
    };
  } catch {
    return refuse("Check the package path and planner locally.");
  }
}

if (import.meta.main) {
  const { status, text } = review(process.cwd(), process.argv.slice(2));
  console.log(text);
  process.exitCode = status;
}
