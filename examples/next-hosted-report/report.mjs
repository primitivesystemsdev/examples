// Server only. query(sql, values) must commit each write before resolving.
import { ok } from "node:assert/strict";
import { hash } from "node:crypto";
import { parseJobInput } from "../check-job-input.mjs";
import { stagedRun } from "../bring-a-job/hosted.mjs";

const valid = id => typeof id === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id);
const where = "owner_id=$1 AND request_id=$2";

// result-checked emits compact JSON and a final newline. If formatting
// changed, validate the original bytes before using the parsed answer.
export function parseSavedAnswer(bytes) {
  ok(Buffer.isBuffer(bytes) && bytes.length <= 65537, "Check the original result.json.");
  const json = bytes.at(-1) === 10 ? bytes.subarray(0, -1) : bytes;
  try {
    const answer = JSON.parse(json);
    if (Buffer.from(JSON.stringify(answer)).equals(json)) return answer;
    return parseJobInput(bytes);
  } catch {
    throw Error("Check the original result.json.");
  }
}

// Pure. Check the saved deployment and estimate against the expected project.
function reviewedTarget({ id, workspaceId, projectId, deployed, preview }) {
  const { name, digest, versionId, planId, scope } = deployed;
  const { timeoutSeconds, reservedSeconds, maxCreditMicroUsd } = preview;
  // Keep the matched stage's smaller reservation and this trial's two-minute ceiling.
  ok(Number.isSafeInteger(timeoutSeconds) && timeoutSeconds >= 30 && timeoutSeconds <= 120 &&
    preview.priceRevision === "usage-usd-1" && reservedSeconds === timeoutSeconds + 60 &&
    maxCreditMicroUsd === reservedSeconds * 100 && preview.maxIncrementalMicroUsd === 0,
    "Check the saved estimate. This trial supports timeouts of 30 to 120 seconds.");
  ok(valid(id) && deployed.schemaVersion === 1 && deployed.operation === "deploy" &&
    deployed.mode === "hosted" && deployed.status === "active" && deployed.backend === "aws" &&
    scope.backend === "aws" && /^plan_[a-f0-9]{32}$/.test(planId) && preview.planId === planId);
  for (const target of [preview.target, scope]) {
    ok(target.baseUrl === "https://primitivesystems.dev" && target.environment === "development" &&
      target.projectId === projectId && (target.workspaceId === undefined || target.workspaceId === workspaceId));
  }
  return { workspaceId, projectId, versionId, digest, name, timeoutSeconds, maxCreditMicroUsd };
}

// One trusted operator task, never a Server Action. No Primitive requests.
export async function prepareReport(query, sample) {
  const { owner, id, originalBytes, savedResult } = sample;
  const trial = stagedRun({
    async swap(_owner, _id, before, receipt) {
      ok(before === null);
      const { rows } = await query(
        "INSERT INTO report_trials (owner_id,request_id,original,answer,receipt) VALUES ($1,$2,$3,$4,$5) " +
        "ON CONFLICT DO NOTHING RETURNING request_id",
        [owner, id, originalBytes, JSON.stringify(savedResult), receipt]);
      return rows.length === 1;
    },
  }, owner, id, reviewedTarget(sample));
  return trial.prepare(sample);
}

// Trusted operator only, never a Server Action. If the terminal lost the review
// before any approval, call this with the original prepareReport arguments.
export async function recoverReview(query, sample) {
  return readReview(query, sample, false);
}

// Server-only, before approval. The operator pins the preparation digest
// separately from the database. Read the input and answer from that row.
export async function reviewFromHandoff(query, handoff) {
  return readReview(query, handoff, true);
}

async function readReview(query, sample, fromRow) {
  try {
    const { owner, id, reviewSha256 } = sample;
    const trial = stagedRun({ get: () => receipt }, owner, id, reviewedTarget(sample));
    if (fromRow) ok(typeof reviewSha256 === "string" && /^[a-f0-9]{64}$/.test(reviewSha256));
    const { rows } = await query("SELECT original, answer, receipt FROM report_trials WHERE " + where, [owner, id]);
    ok(rows.length === 1);
    const [{ original, answer, receipt }] = rows;
    ok(original instanceof Uint8Array && typeof answer === "string");
    const bytes = Buffer.from(original);
    const source = fromRow ? { ...sample, originalBytes: bytes, savedResult: JSON.parse(answer) } : sample;
    ok(bytes.equals(source.originalBytes) && answer === JSON.stringify(source.savedResult));
    const review = await trial.recover(source);
    if (fromRow) ok(review.reviewSha256 === reviewSha256);
    return review;
  } catch {
    // Parser and database errors can quote private data.
    throw Error("No review recovered. Check the original arguments and database access. If approval was attempted, only check the request.");
  }
}

// Trusted operator only. Check the original file against the run that was
// approved. Never repair a row or send another request to start work.
export async function checkOriginal(query, sample, reviewSha256, readKey) {
  try {
    const { owner, id, originalBytes, savedResult } = sample;
    const target = reviewedTarget(sample);
    ok(typeof readKey === "string" && readKey.trim() && Buffer.isBuffer(originalBytes));
    const { rows } = await query("SELECT original, receipt FROM report_trials WHERE " + where, [owner, id]);
    ok(rows.length === 1 && Buffer.from(rows[0].original).equals(originalBytes));
    const { receipt } = rows[0];
    const row = JSON.parse(receipt);
    ok(row.status === "accepted" && row.reviewSha256 === reviewSha256 &&
      hash("sha256", originalBytes) === row.plan.inputSha256);
    const trial = stagedRun({ get: () => receipt, swap: () => false }, owner, id, target);
    // check validates the plan, result digest, run binding and evidence.
    return await trial.check(readKey, savedResult);
  } catch {
    return { status: "unverified" };
  }
}

