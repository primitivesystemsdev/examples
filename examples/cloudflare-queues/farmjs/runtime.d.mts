import type { JobsRuntime, JobsRuntimeError } from "@farm.js/jobs";

export type InventoryRevision = { id: string; owner: string; stock: number };
export type InventoryResult = {
  stock: number;
  trials: number;
  stockouts: number;
  totalShortfall: number;
};

type Query = {
  first(): Promise<unknown>;
  run(): Promise<{ meta: { changes: number } }>;
};
type Bindings = {
  DB: { prepare(sql: string): { bind(...values: unknown[]): Query } };
  REPORTS: { send(message: { id: string }): Promise<unknown> };
};

/** Pass only a request-scoped revision lookup. It must recheck access every time. */
export function inventoryRuntime(
  api: { JobsRuntimeError: typeof JobsRuntimeError },
  bindings: () => Bindings | Promise<Bindings>,
  authorize: (id: string) => Promise<InventoryRevision | null>,
): JobsRuntime;
