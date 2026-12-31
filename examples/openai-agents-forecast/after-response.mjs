// Use the stored Response or its { object, id, status } projection. A verified
// webhook identifies the response to load. It cannot approve a forecast.
export async function queueForecast({ worker, ...request }) {
  const checked = await loadGrant(request);
  if (!checked.ok) return checked;
  return worker.requestJobChecked(checked.grant.key, checked.grant.input);
}

// Use after a lost reply or restart. This only reads and never saves a job.
export async function recoverForecast({ worker, ...request }) {
  const checked = await loadGrant(request);
  if (!checked.ok) return checked;
  return worker.readJobStatusChecked(checked.grant.key, checked.grant.input);
}

async function loadGrant({ response, event, owner, loadApproval }) {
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
  return { ok: true, grant };
}
