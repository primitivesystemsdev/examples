type TrialServer = {
  reportOrigin: string | undefined;
  query(sql: string, values: unknown[]): Promise<{ rows: unknown[] }>;
  authorize(request: Request, id: string, action: "check" | "approve"):
    Promise<{ owner: string; apiKey: string } | null>;
};

export function handleTrial(request: Request, server: TrialServer): Promise<Response>;

export function initialReview(request: Request, server: Pick<TrialServer, "authorize" | "query">,
  id: string | undefined, expected: string | undefined,
): Promise<{ id: string; review: import("./TrialPanel.jsx").TrialReview } | null>;
