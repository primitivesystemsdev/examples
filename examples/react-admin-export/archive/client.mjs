// One fixed archive of the frozen October and November posts, by descending ID.
// The server owns that selection, so grid filters never reach this client.
const path = "/exports/posts.zip";
const has = (response, header, pattern) => pattern.test(response.headers.get(header) ?? "");
const isArchive = (response) => response.status === 200 &&
  has(response, "content-type", /^application\/zip\s*(;|$)/i) &&
  has(response, "content-disposition", /^attachment\s*;\s*filename=("posts\.zip"|posts\.zip)$/i);

export function archiveClient(send) {
  async function read(method) {
    let expected, text;
    try {
      const response = await send(path, { method, cache: "no-store", redirect: "error" });
      if (method === "GET" && isArchive(response)) {
        return { status: "succeeded", blob: await response.blob() };
      }
      if (response.status === 202) expected = "pending";
      if (response.status === 200 && method === "POST") expected = "succeeded";
      if (expected && has(response, "content-type", /^application\/json\s*(;|$)/i)) {
        text = await response.text();
      }
    } catch (cause) {
      // The POST may have been saved. Check once and never resubmit.
      if (method === "POST") return read("GET");
      throw new Error("Archive unconfirmed.", { cause });
    }
    try {
      if (expected && JSON.parse(text).status === expected) return { status: expected };
    } catch { /* Malformed JSON is unconfirmed, not a lost response. */ }
    throw new Error("Archive unconfirmed.");
  }
  return { request: () => read("POST"), check: () => read("GET") };
}
