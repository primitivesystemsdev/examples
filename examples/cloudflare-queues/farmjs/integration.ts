import { inventoryRuntime, type InventoryResult } from "./runtime.mjs";

type FarmJobs = Pick<typeof import("@farm.js/jobs"),
  "jobs" | "task" | "defineTasks" | "defineJobsRuntime" | "JobsRuntimeError">;

/** Mount this on the server. Leave Farm.js's generated HTTP routes closed. */
export function inventoryJobs(
  farm: FarmJobs,
  bindings: Parameters<typeof inventoryRuntime>[1],
  authorize: Parameters<typeof inventoryRuntime>[2],
) {
  return farm.jobs({
    runtime: farm.defineJobsRuntime({
      kind: "cloudflare-inventory",
      create: () => inventoryRuntime(farm, bindings, authorize),
    }),
    tasks: farm.defineTasks({
      inventory: farm.task<{ id: string }, InventoryResult>({
        id: "inventory",
        run() {
          // This runtime hands the calculation to a separate Queue consumer.
          throw Error("Use the deployed inventory consumer for this task");
        },
      }),
    }),
  });
}
