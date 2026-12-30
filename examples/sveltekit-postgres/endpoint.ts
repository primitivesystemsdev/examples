type ReportEndpoint<E> = {
  /** Exact browser origin from server configuration, never from the request. */
  origin: string;
  /** Check session and permission without reading the body. Return a stable owner or null. */
  authorize: (event: E) => Promise<string | null>;
  /** Call handleReportRequest with the app's pool. It rejects a null owner. */
  handle: (request: Request, owner: string | null) => Promise<Response>;
};

const refuse = (status: number, body: object) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

export function createReportEndpoint<E extends { request: Request }>(
  { origin, authorize, handle }: ReportEndpoint<E>,
) {
  return async (event: E): Promise<Response> => {
    const { request } = event;
    if (request.method === "POST") {
      const caller = request.headers.get("origin");
      if (!caller || caller === "null" || caller !== origin) return refuse(403, { error: "forbidden" });
    }

    // Recheck access on every request, including confirmations and status reads.
    let owner: string | null;
    try {
      owner = await authorize(event);
    } catch {
      return refuse(503, { status: "unknown" });
    }
    // Pass the original request so the handler can count and check its bytes.
    return handle(request, owner);
  };
}
