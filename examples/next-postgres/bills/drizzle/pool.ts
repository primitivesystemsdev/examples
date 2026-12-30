// Server only. The application must verify the primary, role and parser settings.
import { Pool } from "pg";

export function billingPool(db: { readonly $client: Pool }): Pool {
  const pool = db.$client;
  if (!(pool instanceof Pool)) {
    throw new TypeError("Expected Drizzle with a node-postgres pool.");
  }
  return pool;
}
