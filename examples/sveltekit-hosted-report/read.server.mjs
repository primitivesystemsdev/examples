// Server only. Check an approved latency report. Never submit or save anything.
import { reportActions } from "../next-hosted-report/report.mjs";

const count = n => Number.isSafeInteger(n) && n >= 0;

// Require the exact buildReport shape, then return only its three numbers.
function project(result) {
  if (!result || typeof result !== "object" || Array.isArray(result)) return { status: "unverified" };
  const { region, requests, p95Ms, overBudget } = result;
  const credible = Object.keys(result).length === 4 &&
    ["region", "requests", "p95Ms", "overBudget"].every(key => Object.hasOwn(result, key)) &&
    typeof region === "string" && region.trim() !== "" &&
    count(requests) && requests > 0 &&
    Number.isFinite(p95Ms) && p95Ms >= 0 &&
    count(overBudget) && overBudget <= requests;
  return credible ? { status: "matched", requests, p95Ms, overBudget } : { status: "unverified" };
}

// authorize must look up live permission. The helper calls it before reading
// the row and again before returning. It also turns errors into unverified.
export function latencyReader({ query, authorize }) {
  const actions = reportActions(query, (id, action) => action === "check" ? authorize(id) : null);
  return async function check(id) {
    const { status, result } = await actions.check(id);
    return status === "matched" ? project(result) : { status };
  };
}
