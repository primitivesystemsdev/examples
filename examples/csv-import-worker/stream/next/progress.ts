import { execFile } from "node:child_process";
import { isAbsolute, join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const headers = { "Cache-Control": "private, no-store" };

type Upload = Readonly<{ owner: string; id: string; file: string; directory: string }>;

// Bind one operator's upload on the server. Never derive these values from the request.
export function importProgress(
  { owner, id, file, directory }: Upload,
  authorizedOwner: () => Promise<string | null>,
) {
  return async function GET(request: Request) {
    const missing = () => new Response(null, { status: 404, headers });
    if (request.method !== "GET" || request.body || new URL(request.url).search) return missing();
    try {
      if (!owner || await authorizedOwner() !== owner) return missing();
      if (!isAbsolute(directory) || !isAbsolute(file) || !/^[a-z0-9_-]{1,48}$/.test(id)) throw Error();

      // Run the installed helper in place. Its relative paths point to the private worker.
      const { stdout } = await run(process.execPath, [
        join(directory, "stream/approval.mjs"), "check", id, file,
      ], { cwd: directory, env: {}, timeout: 30000, maxBuffer: 8192 });
      const saved = JSON.parse(stdout);
      if (saved.id !== id || !["pending", "partial", "imported"].includes(saved.status) ||
          !Number.isSafeInteger(saved.rows) || saved.rows < 0) throw Error();
      if (await authorizedOwner() !== owner) return missing();
      return Response.json({ status: saved.status, checkpointRows: saved.rows }, { headers });
    } catch {
      return new Response(null, { status: 503, headers });
    }
  };
}
