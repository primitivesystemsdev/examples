// Mount under /reports after session and CSRF checks, before body parsers.
import { Readable } from "node:stream";
import { exportHandler } from "./route.mjs";

export function postReports(authorize) {
  return async (req, res) => {
    res.set("Cache-Control", "private, no-store");
    const view = req.get("X-Report-View");
    const unknown = () => res.status(409).json({ status: "unconfirmed" });
    if (!view) return unknown();

    const url = new URL(req.url, "https://reports.invalid");
    if (url.pathname !== req.url || req.readableDidRead || req.body !== undefined) {
      return res.status(400).json({ status: "unexpected_request" });
    }
    const init = { method: req.method };
    if (req.method === "POST") {
      init.body = Readable.toWeb(req);
      init.duplex = "half";
    }

    // The header only detects a stale page. The app resolves the account
    // from the authenticated request and checks permissions on every call.
    let approved;
    const handle = exportHandler(async (_, action, month) => {
      const session = await authorize(req, action, month);
      if (session?.view !== view) return null;
      approved = { owner: session.owner, month };
      return session.owner;
    });
    const reply = await handle(new Request(url, init));
    const body = await reply.text();

    // The generated handler already checks read access again for a result.
    // A pending receipt can also outlive the account that requested it.
    if (reply.status === 202) {
      let current;
      try {
        current = await authorize(req, "read", approved.month);
      } catch {
        return res.status(503).json({ status: "unknown" });
      }
      if (current?.view !== view || current.owner !== approved.owner) return unknown();
    }
    res.status(reply.status).set(Object.fromEntries(reply.headers)).end(body);
  };
}
