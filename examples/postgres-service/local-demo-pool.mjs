// Local demo only. One connection to a disposable database over a Unix socket.
import { statSync } from "node:fs";
import { Pool } from "pg";

const database = "primitive_worker_demo";
const host = process.env.PGHOST;
const port = process.env.PGPORT ?? "5432";

function isLocalSocketDirectory(path) {
  if (!path?.startsWith("/")) return false;
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

if (process.env.PGDATABASE !== database ||
    !isLocalSocketDirectory(host) ||
    !/^[1-9]\d{0,4}$/.test(port) || Number(port) > 65535) {
  throw new Error("Check PGDATABASE, the local PGHOST socket directory and PGPORT.");
}

export const pool = new Pool({
  host,
  port: Number(port),
  database,
  ssl: false,
  max: 1,
  connectionTimeoutMillis: 5_000,
  idleTimeoutMillis: 10_000,
  statement_timeout: 30_000,
  query_timeout: 35_000,
});
