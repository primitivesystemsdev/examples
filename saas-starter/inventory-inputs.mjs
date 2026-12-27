import { Jobs } from "@primitivesystems/sdk";
import postgres from "postgres";
import { z } from "zod";

const id = z.int32().positive();
const windowConfig = z.strictObject({
  who: z.strictObject({ user: id, team: id, membership: id }),
  from: z.iso.date(),
  through: z.iso.date(),
});

// Server-only. Validate the fixed selection before opening a client.
export function inventoryInputs(
  advance,
  env = process.env,
  { verifyTLS = false } = {},
) {
  const { POSTGRES_URL, INVENTORY_WINDOW } = env;
  const db = new URL(POSTGRES_URL);
  if (
    !["postgres:", "postgresql:"].includes(db.protocol) ||
    (!db.hostname && !env.PGHOST?.startsWith("/"))
  )
    throw Error("Check POSTGRES_URL");
  const range = windowConfig.parse(JSON.parse(INVENTORY_WINDOW));
  const span = Date.parse(range.through) - Date.parse(range.from);
  if (range.from < "2000-01-01" || span < 0 || span > 30 * 86400000)
    throw Error("Check the 1 to 31 day window");

  let jobs;
  if (advance === true) {
    const { JOBS_API_URL, JOBS_API_KEY } = env;
    if (
      JOBS_API_URL !== "https://primitivesystems.dev" ||
      !/^[!-~]+$/.test(JOBS_API_KEY ?? "")
    )
      throw Error("Check Jobs configuration");
    jobs = new Jobs({
      baseUrl: JOBS_API_URL,
      apiKey: JOBS_API_KEY,
      retries: 0,
      timeoutMs: 5000,
    });
  }
  const sql = postgres(POSTGRES_URL, {
    // The local proof uses a Unix socket. Vercel uses a remote primary.
    ...(verifyTLS && db.hostname ? { ssl: { rejectUnauthorized: true } } : {}),
    max: 1,
    connect_timeout: 5,
    connection: { statement_timeout: 5000 },
    onnotice() {},
  });
  return { ...range, sql, jobs, close: () => sql.end({ timeout: 5 }) };
}
