// Use the stored Response or its { object, id, status } projection. A verified
// webhook identifies the response to load. It cannot approve a forecast.
export async function queueForecast({ response, event, owner, loadApproval, worker }) {
  const { id, status } = response ?? {};
  if (response?.object !== "response" || typeof id !== "string" || !id ||
      (event !== undefined && (event?.type !== "response.completed" || event.data?.id !== id))) {
    return { ok: false, outcome: "unmatched" };
  }
  if (status === "queued" || status === "in_progress") return { ok: false, outcome: "wait" };
  if (status !== "completed") return { ok: false, outcome: "stopped" };

  // Use one app-owned key for this approved revision across all deliveries.
  if (typeof owner !== "string" || !owner) return { ok: false, outcome: "denied" };
  const grant = await loadApproval(owner, id);
  if (grant?.approved !== true || grant.owner !== owner || grant.responseId !== id) {
    return { ok: false, outcome: "denied" };
  }
  return worker.requestJobChecked(grant.key, grant.input);
}
