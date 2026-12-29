import { closeSync, constants, fstatSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { createJobHandler, type JobHandlerOptions, type JobResult } from "./first-job/route.mjs";
import { maxPoints, point, type exportEvents } from "./events.mts";

function selectResult(value: unknown): JobResult {
  const result = value as ReturnType<typeof exportEvents>;
  if (typeof result?.matched === "number" && Number.isSafeInteger(result.matched) && result.matched > maxPoints) {
    return { matched: result.matched };
  }
  if (result?.type !== "FeatureCollection" || !Array.isArray(result.features) || result.features.length > maxPoints) {
    throw new Error("Invalid export.");
  }
  const features = result.features.map(({ type, id, geometry, properties }) => {
    if (type !== "Feature" || geometry.type !== "Point") throw new Error("Invalid feature.");
    return point(id, properties.source, properties.time, geometry.coordinates);
  });
  return { type: "FeatureCollection", features };
}

export function createDownload(lookup: JobHandlerOptions["lookup"]) {
  const job = createJobHandler({ lookup, selectResult });
  return async (request: Request) => {
    const response = await job(request);
    if (response.status !== 200) return response;
    const { result } = await response.json() as { result: ReturnType<typeof exportEvents> };
    const headers = { "cache-control": "private, no-store" };
    if ("matched" in result) {
      return Response.json({ status: "narrow_view", matched: result.matched, limit: maxPoints },
        { status: 422, headers });
    }
    return new Response(JSON.stringify(result), { headers: {
      ...headers,
      "content-type": "application/geo+json",
      "content-disposition": 'attachment; filename="events.geojson"',
    } });
  };
}

function checkDownload(content: string) {
  try {
    const fd = openSync("events.geojson", constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const file = fstatSync(fd);
      const expected = Buffer.from(content);
      if (file.isFile() && file.size === expected.length && readFileSync(fd).equals(expected)) {
        console.log("Verified events.geojson against the saved export.");
        return;
      }
    } finally {
      closeSync(fd);
    }
  } catch {
    // Keep local paths and file contents out of diagnostics.
  }
  console.error("Could not verify events.geojson. Keep the file and check the original request.");
  process.exitCode = 1;
}

// Synthetic approval for one CLI user. Never mount this lookup on a server.
if (import.meta.main) {
  const [, , method, option] = process.argv;
  if (method !== "GET" && method !== "POST") throw new Error("Choose GET or POST.");
  if (process.argv.length > 4 || (option !== undefined && (
    method !== "GET" || (option !== "--save" && option !== "--check")
  ))) throw new Error("Use GET, GET --save, GET --check or POST.");
  const download = createDownload(() => ({
    key: "map-1", input: readFileSync(new URL("./approved.json", import.meta.url)),
  }));
  const response = await download(new Request("https://app.test/exports/map-1", { method }));
  if (response.status === 200) {
    const content = await response.text();
    if (option === "--save") {
      try {
        writeFileSync("events.geojson", content, { flag: "wx", mode: 0o600 });
      } catch {
        console.error("Could not save a new events.geojson. Keep any existing file and run GET --check.");
        process.exitCode = 1;
      }
    } else if (option === "--check") checkDownload(content);
    else process.stdout.write(content);
  } else {
    console.error(response.status, await response.text());
    if (!response.ok || option) process.exitCode = 1;
  }
}
