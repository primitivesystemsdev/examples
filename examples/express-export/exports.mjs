import { hash, randomUUID } from "node:crypto";
import express from "express";

// Mount after authentication. The application owns the SQLite connection.
export function exportRouter(db, canExport, { history = false } = {}) {
  if (history && typeof canExport !== "function") throw TypeError("History requires an access check");
  if (canExport === undefined) canExport = () => true;
  // Keep the schema compatible with the pinned first-worker starter.
  db.exec(`CREATE TABLE IF NOT EXISTS exports (
    id TEXT PRIMARY KEY, month TEXT NOT NULL,
    rows INTEGER, bytes INTEGER, sha256 TEXT, csv TEXT
  )`);
  const save = db.prepare("INSERT INTO exports (id, month) VALUES (?, ?) ON CONFLICT(id) DO NOTHING");
  // The worker saves all four fields together. Check for a partial restore
  // without transferring the CSV to the app on every status poll.
  const status = `CASE
    WHEN rows IS NULL AND bytes IS NULL AND sha256 IS NULL AND csv IS NULL THEN 'pending'
    WHEN rows IS NOT NULL AND bytes IS NOT NULL AND sha256 IS NOT NULL AND csv IS NOT NULL THEN 'succeeded'
    END AS status`;
  const read = db.prepare(`SELECT ${status}, month, rows, bytes, sha256 FROM exports WHERE id = ?`);
  // One SELECT keeps the receipt and the stored bytes in the same snapshot.
  const file = db.prepare(`SELECT ${status}, month, bytes, sha256, CAST(csv AS BLOB) AS csv FROM exports WHERE id = ?`);

  const router = express.Router();
  router.use((req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    const owner = req.user?.id;
    if (typeof owner !== "string" || !owner) return res.sendStatus(401);
    res.locals.exportOwner = owner;
    next();
  });

  router.param("key", (req, res, next, key) => {
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(key)) return res.sendStatus(400);
    // Map each user's key into the worker's single 64-character ID space.
    res.locals.exportId = hash("sha256", JSON.stringify([res.locals.exportOwner, key]));
    next();
  });

  // Check current access even if this user already has a receipt.
  async function requireAccess(req, res, next) {
    let allowed;
    try {
      allowed = await canExport(res.locals.exportOwner);
    } catch {
      return res.set("Retry-After", "1").sendStatus(503);
    }
    if (allowed !== true) return res.sendStatus(403);

    // A transaction could start while reading the body or awaiting permission.
    // Keep the transaction check and the following SQLite calls synchronous.
    if (db.isTransaction) return res.set("Retry-After", "1").sendStatus(503);
    next();
  }

  function receipt(row) {
    return row.status === "pending" ? { status: "pending", month: row.month } : row;
  }

  router.put("/:key", express.json({ limit: "1kb" }), requireAccess, (req, res) => {
    const month = req.body?.month;
    if (typeof month !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
        Object.keys(req.body).length !== 1) return res.sendStatus(400);

    const id = res.locals.exportId;
    if (history) saveWithHistory(id, month, res.locals.exportOwner);
    else save.run(id, month);
    const row = read.get(id);
    if (row.month !== month) return res.sendStatus(409);
    if (row.status === null) return res.sendStatus(500);
    res.location(`${req.baseUrl}/${req.params.key}`);
    res.status(row.status === "pending" ? 202 : 200).json(receipt(row));
  });

  router.get("/:key", requireAccess, sendStatus);
  router.get("/:key/file", requireAccess, sendFile);

  function sendStatus(req, res) {
    const row = read.get(res.locals.exportId);
    if (!row) return res.sendStatus(404);
    if (row.status === null) return res.sendStatus(500);
    res.json(receipt(row));
  }

  function sendFile(req, res) {
    const row = file.get(res.locals.exportId);
    if (!row) return res.sendStatus(404);
    if (row.status === null) return res.sendStatus(500);
    if (row.status === "pending") return res.sendStatus(409);
    // Never send a file that contradicts the receipt from the status route.
    if (row.csv?.byteLength !== row.bytes || hash("sha256", row.csv) !== row.sha256) return res.sendStatus(500);
    // Wrap the checked bytes in a Buffer view. Express would copy a Uint8Array.
    const body = Buffer.from(row.csv.buffer, row.csv.byteOffset, row.csv.byteLength);
    res.attachment(`export-${row.month}.csv`).type("text/csv").send(body);
  }

  const saveWithHistory = history && installHistory();

  function installHistory() {
    // Keep the worker table unchanged. A receipt is a read-only reference scoped to one account.
    db.exec(`CREATE TABLE IF NOT EXISTS export_history (
      seq INTEGER PRIMARY KEY, account TEXT NOT NULL, ref TEXT UNIQUE NOT NULL,
      job TEXT UNIQUE NOT NULL REFERENCES exports(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS export_history_account ON export_history(account, seq)`);
    const account = owner => hash("sha256", JSON.stringify([owner]));
    const record = db.prepare("INSERT INTO export_history(account, ref, job) VALUES (?, ?, ?)");
    const find = db.prepare("SELECT seq, job FROM export_history WHERE account = ? AND ref = ?");
    const page = db.prepare(`SELECT ref, month, ${status} FROM export_history JOIN exports ON job = id
      WHERE account = ? AND seq < ? ORDER BY seq DESC LIMIT 21`);

    function loadHistory(req, res, next) {
      const owner = account(res.locals.exportOwner);
      const { before } = req.query;
      if (before !== undefined && typeof before !== "string") return res.sendStatus(400);
      const limit = before === undefined ? Number.MAX_SAFE_INTEGER : find.get(owner, before)?.seq;
      if (!limit) return res.sendStatus(404);
      const entries = page.all(owner, limit);
      const more = entries.length > 20;
      res.locals.history = { entries: entries.slice(0, 20), before: more ? entries[19].ref : null };
      next();
    }
    router.get("/", requireAccess, loadHistory, (_req, res) => {
      const { entries, before } = res.locals.history;
      res.json({ entries: entries.map(({ ref, month }) => ({ ref, month })), before });
    });
    router.get("/saved/list", requireAccess, loadHistory, sendHistoryPage);

    function byReceipt(req, res, next) {
      const row = find.get(account(res.locals.exportOwner), req.params.ref);
      if (!row) return res.sendStatus(404);
      res.locals.exportId = row.job;
      next();
    }
    router.get("/saved/:ref/status", requireAccess, byReceipt, sendStatus);
    router.get("/saved/:ref/file", requireAccess, byReceipt, sendFile);

    return (id, month, owner) => {
      // The pending row is the work item. Both writes commit before the HTTP reply.
      db.exec("BEGIN IMMEDIATE");
      try {
        if (save.run(id, month).changes) record.run(account(owner), randomUUID(), id);
        db.exec("COMMIT");
      } catch (error) {
        if (db.isTransaction) db.exec("ROLLBACK");
        throw error;
      }
    };
  }

  // Another process may hold SQLite's write lock. Don't block the event loop
  // waiting for it. The caller can retry with the same key.
  router.use((error, req, res, next) => {
    if (error.code !== "ERR_SQLITE_ERROR" || error.errcode !== 5) return next(error);
    res.set("Retry-After", "1").sendStatus(503);
  });

  return router;
}

