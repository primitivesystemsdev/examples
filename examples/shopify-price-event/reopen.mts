// Offline sample only. Recreate the same delivery but replace submission with
// a read-only check of the ID, projected prices and original job definition.
import { readJobResult, readJobStatusChecked, type Receipt } from "./first-job/client.mjs";
import { priceAction } from "./price-action.mts";
import { delivery, scope } from "./sample.mts";

const observed: { receipt?: Receipt } = {};
const check = priceAction(scope, async () => delivery(), async (...args) => {
  const saved = await readJobStatusChecked(...args);
  if (saved.ok) observed.receipt = saved.receipt;
  return saved;
});
const request = new Request("https://example.invalid/webhooks/products/update", { method: "POST" });
const response = await check({ request });

if (!response.ok || !observed.receipt) {
  console.error(response.status === 409
    ? "The saved delivery differs. Keep the original worker and sample together."
    : "Could not confirm this delivery. Check the original folder and disk. Do not save it again.");
  process.exitCode = 1;
} else if (observed.receipt.status === "pending") {
  console.log("Pending. Check whether a worker is already running.");
} else {
  const read = await readJobResult(observed.receipt);
  const result = read.ok ? read.value : null;
  if (!result || typeof result !== "object" || !("combinations" in result) ||
      !("belowHalf" in result) || !Number.isSafeInteger(result.combinations) ||
      !Number.isSafeInteger(result.belowHalf)) throw new Error("Could not verify the saved summary.");
  console.log(`${result.belowHalf} of ${result.combinations} combinations below half.`);
}
