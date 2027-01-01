// Optional. Import after from "next/server" and call this at the end of the authenticated route.
// return recordPending(request, await handleReportRequest(request, owner, pool), after, record);
type PendingEvent = "report_submission_pending";
type RecordEvent = (event: PendingEvent) => unknown;

// Built outside recordPending so the helper only closes over the event recorder.
function pendingCallback(record: RecordEvent) {
  return async () => {
    try {
      await record("report_submission_pending");
    } catch {
      // Losing an event is fine. The job is already saved.
    }
  };
}

/** A repeated submission can produce another pending response. Events can be lost. */
export function recordPending(
  request: Request,
  response: Response,
  after: (callback: () => Promise<void>) => void,
  record: RecordEvent,
  reports: "/reports" | "/api/reports" = "/reports",
): Response {
  try {
    // Confirm also returns 202 to a POST, so match the exact path.
    if ((reports === "/reports" || reports === "/api/reports") &&
        response.status === 202 && request.method === "POST" &&
        new URL(request.url).pathname === reports) after(pendingCallback(record));
  } catch {
    // Scheduling must never change the reply.
  }
  return response;
}
