import { hash } from "node:crypto";
import { parseJobInput } from "../check-job-input.mjs";
import { reportActions } from "../next-hosted-report/report.mjs";

// For one trusted initial operator view only, never a refresh or recovery.
export async function initialReview(request, { authorize, query }, id, expected) {
  try {
    if (typeof id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id) ||
        typeof expected !== "string" || !/^[a-f0-9]{64}$/.test(expected)) return null;
    const access = async () => (await authorize(request, id, "approve"))?.owner;
    const owner = await access();
    if (!owner) return null;
    const { rows: [row] } = await query(
      "SELECT original, answer, receipt FROM report_trials WHERE owner_id=$1 AND request_id=$2 AND spend_review_sha256=$3",
      [owner, id, expected]);
    if (!row) return null;
    const { status, plan, reviewSha256 } = JSON.parse(row.receipt);
    if (status !== "prepared" || reviewSha256 !== expected || plan.owner !== owner || plan.id !== id ||
        hash("sha256", JSON.stringify(plan)) !== expected ||
        hash("sha256", row.original) !== plan.inputSha256 || hash("sha256", row.answer) !== plan.resultSha256 ||
        await access() !== owner) return null;

    // Match prepareReport's public fields. Never return the plan, key or raw row.
    const { inputSha256, resultSha256, inputEnvelope, scope } = plan;
    const { baseUrl, environment, backend, workspaceId, projectId, versionId, digest, name,
      timeoutSeconds, maxAttempts, reservedSeconds, maxCreditMicroUsd } = scope;
    const review = { baseUrl, environment, backend, workspaceId, projectId, versionId, digest, name,
      timeoutSeconds, maxAttempts, reservedSeconds, maxCreditMicroUsd, inputSha256, resultSha256, reviewSha256 };
    if (inputEnvelope === "items") review.inputEnvelope = "items";
    return { id, review };
  } catch {
    return null;
  }
}

function reply(status, body = { status: "unverified" }) {
  const headers = { "cache-control": "no-store" };
  if (status === 405) headers.allow = "POST";
  return Response.json(body, { status, headers });
}

// One same-origin POST. Checking never falls through to approval.
export async function handleTrial(request, { authorize, query, reportOrigin }) {
  if (request.method !== "POST") return reply(405);
  const origin = request.headers.get("origin");
  if (!origin || origin === "null" || origin !== reportOrigin) return reply(403);
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "")) return reply(415);

  // Check the original bytes, including duplicate JSON names. Accept no input or owner.
  let body;
  try {
    const bytes = Buffer.alloc(512);
    let size = 0;
    for await (const chunk of request.body ?? []) {
      if (chunk.length > bytes.length - size) return reply(413);
      bytes.set(chunk, size);
      size += chunk.length;
    }
    body = parseJobInput(bytes.subarray(0, size));
  } catch {
    return reply(400);
  }
  const { id, action, reviewSha256 } = body ?? {};
  if (typeof id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id)) return reply(400);

  // Re-authorize on every callback, including immediately before the claim
  // and before releasing the answer. Never reuse a spending key for a check.
  const trial = reportActions(query, (key, operation) => authorize(request, key, operation));
  if (action === "check" && Object.keys(body).length === 2) return reply(200, await trial.check(id));
  if (action === "approve" && Object.keys(body).length === 3 &&
      typeof reviewSha256 === "string" && /^[a-f0-9]{64}$/.test(reviewSha256)) {
    return reply(200, await trial.approve(id, reviewSha256));
  }
  return reply(400);
}
