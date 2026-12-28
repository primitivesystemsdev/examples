import { backlogRoute } from "../../next-postgres/backlog/handler.ts";
import { Router } from "express";

function deny(res, status) {
  res.status(status).set("Cache-Control", "private, no-store").json({ status: "denied" });
}

// authorize(req, id, action) checks the session and saved approval on each call.
export function backlogRouter(pool, origin, authorize) {
  const router = Router();

  // Express normally answers HEAD and OPTIONS automatically.
  router.all("/:id", async (req, res) => {
    if (req.method !== "GET" && req.method !== "POST") {
      return deny(res.set("Allow", "GET, POST"), 405);
    }

    const route = backlogRoute(pool, origin, (id, action) => authorize(req, id, action));
    // The shared handler only needs the method, Origin and route parameter.
    const request = new Request("https://reports.invalid/", {
      method: req.method, headers: { origin: req.get("origin") ?? "" },
    });
    const response = await route(request, { params: Promise.resolve({ id: req.params.id }) });
    res.status(response.status);
    res.setHeaders(response.headers);
    // res.send can turn a conditional GET into a 304 without a body.
    res.end(await response.text());
  });

  // An invalid escape in the ID can fail before Express calls the route.
  router.use((error, req, res, next) => {
    if (error instanceof URIError) return deny(res, 403);
    next(error);
  });
  return router;
}