// Render only validated database values. No browser storage or scripts.
function sendHistoryPage(req, res) {
  const { entries, before } = res.locals.history;
  if (entries.some(({ ref, month, status }) =>
    typeof ref !== "string" || !/^[a-f0-9-]{36}$/.test(ref) ||
    typeof month !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
    ![null, "pending", "succeeded"].includes(status)
  )) return res.sendStatus(500);

  const path = req.path.endsWith("/") ? "../" : "./";
  const rows = entries.map(({ ref, month, status }) => {
    const label = `${month} · ${ref.slice(0, 8)}`;
    // A null status means a partial restore. Its receipt and file routes return 500.
    const action = status === null ? "Unavailable" : status === "pending" ? "Pending" :
      `<a href="${path}${ref}/file" aria-label="Download CSV for ${label}">Download CSV</a>`;
    return `<li><strong>${label}</strong> ${action}</li>`;
  });
  res.set("Referrer-Policy", "no-referrer");
  res.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'");
  res.type("html").send(`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>My exports</title>
<style>
  body { max-width: 38rem; margin: 8vh auto; padding: 0 1rem; background: #e6eef7; color: #152d51; font: 1rem/1.6 system-ui }
  ul { padding: 0; background: white; border-radius: .7rem }
  li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .5rem; padding: 1rem; border-bottom: 1px solid #c1d1e5 }
  a { color: #124db1; font-weight: 600 }
</style>
<main><h1>My exports</h1>
${rows.length ? `<p>Newest first. <a href="">Check again</a></p><ul>${rows.join("")}</ul>` :
  "<p>No saved exports here. Check your account before requesting another export.</p>"}
${before ? `<a href="?before=${before}">Older exports</a>` : ""}
</main></html>`);
}
