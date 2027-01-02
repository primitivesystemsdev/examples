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
  exampleFor: z.enum(["nextjs_monthly", "sveltekit_latency", "fastify_approved", "postgres_bills", "fastapi_csv", "nicegui_invoice", "lambda_forecast", "typescript_function", "python_function", "typescript_setup"]).optional()
    .describe("Only on explicit request. Omit includeExample. " +
      "nextjs_monthly is a Next.js 16 monthly orders plan. Adds nextReport only for database_queue, calculation other and small or unknown jobSize. " +
      "sveltekit_latency is a first SvelteKit latency report. Adds svelteReport only for local_worker or compare_hosted with standalone_typescript, small and non_sensitive. " +
      "fastify_approved adds fastifyReport for an approved build snapshot only on local_worker with standalone_typescript, small and non_sensitive. " +
      "postgres_bills is a synthetic PostgreSQL overdue bills trial. Adds example only for database_queue with other, small and non_sensitive. " +
      "fastapi_csv is a synthetic FastAPI and PostgreSQL CSV export test. Adds example only for database_queue with other, any jobSize and any data label. " +
      "nicegui_invoice is a synthetic NiceGUI and SQLite invoice match. Adds example only for local_worker with other, small and any data label. " +
      "lambda_forecast is a synthetic AWS Lambda lost-reply test. Adds example only for compare_hosted. " +
      "typescript_function is a local checklist for an existing standalone TypeScript report function. Adds example only for local_worker or compare_hosted with standalone_typescript, small and non_sensitive. Never send its path, code or input. " +
      "python_function is a local checklist for a trusted Python calculate(batch) before wiring FastAPI. Adds example only for local_worker with other, small and non_sensitive. Never send its path, code, input or credentials. " +
      "typescript_setup is for a first saved TypeScript report only when the user requests setup and has no queue. Adds typescriptSetup only for local_worker with standalone_typescript, small and non_sensitive. Never send paths, code, input or IDs."),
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
  // Existing TypeScript function
  checkInput: step, inputResult: step, checkFunction: step, functionResult: step,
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
  fastifyReport: z.strictObject({
    existingJob: text, check: text, before: text, guide: text, review: text, save: text, pending: text, run: text, expected: text,
  }).optional(),
  typescriptSetup: z.strictObject({
    existingJob: text, before: text, beforePlan: text, plan: text, review: text, beforeSetup: text,
    setup: text, beforeCheck: text, check: text, expected: text, guide: text,
  }).optional(),
  svelteReport: z.strictObject({
    existingJob: text, before: text, guide: text, run: text, expected: text,
    confirm: step, save: step, check: step, // Local
    originalCheck: step, // Hosted
  }).optional(),
});
