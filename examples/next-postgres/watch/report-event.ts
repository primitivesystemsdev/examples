// Optional. In the existing route, keep POST as it is and replace only the GET export.
//   export const GET = (request: Request) => new URL(request.url).searchParams.has("watch")
//     ? reportEvent(request, reports) : reports(request)

const validId = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

function send(name: "pending" | "check", seconds: number) {
  // The response ends after one event. EventSource waits for retry, then reconnects.
  return new Response(`retry: ${seconds * 1000}\nevent: ${name}\ndata: ${name}\n\n`, {
    headers: { "content-type": "text/event-stream", "cache-control": "no-store" },
  });
}

/**
 * Tell a page that already confirmed pending when to call orderReport(id, month).confirm() again.
 * Pass the route's original GET handler as read, so every reconnect rechecks the session and owner.
 */
export async function reportEvent(
  request: Request,
  read: (request: Request) => Promise<Response>,
  reports: "/reports" | "/api/reports" = "/reports",
): Promise<Response> {
  const { pathname, search } = new URL(request.url);
  if (request.method !== "GET" || search !== "?watch=1" ||
      (reports !== "/reports" && reports !== "/api/reports") ||
      !pathname.startsWith(reports + "/") || !validId.test(pathname.slice(reports.length + 1))) {
    // EventSource does not reconnect after a 400.
    return Response.json({ error: "invalid_request" }, {
      status: 400, headers: { "cache-control": "no-store" },
    });
  }

  try {
    const reply = await read(request);
    const retryAfter = reply.headers.get("retry-after") ?? "";
    if (reply.status === 202 && !reply.redirected && /^\d{1,5}$/.test(retryAfter) &&
        /^application\/json\s*(;|$)/i.test(reply.headers.get("content-type") ?? "")) {
      const body = await reply.json() as { status?: unknown } | null;
      // This read knows the ID but not the month. Pending does not prove that the input matches.
      if (body?.status === "pending") return send("pending", Math.max(2, Number(retryAfter)));
    }
  } catch {
    // Treat an unreadable reply like any other reply that is not clearly pending.
  }
  // Check does not mean finished. It covers success, failure, lost access and unknown replies.
  // Only confirm() compares the month and returns the result. Reconnect slowly if the page stays open.
  return send("check", 30);
}
