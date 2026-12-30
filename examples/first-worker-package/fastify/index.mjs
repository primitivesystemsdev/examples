// Register inside the authenticated scope. The app owns each approved snapshot.
export default async function firstWorker(app, { createJobHandler, lookup, selectResult }) {
  if (![createJobHandler, lookup, selectResult].every(fn => typeof fn === "function")) {
    throw new TypeError("Provide createJobHandler, lookup and selectResult functions.");
  }

  app.route({
    method: ["GET", "POST"],
    url: "/report",
    exposeHeadRoute: false,
    bodyLimit: 1,
    async onRequest(request, reply) {
      reply.header("cache-control", "private, no-store");
      const length = request.headers["content-length"];
      if (request.raw.url.includes("?") || request.headers["transfer-encoding"] !== undefined ||
          (length !== undefined && length !== "0")) {
        return reply.code(400).send({ status: "unexpected_input" });
      }
    },
    async handler(request, reply) {
      if (request.body !== undefined) {
        return reply.code(400).send({ status: "unexpected_input" });
      }

      // Only the method crosses the Fetch boundary. Each lookup, including
      // the final access check, uses this request's original Fastify session.
      const handle = createJobHandler({
        lookup: (_, action) => lookup(request, action),
        selectResult,
      });
      const result = await handle(new Request("https://local.invalid/report", { method: request.method }));
      return reply.code(result.status).type("application/json").send(Buffer.from(await result.arrayBuffer()));
    },
  });
}
