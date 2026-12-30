import { z } from "zod";

export const placementInput = z.strictObject({
  mayRunInRequest: z.boolean().describe("True if the job finishes well inside the request budget and is safe to stop with the request."),
  existingQueueMeetsDeadline: z.boolean().describe("True if a queue already in use meets the deadline. False if there is none."),
  mayRunInBrowser: z.boolean().describe("True if the data and code are both safe to send to the user, the computation is browser-compatible and it may stop with the tab."),
  sharedPrivateDisk: z.boolean().describe("True only if the app and worker run on the same machine and can both write to the same private directory on persistent local disk."),
  calculation: z.enum(["standalone_typescript", "other"])
    .describe("standalone_typescript means self-contained with JSON input and output, and no network, filesystem, native dependencies or side effects."),
  jobSize: z.enum(["small", "large", "unknown"])
    .describe("small means a serialized request of at most 256 KiB including wrappers, a result of at most 64 KiB and comfortably under one hour per attempt."),
  data: z.enum(["non_sensitive", "sensitive", "unknown"]).describe("Sensitivity of the job's data. Send only this label, never the data."),
  exampleFor: z.enum(["nextjs_monthly"]).optional()
    .describe("Only when asked for a Next.js 16 monthly orders plan. Omit includeExample. Adds nextReport only for database_queue, calculation other and small or unknown jobSize."),
  includeExample: z.boolean().optional()
    .describe("Set true only when the user wants a synthetic walkthrough for local_worker, database_queue or compare_hosted. Returns fixed instructions and runs nothing. Omit for a decision alone."),
});

const text = z.string().min(1);
const step = text.optional();
const placementExample = z.strictObject({
  existingJob: text, before: text, setup: text, review: text, expected: text,
  // Local forecast
  save: step, reopen: step, confirm: step, pending: step, run: step, succeeded: step, result: step,
  // Local comparison after the forecast
  beforeStage: step, stage: step, beforeCompare: step, compare: step, match: step,
  // Database preview
  test: step, limits: step, next: step,
});

export const placementResult = z.strictObject({
  path: z.enum(["inline", "existing_queue", "browser", "local_worker", "database_queue", "compare_hosted"]),
  reason: z.string().min(1),
  nextCheck: z.string().min(1),
  guide: z.string().regex(/^https:\/\/github\.com\/primitivesystemsdev\/examples\/blob\/main\/docs\/first-worker\.md#[a-z0-9-]+$/),
  example: placementExample.optional(),
  nextReport: z.strictObject({
    recovery: text, before: text, plan: text, refused: text, found: text, missing: text,
  }).optional(),
});
