import type { FastifyPluginAsync, FastifyRequest } from "fastify";
import type { createJobHandler, JobHandlerOptions } from "../../function-route.mjs";

export interface FirstWorkerOptions {
  /** Import from your generated first-job/route.mjs. */
  createJobHandler: typeof createJobHandler;
  /**
   * Verify session, owner and revision every time. On save also verify
   * approval and CSRF. Return the stored key and exact approved JSON bytes,
   * or null. Never accept a queue key, input or result from the caller.
   */
  lookup(request: FastifyRequest, action: "save" | "read"): ReturnType<JobHandlerOptions["lookup"]>;
  /** Validate and project the stored result before returning it. */
  selectResult: JobHandlerOptions["selectResult"];
}

/** POST /report saves, GET /report checks. Both are bodyless. Run the worker separately. */
declare const firstWorker: FastifyPluginAsync<FirstWorkerOptions>;
export default firstWorker;
