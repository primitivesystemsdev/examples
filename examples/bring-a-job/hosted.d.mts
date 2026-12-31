import type { Buffer } from "node:buffer";

export type Target = {
  workspaceId: string;
  projectId: string;
  versionId: string;
  name: string;
  digest: string;
  maxCreditMicroUsd: number;
  /** Whole seconds, 30–3600. Defaults to 30. Reuse the reviewed value after a restart. */
  timeoutSeconds?: number;
};

type MaybePromise<T> = T | Promise<T>;
type Store = {
  get(owner: string, id: string): MaybePromise<string | null>;
  swap(owner: string, id: string, before: string | null, after: string): MaybePromise<boolean>;
};
export type Sample = {
  originalBytes: Buffer;
  comparison: unknown;
  preview: unknown;
  savedResult: unknown;
};

type Review = Target & {
  baseUrl: string; environment: string; backend: string;
  timeoutSeconds: number; maxAttempts: number; reservedSeconds: number;
  /** Only for a top-level array. The digest still covers the original bytes. */
  inputEnvelope?: "items";
  inputSha256: string; resultSha256: string; reviewSha256: string;
};

type Trial = {
  prepare(sample: Sample): Promise<Review>;
  /** Reload a prepared review locally, before approval. After any submit attempt use check instead. */
  recover(sample: Sample): Promise<Review>;
  /** Optionally explain a local preflight refusal to the operator. Never retry on this signal. */
  submit(apiKey: string, approvedSha256: string, originalBytes: Buffer, options?: { explainBlocked?: boolean }): Promise<
    { status: "accepted"; runId: string } | { status: "blocked" | "check" | "unknown"; reason?: never; next?: never } |
    { status: "blocked"; next: string; reason: "sdk" | "development-key" | "key-scopes" | "estimate" |
      "workspace-credit" | "project-limit" | "active-version" }
  >;
  /** Read the bound run without a local answer. Never certifies a result match. */
  checkUsage(apiKey: string): Promise<{
    status: "prepared" | "unknown" | "pending" | "failed" | "unverified";
    verifiedCostMicroUsd?: number;
  }>;
  /** A settled run can cost credit even when its answer differs. */
  check(apiKey: string, savedResult: unknown): Promise<
    { status: "matched" | "different"; verifiedCostMicroUsd: number } |
    { status: "prepared" | "unknown" | "pending" | "failed" | "unverified"; verifiedCostMicroUsd?: never }
  >;
};

// A server can reopen the owner's saved request without a write-capable store.
// const review = await stagedRun({ get }, owner, id, target).recover(sample);
export function stagedRun(
  store: Pick<Store, "get"> & { swap?: never }, owner: string, id: string, target: Target,
): Pick<Trial, "recover" | "check" | "checkUsage">;
export function stagedRun(store: Store, owner: string, id: string, target: Target): Trial;
