import { Pool } from "pg"

// Only postgres[ql]://user:password@host[:port]/database, with reserved characters encoded.
const urlPattern = /^postgres(?:ql)?:\/\/([^\s:@/?#]+):([^\s:@/?#]+)@([a-z0-9.-]+)(?::(\d{1,5}))?\/([^\s/?#]+)$/i
// Two or more DNS labels. The last starts with a letter, which excludes every IPv4 form.
const hostPattern = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/i

function readConnection() {
  try {
    const match = urlPattern.exec(process.env.REPORT_DATABASE_URL ?? "")
    if (!match) throw new Error()
    const [user, password, database] = [match[1], match[2], match[5]].map(decodeURIComponent)
    const host = match[3]
    const port = Number(match[4] ?? 5432)
    if (host.length > 253 || !hostPattern.test(host) || database.includes("/") ||
        port < 1 || port > 65535 ||
        /\p{Cc}/u.test(user + password + database)) throw new Error()
    return { user, password, host, port, database }
  } catch {
    throw new Error("Check worker URL")
  }
}

// Pass the fields directly so URL options cannot change TLS settings.
export const pool = new Pool({
  ...readConnection(), max: 1, ssl: { rejectUnauthorized: true },
  connectionTimeoutMillis: 5000, statement_timeout: 90000, query_timeout: 95000,
})

try {
  const { rows } = await pool.query("SELECT NOT pg_is_in_recovery() AS primary_ok")
  if (rows[0]?.primary_ok !== true) throw new Error()
} catch {
  await pool.end().catch(() => {})
  throw new Error("Check worker connection and primary")
}