// Operator only, for an accepted request whose staging files are unavailable.
// authorize must check access and load the approval independently of this row.
export async function checkRecorded(query, authorize, id) {
  try {
    ok(valid(id));
    const { owner, workspaceId, projectId, reviewSha256, apiKey } = await authorize(id);
    ok(typeof owner === "string" && owner.trim() && typeof apiKey === "string" && apiKey.trim());
    ok(typeof reviewSha256 === "string" && /^[a-f0-9]{64}$/.test(reviewSha256));
    const { rows } = await query("SELECT original, answer, receipt FROM report_trials WHERE " + where, [owner, id]);
    ok(rows.length === 1);
    const { original, answer, receipt } = rows[0];
    const row = JSON.parse(receipt);
    const { scope, inputSha256, resultSha256 } = row.plan;
    ok(row.status === "accepted" && row.reviewSha256 === reviewSha256 &&
      scope.workspaceId === workspaceId && scope.projectId === projectId &&
      hash("sha256", original) === inputSha256 && hash("sha256", answer) === resultSha256);
    // check verifies the full plan digest, run binding and fresh evidence.
    const trial = stagedRun({ get: () => receipt }, owner, id, scope);
    const result = await trial.check(apiKey, JSON.parse(answer));
    const current = await authorize(id);
    ok(typeof current?.apiKey === "string" && current.apiKey.trim() &&
      current.owner === owner && current.workspaceId === workspaceId &&
      current.projectId === projectId && current.reviewSha256 === reviewSha256);
    return result;
  } catch {
    return { status: "unverified" };
  }
}

// authorize must check the current session and permission for this ID each time.
// Only the ID and approval digest come from the caller.
export function reportActions(query, authorize) {
  async function act(id, action, approval) {
    try {
      const access = valid(id) && await authorize(id, action);
      if (typeof access?.owner !== "string" || !access.owner || !access.apiKey) return { status: "missing" };
      const { owner, apiKey } = access;
      const approving = action === "approve";
      const csv = action === "csv";
      const fields = approving || csv ? "receipt, original, answer" : "receipt, answer";
      const { rows: [row] } = await query("SELECT " + fields + " FROM report_trials WHERE " + where, [owner, id]);
      if (!row) return { status: "missing" };
      const receipt = JSON.parse(row.receipt);
      if (approving && receipt.status === "prepared" && hash("sha256", row.answer) !== receipt.plan.resultSha256) {
        return { status: "blocked" };
      }
      // A recheck needs a key too. The owner can stay the same after the key is withdrawn.
      // Only the app can identify a review as safe to download in full.
      const allowed = grant => grant?.owner === owner && Boolean(grant.apiKey) && (!csv ||
        (typeof grant.csvReviewSha256 === "string" && grant.csvReviewSha256 === receipt.reviewSha256));
      if (!allowed(access)) return { status: "missing" };
      if (csv) ok(hash("sha256", row.original) === receipt.plan.inputSha256);
      const stillAllowed = async () => allowed(await authorize(id, action));
      const trial = stagedRun({
        get: () => row.receipt,
        async swap(_owner, _id, before, after) {
          ok(approving && before !== null);
          // Check the reviewed input and answer again when claiming. Once a run
          // has a reply, preserve the receipt even if the comparison data changed.
          const claiming = before === row.receipt;
          const save = async () => {
            const { rows } = await query("UPDATE report_trials SET receipt=$3 WHERE " + where +
              " AND receipt=$4" + (claiming ? " AND original=$5 AND answer=$6" : "") + " RETURNING request_id",
              [owner, id, after, before, ...(claiming ? [row.original, row.answer] : [])]);
            return rows.length === 1;
          };
          // Recheck permission after the estimate. Never retry the claim.
          if (claiming) {
            if (!await stillAllowed()) return false;
            return save();
          }

          // The run already has a reply. If the database connection drops,
          // read the primary before trying to save that exact reply once more.
          try {
            return await save();
          } catch {
            const { rows: [current] } = await query("SELECT receipt FROM report_trials WHERE " + where, [owner, id]);
            if (current?.receipt === before) return save();
            return current?.receipt === after;
          }
        },
      }, owner, id, receipt.plan.scope);

      if (approving) {
        const { status } = await trial.submit(apiKey, approval, Buffer.from(row.original));
        return { status }; // Keep the run ID and key on the server.
      }
      // A damaged answer must not hide an unresolved claim. Only an accepted
      // run needs it. Check the exact saved text before parsing can drop duplicate keys.
      let result;
      if (receipt.status === "accepted") {
        ok(hash("sha256", row.answer) === receipt.plan.resultSha256);
        result = JSON.parse(row.answer);
      }
      const { status } = await trial.check(apiKey, result);
      if (!await stillAllowed()) return { status: "missing" };
      return status === "matched" ? { status, result } : { status };
    } catch {
      return { status: "unverified" };
    }
  }
  return {
    approve: (id, reviewSha256) => act(id, "approve", reviewSha256),
    check: id => act(id, "check"),
    async downloadCsv(id) {
      const { status, result } = await act(id, "csv");
      const headers = { "cache-control": "private, no-store" };
      if (status !== "matched" || typeof result !== "string" || !result.isWellFormed()) {
        return Response.json({ status: status === "matched" ? "unverified" : status },
          { status: status === "missing" ? 404 : 409, headers });
      }
      return new Response(result, { headers: {
        ...headers, "content-type": "text/csv; charset=utf-8",
        "content-disposition": 'attachment; filename="report.csv"',
      } });
    },
  };
}
