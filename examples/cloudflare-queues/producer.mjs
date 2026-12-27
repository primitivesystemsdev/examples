// Call these from trusted server code. It assigns the id to one owner and stock
// before the request, and takes owner from the session. Rows here are local only.
function validate({ id, owner, stock }) {
  if (typeof id !== "string" || !/^[a-f0-9]{32}$/.test(id)) throw new TypeError("Invalid report id");
  if (typeof owner !== "string" || !owner.trim()) throw new TypeError("Invalid owner");
  if (!Number.isInteger(stock) || stock < 0 || stock > 10_000) throw new TypeError("Invalid stock");
  return [id, owner, stock];
}

// Returns "sent" once, then "exists" for the same input. If this throws, the row
// may be saved and the message may be queued. Keep the id and call checkReport.
export async function saveAndSend(env, input) {
  const values = validate(input);
  const saved = await env.DB.prepare(`
    INSERT INTO reports(id, owner, stock) VALUES(?, ?, ?) ON CONFLICT(id) DO NOTHING
  `).bind(...values).run();

  if (!saved.meta.changes) {
    const same = await env.DB.prepare(`
      SELECT id FROM reports WHERE id=? AND owner=? AND stock=?
      AND version IS NULL AND run_id IS NULL
    `).bind(...values).first();
    if (!same) throw new Error("Report id does not match this local request");
    return "exists";
  }

  await env.REPORTS.send({ id: values[0] });
  return "sent";
}

// Takes only the database, so a lookup cannot dispatch. Returns null for another
// owner. Once phase is "done", readReport in worker.mjs returns the numbers.
export function checkReport(db, owner, id) {
  return db.prepare(`
    SELECT stock, phase, trials FROM reports WHERE owner=? AND id=?
      AND version IS NULL AND run_id IS NULL
  `).bind(owner, id).first();
}

// Resends the original id only for a matching, unfinished local row. This may
// duplicate a message that did arrive. The worker's checkpoint makes that safe.
export async function requeue(env, input) {
  const values = validate(input);
  const row = await env.DB.prepare(`
    SELECT id FROM reports WHERE id=? AND owner=? AND stock=?
    AND phase='ready' AND version IS NULL AND run_id IS NULL
  `).bind(...values).first();
  if (!row) return false;
  await env.REPORTS.send({ id: row.id });
  return true;
}
