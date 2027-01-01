import { randomUUID } from "node:crypto";
import { getRun, start } from "workflow/api";
import { inventory } from "./inventory";
import { isTransient, readRun } from "./saved";
import { find, withStore } from "./store";

// A server handler supplies owner from its session, never the request body.
// request identifies one deliberate action and survives a lost HTTP response.
export async function submit(owner: string, request: string, stock: number) {
  if (!owner?.trim() || !request?.trim() || !Number.isInteger(stock) || stock < 0 || stock > 10_000) {
    return new Response(null, { status: 400 });
  }
  const ticket = randomUUID();
  const inserted = withStore(db => db.prepare(
    `INSERT INTO requests (owner, request, stock, ticket, created)
     VALUES (?, ?, ?, ?, ?) ON CONFLICT(owner, request) DO NOTHING`
  ).run(owner, request, stock, ticket, Date.now()).changes);
  if (!inserted) {
    const saved = find(owner, request);
    if (saved?.stock !== stock) return new Response(null, { status: 409 });
    if (!saved.workflow) return Response.json({ state: "start_unconfirmed" }, { status: 503 });
  } else {
    // If start loses its acknowledgement, the first step also saves this ID.
    const run = await start(inventory, [ticket]).catch(() => null);
    if (!run) return Response.json({ state: "start_unconfirmed" }, { status: 503 });
    withStore(db => db.prepare("UPDATE requests SET workflow = ? WHERE ticket = ?")
      .run(run.runId, ticket));
  }
  return Response.json({ request }, { status: 202 });
}

export async function status(owner: string, request: string) {
  if (!owner?.trim()) return new Response(null, { status: 401 });
  const row = find(owner, request);
  if (!row) return new Response(null, { status: 404 });
  if (!row.workflow) return Response.json({ state: "start_unconfirmed" });
  const run = getRun<typeof inventory>(row.workflow);
  const state = await run.status;
  return Response.json({
    state,
    receipt: row.receipt,
    ...(state === "completed" ? { result: await run.returnValue } : {}),
  });
}

// Reads the saved job once, even after the workflow has stopped polling.
export async function checkSaved(owner: string, request: string) {
  const headers = { "Cache-Control": "private, no-store" };
  const unconfirmed = { state: "check_unconfirmed" };
  if (!owner?.trim()) return new Response(null, { status: 401, headers });
  try {
    const row = find(owner, request);
    if (!row) return new Response(null, { status: 404, headers });
    if (!row.receipt) return Response.json(unconfirmed, { status: 503, headers });
    const result = await readRun(row.receipt);
    if (!result) return Response.json({ outcome: "still_pending" }, { status: 202, headers });
    return Response.json(result, { headers });
  } catch (error) {
    return Response.json(unconfirmed, { status: isTransient(error) ? 503 : 502, headers });
  }
}
