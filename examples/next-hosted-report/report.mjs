// Server only. query(sql, values) must commit each write before resolving.
import { ok } from "node:assert/strict";
import { stagedRun } from "../bring-a-job/hosted.mjs";

const valid = id => typeof id === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id);
const where = "owner_id=$1 AND request_id=$2";

// One trusted operator task, never a Server Action. No Primitive requests.
export async function prepareReport(query, { owner, id, workspaceId, projectId, deployed, ...sample }) {
  const { name, digest, versionId, planId, scope } = deployed;
  const { preview, originalBytes, savedResult } = sample;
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
  const trial = stagedRun({
    async swap(_owner, _id, before, receipt) {
      ok(before === null);
      const { rows } = await query(
        "INSERT INTO report_trials (owner_id,request_id,original,answer,receipt) VALUES ($1,$2,$3,$4,$5) " +
        "ON CONFLICT DO NOTHING RETURNING request_id",
        [owner, id, originalBytes, JSON.stringify(savedResult), receipt]);
      return rows.length === 1;
    },
  }, owner, id, { workspaceId, projectId, versionId, digest, name, timeoutSeconds, maxCreditMicroUsd });
  return trial.prepare(sample);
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
      const fields = approving ? "receipt, original" : "receipt, answer";
      const { rows: [row] } = await query("SELECT " + fields + " FROM report_trials WHERE " + where, [owner, id]);
      if (!row) return { status: "missing" };
      const sameOwner = async () => (await authorize(id, action))?.owner === owner;
      const trial = stagedRun({
        get: () => row.receipt,
        async swap(_owner, _id, before, after) {
          ok(approving && before !== null);
          // Recheck permission after the estimate and before claiming credit.
          // Always try to save the receipt after a successful submission.
          if (before === row.receipt && !await sameOwner()) return false;
          const { rows } = await query("UPDATE report_trials SET receipt=$3 WHERE " + where +
            " AND receipt=$4 RETURNING request_id", [owner, id, after, before]);
          return rows.length === 1;
        },
      }, owner, id, JSON.parse(row.receipt).plan.scope);

      if (approving) {
        const { status } = await trial.submit(apiKey, approval, Buffer.from(row.original));
        return { status }; // Keep the run ID and key on the server.
      }
      const result = JSON.parse(row.answer);
      const { status } = await trial.check(apiKey, result);
      if (!await sameOwner()) return { status: "missing" };
      return status === "matched" ? { status, result } : { status };
    } catch {
      return { status: "unverified" };
    }
  }
  return {
    approve: (id, reviewSha256) => act(id, "approve", reviewSha256),
    check: id => act(id, "check"),
  };
}
