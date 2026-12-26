// Private server code. The application supplies authentication, authorization
// and CSRF checks. Callers cannot supply an owner, queue key or arbitrary query.
import { createJobHandler } from "./first-job/route.mjs";

export function exportHandler(authorizedOwner) {
  return createJobHandler({
    async lookup(request, action) {
      const { pathname, search } = new URL(request.url);
      const match = /^\/exports\/posts-(2026-1[01])-(ASC|DESC)$/.exec(pathname);
      if (!match || search) return null;
      const [, month, order] = match;
      const owner = await authorizedOwner(request, action, month);
      if (typeof owner !== "string" || !/^[A-Za-z0-9_-]{1,32}$/.test(owner)) return null;
      return {
        key: `published-v1.${owner}.${month}.${order}`,
        input: Buffer.from(JSON.stringify({ month, order })),
      };
    },
    selectResult: csv => csv,
  });
}
