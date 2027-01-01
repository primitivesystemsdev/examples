import { hash } from "node:crypto";
import express, { type Request, type RequestHandler } from "express";
import { idempotencyMiddleware, type Store } from "express-idempotency-middleware";
import { readJobResult, readJobStatusChecked, requestJobChecked } from "./invoice-worker/first-job/client.mjs";

type Approval = { tenant: string; owner: string; approvedBy: string; input: Uint8Array };
// Authenticate, check current permissions and load the exact approved revision.
// Return null if the caller cannot perform this action. Verify CSRF on saves.
type Lookup = (req: Request, id: string, action: "read" | "save") => Promise<Approval | null>;

export function jobKey(tenant: string, owner: string, id: string) {
  return hash("sha256", JSON.stringify(["invoice-v1", tenant, owner, id]));
}

export function reports(lookup: Lookup, store: Store) {
  const app = express();
  const path = "/reports/:id";
  async function resolve(req: Request, action: "read" | "save") {
    const id = req.params.id;
    if (typeof id !== "string" || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(id)) return null;
    const record = await lookup(req, id, action);
    if (!record?.tenant || !record.owner || !record.approvedBy) return null;
    const { tenant, owner } = record;
    return { id, key: jobKey(tenant, owner, id), scope: JSON.stringify([tenant, owner]), input: Buffer.from(record.input) };
  }

  // Never replay a result. Only the acknowledgement can enter the HTTP cache.
  const approvals = new WeakMap<Request, NonNullable<Awaited<ReturnType<typeof resolve>>>>();
  const authorize: RequestHandler = async (req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    if (req.headers["transfer-encoding"] || Number(req.headers["content-length"] ?? 0) !== 0) {
      res.sendStatus(400);
      return;
    }
    const job = await resolve(req, "save");
    if (!job) { res.sendStatus(404); return; }
    approvals.set(req, job);
    next();
  };
  app.post(path, authorize, idempotencyMiddleware({
    store, namespace: "invoice-v1",
    scope: req => approvals.get(req)!.scope,
    fingerprint: { custom: req => hash("sha256", approvals.get(req)!.input) },
    replay: { headerWhitelist: ["location"] },
  }), async (req, res) => {
    const { key, input, id } = approvals.get(req)!;
    const saved = await requestJobChecked(key, input);
    if (!saved.ok) { res.sendStatus(saved.outcome === "conflict" ? 409 : 503); return; }
    const statusUrl = "/reports/" + id;
    res.location(statusUrl).status(202).json({ statusUrl });
  });

  app.get(path, async (req, res) => {
    res.set("Cache-Control", "private, no-store");
    const job = await resolve(req, "read");
    if (!job) { res.sendStatus(404); return; }
    const found = await readJobStatusChecked(job.key, job.input);
    if (!found.ok) { res.sendStatus(found.outcome === "conflict" ? 409 : 503); return; }
    if (found.receipt.status === "pending") { res.status(202).json({ status: "pending" }); return; }
    const saved = await readJobResult(found.receipt);
    if (!saved.ok) { res.sendStatus(503); return; }
    const { count, total } = (saved.value ?? {}) as { count: number; total: number };
    if (!Number.isSafeInteger(count) || !Number.isSafeInteger(total)) { res.sendStatus(503); return; }
    const current = await resolve(req, "read");
    if (!current || current.key !== job.key || !current.input.equals(job.input)) { res.sendStatus(404); return; }
    res.json({ status: "succeeded", result: { count, total } });
  });
  app.use((_error: unknown, _req: Request, res: express.Response, _next: express.NextFunction) => {
    res.sendStatus(503);
  });
  return app;
}
