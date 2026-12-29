function requireCount(ok, message) {
  if (!ok) throw new RangeError(message);
}

// Scenario from caller-supplied evidence. This does not verify a receipt.
export function compareChargeAndHold({
  verifiedCostMicroUsd,
  maxCreditMicroUsd,
  runs,
  overlappingHolds,
}) {
  for (const n of [verifiedCostMicroUsd, maxCreditMicroUsd, runs, overlappingHolds])
    requireCount(Number.isSafeInteger(n) && n >= 0, "Pass four nonnegative safe whole numbers.");
  requireCount(
    maxCreditMicroUsd > 0 && runs > 0 && overlappingHolds > 0,
    "The review maximum and run counts must be positive.",
  );
  requireCount(overlappingHolds <= runs, "overlappingHolds cannot exceed runs.");
  requireCount(
    verifiedCostMicroUsd <= maxCreditMicroUsd,
    "The verified charge cannot exceed the review maximum.",
  );
  const periodChargeMicroUsd = verifiedCostMicroUsd * runs;
  const overlappingCreditMicroUsd = maxCreditMicroUsd * overlappingHolds;
  requireCount(
    Number.isSafeInteger(periodChargeMicroUsd) &&
      Number.isSafeInteger(overlappingCreditMicroUsd),
    "The result exceeds the safe whole-number range.",
  );
  return { periodChargeMicroUsd, overlappingCreditMicroUsd };
}
