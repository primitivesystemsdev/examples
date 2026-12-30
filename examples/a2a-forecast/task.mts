// Server-only A2A 1.0 HTTP+JSON GetTask for the saved forecast.
import { readJobResult, readJobStatusChecked } from "./forecast-worker/first-job/client.mjs";

type Approval = {
  viewer: string; // Verified session, independent of the job record.
  owner: string;
  taskId: string;
  contextId: string;
  key: string;
  input: Uint8Array;
};
type Lookup = (request: Request) => Promise<Approval | null>;

const headers = { "Cache-Control": "private, no-store" };
const error = (code: number, message: string) =>
  Response.json({ error: { code, message } }, {
    status: code, headers: code === 405 ? { ...headers, Allow: "GET" } : headers,
  });
const denied = () => error(404, "Task not found.");
const unavailable = () => error(503, "Check the original approval and queue.");

// Look up the approved revision using the authenticated session. Never accept
// the worker key, input or owner from the caller. A task ID grants no access.
export function forecastTask(lookup: Lookup) {
  return async function getTask(request: Request) {
    if (request.method !== "GET") return error(405, "Use GET.");
    if (request.headers.get("A2A-Version") !== "1.0") return error(400, "Use A2A-Version 1.0.");
    try {
      const { pathname, search } = new URL(request.url);
      if (search && search !== "?historyLength=0") return error(400, "Only historyLength=0 is supported.");
      const first = await lookup(request);
      if (!first) return denied();
      const { owner, taskId, contextId, key } = first;
      if (!owner?.trim() || first.viewer !== owner || !contextId?.trim() || !taskId?.trim() ||
          pathname !== "/tasks/" + encodeURIComponent(taskId)) return denied();
      if (!(first.input instanceof Uint8Array) || first.input.length > 262144) return unavailable();
      const input = Buffer.from(first.input);
      const saved = await readJobStatusChecked(key, input);
      if (!saved.ok) return unavailable();

      // Pending does not tell us whether a worker has started.
      const task = { id: taskId, contextId };
      let answer;
      if (saved.receipt.status === "succeeded") {
        const result = await readJobResult(saved.receipt);
        if (!result.ok || !result.value || typeof result.value !== "object" ||
            !("trials" in result.value) || result.value.trials !== 10000 ||
            !("stockouts" in result.value) || result.value.stockouts !== 623 ||
            !("totalShortfall" in result.value) || result.value.totalShortfall !== 9774) {
          return unavailable();
        }
        // The agent may see only the percentage from this fixed synthetic sample.
        answer = { stockoutPercent: 100 * result.value.stockouts / result.value.trials };
      }

      const current = await lookup(request);
      if (!current || current.viewer !== owner || current.owner !== owner ||
          current.taskId !== taskId || current.contextId !== contextId ||
          current.key !== key || !input.equals(current.input)) return denied();

      if (!answer) return Response.json({ ...task, status: { state: "TASK_STATE_SUBMITTED" } }, { headers });
      return Response.json({
        ...task, status: { state: "TASK_STATE_COMPLETED" },
        artifacts: [{ artifactId: "stockout", parts: [{ data: answer, mediaType: "application/json" }] }],
      }, { headers });
    } catch {
      return unavailable();
    }
  };
}
