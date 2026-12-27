import { cronTick } from "./cron.mjs";
import { inventoryInputs } from "./inventory-inputs.mjs";

// Server-only. A secret authenticates delivery. Only deployment configuration
// can enable spending credit on previously approved inventory days.
export function vercelCron(request, env = process.env, load = inventoryInputs) {
  const mode = env.INVENTORY_CRON_MODE ?? "check";
  const advance = mode === "advance-approved";
  return cronTick(
    request,
    env.CRON_SECRET,
    () => {
      if (mode !== "check" && !advance)
        throw Error("Check INVENTORY_CRON_MODE");
      return load(advance, env, { verifyTLS: true });
    },
    { readOnly: !advance, close: true },
  );
}
