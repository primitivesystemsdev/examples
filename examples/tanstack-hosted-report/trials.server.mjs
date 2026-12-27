import { parseJobInput } from "../check-job-input.mjs";
import { reportActions } from "../next-hosted-report/report.mjs";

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
