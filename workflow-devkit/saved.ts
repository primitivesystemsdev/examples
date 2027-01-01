import { Jobs, JobsError } from "@primitivesystemsdev/sdk";

// Targets only the loopback fixture, with SDK retries off.
export function client() {
  const port = process.env.INVENTORY_TEST_PORT;
  if (!port || !/^\d{1,5}$/.test(port)) throw new Error("Missing local fixture");
  return new Jobs({
    baseUrl: `http://127.0.0.1:${port}`,
    apiKey: "synthetic-only",
    retries: 0,
    timeoutMs: 2_000,
  });
}

export function isTransient(error: unknown) {
  return error instanceof JobsError && [0, 408, 502, 503, 504].includes(error.status);
}

export function receiptId(run: { id: unknown; job: unknown }) {
  if (run.job !== "inventory" || typeof run.id !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(run.id)) {
    throw new Error("Invalid receipt");
  }
  return run.id;
}

// Sends one GET. Returns null while the job is in flight.
export async function readRun(id: string) {
  const run = await client().runs.get(id);
  if (receiptId(run) !== id) throw new Error("Mismatched run");
  switch (run.status) {
    case "queued": case "starting": case "running": case "retry_wait": case "cancel_requested":
      return null;
    case "cancelled": case "failed": case "timed_out":
      return { outcome: run.status };
    case "succeeded": {
      const data = run.output as { trials?: unknown; stockouts?: unknown } | null;
      const count = data?.stockouts;
      if (data?.trials !== 100_000 || typeof count !== "number" ||
          !Number.isInteger(count) || count < 0 || count > data.trials) {
        return { outcome: "result_unavailable" };
      }
      return { outcome: "report", stockouts: count, trials: data.trials };
    }
    default: throw new Error("Unknown run status");
  }
}
