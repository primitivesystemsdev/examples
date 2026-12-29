import { readFileSync, writeFileSync } from "node:fs"

// Configure the first role only. Applying a plan replaces the entire role list.
export function firstWorker(current) {
  if (current?.supported !== true || !Array.isArray(current.roles) || current.roles.length ||
      typeof current.deploymentId !== "string" || !current.deploymentId.trim() ||
      typeof current.updatedAt !== "string" || !Number.isFinite(Date.parse(current.updatedAt))) {
    throw Error("Expected an active, supported project with no roles and a current revision")
  }
  return {
    expectedDeploymentId: current.deploymentId,
    expectedUpdatedAt: current.updatedAt,
    roles: [{
      name: "reports",
      kind: "worker",
      command: "exec node first-job/worker.mjs serve --timeout-ms 90000",
      singleton: true,
      stopGracePeriod: "120s",
      health: { kind: "exec", command: "node first-job/worker.mjs summary" },
    }],
  }
}

// Read the CLI's JSON locally. No network calls, shell execution or automatic application.
if (import.meta.main) {
  if (process.argv.length !== 3) throw Error("Usage: node roles.mjs NEW_FILE < current.json")
  let plan
  try {
    plan = firstWorker(JSON.parse(readFileSync(0, "utf8")))
  } catch {
    throw Error("No plan written. Check the role configuration, active release and existing roles.")
  }
  writeFileSync(process.argv[2], JSON.stringify(plan, null, 2) + "\n", { flag: "wx", mode: 0o600 })
}
