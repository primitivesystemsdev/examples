// src/app/api/reports/[[...path]]/route.ts
import { and, eq } from "drizzle-orm";
import { boolean, pgSchema, text, varchar } from "drizzle-orm/pg-core";
import { Pool } from "pg";

import { env } from "~/env";
import { reportPath } from "~/lib/order-report";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { handleReportRequest } from "../../../../../postgres-worker/server/route.mjs";

export const runtime = "nodejs";

// grants.sql owns this table outside the generated T3 schema.
const grants = pgSchema("primitive_reports").table("report_grants", {
  userId: varchar("user_id", { length: 255 }).primaryKey(),
  owner: text("owner").notNull(),
  enabled: boolean("enabled").notNull(),
});

// T3's postgres.js client handles access. The queue expects a node-postgres pool.
function createPool() {
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 2,
    connectionTimeoutMillis: 5000,
  });
  pool.on("error", () => console.error("Idle report connection closed."));
  return pool;
}

const local = globalThis as typeof globalThis & { t3ReportPool?: Pool };
const pool = local.t3ReportPool ?? createPool();
if (env.NODE_ENV !== "production") local.t3ReportPool = pool;

function deny(status: 401 | 403 | 503) {
  return Response.json(
    status === 503
      ? { status: "unknown" }
      : { error: status === 401 ? "unauthenticated" : "forbidden" },
    { status, headers: { "cache-control": "no-store" } },
  );
}

async function reports(request: Request) {
  if (!env.DATABASE_URL || reportPath !== "/api/reports") return deny(503);
  if (request.method === "POST") {
    const origin = request.headers.get("origin");
    if (!origin || origin === "null" || origin !== process.env.REPORT_ORIGIN) {
      return deny(403);
    }
  }

  try {
    const session = await auth();
    const id = session?.user?.id;
    if (!id) return deny(401);
    const [grant] = await db
      .select({ owner: grants.owner })
      .from(grants)
      .where(and(eq(grants.userId, id), eq(grants.enabled, true)));
    if (!grant) return deny(403);

    // Keep the original bytes for input validation and confirmation.
    return await handleReportRequest(request, grant.owner, pool, reportPath);
  } catch {
    return deny(503);
  }
}

export { reports as GET, reports as POST };
