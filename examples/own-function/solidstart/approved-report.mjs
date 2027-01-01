// A SolidStart event adapter. Keep beside report-route.mjs and first-job/ in the app root.
import { createReportHandler } from "./report-route.mjs";

/**
 * lookup runs again before a finished result is returned. Each time, check the session, owner and
 * current approval. For "save", also check CSRF. Return null to refuse.
 *
 * reportId: read from the stored approval, never copied from event.params.
 * key and input: see ApprovedReport in report-route.mjs. Keep URLs and secrets out of both.
 *
 * @typedef {{ request: Request, params: Record<string, string | undefined> }} ReportEvent
 * @typedef {{ reportId: string, key: string, input: Uint8Array }} Approval
 * @typedef {(event: ReportEvent, action: "save" | "read") => Promise<Approval | null | undefined>} LookupApproval
 */

/** @param {LookupApproval} lookup @returns {(event: ReportEvent) => Promise<Response>} */
export function createApprovedReport(lookup) {
  if (typeof lookup !== "function") throw new TypeError("Expected a lookup function.");

  return async function handleEvent(event) {
    const id = event.params.id;
    return createReportHandler(async (_request, action) => {
      if (typeof id !== "string" || !id) return null;
      const approval = await lookup(event, action);
      if (approval?.reportId !== id) return null;
      // Forward these two fields only. Anything else in the record stays in the app.
      return { key: approval.key, input: approval.input };
    })(event.request);
  };
}
