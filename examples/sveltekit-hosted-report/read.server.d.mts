export type LatencyCheck =
  | { status: "matched"; requests: number; p95Ms: number; overBudget: number }
  | { status: "missing" | "pending" | "prepared" | "unknown" | "failed" | "different" | "unverified" };

/** Use a read-only key and keep it on the server. */
export type ReadAccess = { owner: string; apiKey: string };

export type LatencyReaderOptions = {
  /** Runs one parameterized SELECT. */
  query: (sql: string, values: string[]) => PromiseLike<{ rows: readonly unknown[] }>;
  /** Looks up the current session's permission for this ID on every call. */
  authorize: (id: string) => ReadAccess | null | PromiseLike<ReadAccess | null>;
};

export function latencyReader(options: LatencyReaderOptions): (id: string) => Promise<LatencyCheck>;
