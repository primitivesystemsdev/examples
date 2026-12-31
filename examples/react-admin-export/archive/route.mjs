// Mount at a single fixed path. The session must allow both frozen months.
import { createJobHandler } from "./first-job/route.mjs";

export const archiveInput = '{"months":["2026-10","2026-11"],"order":"DESC"}';
export function archiveRoute(authorize) {
  const handle = createJobHandler({
    async lookup(request, action) {
      const { pathname, search } = new URL(request.url);
      if (pathname !== "/exports/posts.zip" || search) return null;
      // The app checks the current session, grant expiry and CSRF on save.
      const owner = await authorize(request, action);
      if (typeof owner !== "string" || !/^[A-Za-z0-9_-]{1,32}$/.test(owner)) return null;
      return { key: `posts-archive-v1.${owner}`, input: Buffer.from(archiveInput) };
    },
    selectResult: base64 => base64,
  });
  return async request => {
    const response = await handle(request);
    if (response.status !== 200) return response;
    const headers = { "cache-control": "private, no-store" };
    if (request.method !== "GET") return Response.json({ status: "succeeded" }, { headers });
    const { result } = await response.json();
    return new Response(Buffer.from(result, "base64"), {
      headers: {
        ...headers,
        "content-type": "application/zip",
        "content-disposition": 'attachment; filename="posts.zip"',
      },
    });
  };
}
