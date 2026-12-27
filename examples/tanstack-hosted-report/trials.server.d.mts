export function handleTrial(request: Request, server: {
  reportOrigin: string | undefined;
  query(sql: string, values: unknown[]): Promise<{ rows: unknown[] }>;
  authorize(request: Request, id: string, action: "check" | "approve"):
    Promise<{ owner: string; apiKey: string } | null>;
}): Promise<Response>;
