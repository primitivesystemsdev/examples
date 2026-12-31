// Server only. Pass a pg Pool on the primary, never a client inside a transaction.
// Supply a current server session and a trusted approval. Nothing here submits a run.
// The caller must separately authorize any spend and check the target is still active.
import { prepareStatement } from "../hosted.mjs";
import { postgresStatementLoader } from "./load.mjs";

const APPROVAL_KEYS = [
  "origin", "workspaceId", "projectId", "versionId", "revision",
  "inputSha256", "pdfSha256", "bytes", "bundleSha256", "ceilingMicroUsd",
];

// The loader checks every page and site. Two operators can race for one insert.
const RESERVE = `
  INSERT INTO statement_pdf.hosted_approvals (account, revision, approval, plan)
  VALUES ($1, $2, $3, $4)
  ON CONFLICT (account, revision) DO NOTHING
  RETURNING account, revision, approval, plan
`;

// The json type keeps its original text, so this also compares field order.
const RECORD = `
  INSERT INTO statement_pdf.hosted_receipts (account, revision, run_id, version_id, job)
  SELECT a.account, a.revision, $3, a.approval->>'versionId', a.plan->>'name'
  FROM statement_pdf.hosted_approvals a
  WHERE a.account = $1 AND a.revision = $2 AND a.approval::text = $4 AND a.plan::text = $5
  RETURNING run_id AS id, version_id AS "versionId", job
`;

// An existing reservation can have an unknown outcome. Never send on null or an error.
export async function reserveStatement(pool, approval, session, checks) {
  const { accountId: account, viewerId } = session;
  const { revision } = approval;
  if (Object.keys(approval).length !== APPROVAL_KEYS.length ||
      !APPROVAL_KEYS.every((key) => Object.hasOwn(approval, key))) {
    throw Error("Supply exactly the approved fields.");
  }
  const snapshot = await postgresStatementLoader(pool, { viewerId, account, revision })();
  if (!snapshot) throw Error("Cannot read the approved statement.");
  const plan = prepareStatement(approval, snapshot, checks);
  const { rows } = await pool.query(RESERVE, [
    account, revision, JSON.stringify(approval, APPROVAL_KEYS), JSON.stringify(plan),
  ]);
  return rows.length === 1 ? rows[0] : null;
}

// Any error leaves the outcome unresolved. A lost database reply may hide a saved receipt.
export async function recordReceipt(pool, saved, receipt) {
  if (!saved || typeof receipt?.id !== "string" || !/^run_[a-f0-9]{32}$/.test(receipt.id) ||
      receipt.versionId !== saved.approval.versionId || receipt.job !== saved.plan.name) {
    throw Error("Receipt does not match the reservation. Keep the outcome unresolved.");
  }
  const { rows } = await pool.query(RECORD, [
    saved.account, saved.revision, receipt.id,
    JSON.stringify(saved.approval), JSON.stringify(saved.plan),
  ]);
  if (rows.length !== 1) {
    throw Error("No matching reservation. Keep the outcome unresolved.");
  }
  return rows[0];
}
