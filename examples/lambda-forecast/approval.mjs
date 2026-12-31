import { GetItemCommand } from "@aws-sdk/client-dynamodb";

const present = value => typeof value === "string" && value.trim().length > 0;

// Grant the Lambda role GetItem only on this separate app-owned table.
// Keep grant JSON immutable. Change active to revoke both routes, or disable
// new starts with enabled=false while the owner can still read the result.
export function approvalReader({ client, tableName }) {
  if (typeof client?.send !== "function" || !present(tableName)) {
    throw new TypeError("Supply a DynamoDB client and the approvals table name.");
  }

  return async function loadApproval({ id, owner, action }) {
    if (!present(owner) || typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(id) ||
        (action !== "read" && action !== "start")) return null;

    // No cache. The caller rechecks access before submitting or returning a result.
    const pk = "approval#" + id;
    const { Item } = await client.send(new GetItemCommand({
      TableName: tableName, Key: { pk: { S: pk } }, ConsistentRead: true,
    }));
    if (Item?.pk?.S !== pk || Item.active?.BOOL !== true ||
        (action === "start" && Item.enabled?.BOOL !== true)) return null;

    const grant = decode(Item.grant?.S);
    if (grant?.id !== id || grant.owner !== owner) return null;
    // forecast validates the stock-year input, deadline and cost before launch.
    Object.freeze(grant.input);
    return Object.freeze(grant);
  };
}

function decode(json) {
  if (typeof json !== "string") return null;
  let grant;
  try {
    grant = JSON.parse(json);
  } catch {
    return null;
  }
  if (!grant?.input || typeof grant.input !== "object" || Array.isArray(grant.input) ||
      Object.keys(grant.input).length !== 3 ||
      ![grant.input.seed, grant.input.reserve, grant.input.years].every(Number.isSafeInteger) ||
      grant.retryBefore != null || Object.keys(grant).length !== (grant.retryBefore === null ? 11 : 10) ||
      ![grant.workspaceId, grant.projectId, grant.environment, grant.versionId].every(present) ||
      typeof grant.digest !== "string" || !/^[a-f0-9]{64}$/.test(grant.digest) ||
      !Number.isSafeInteger(grant.startBefore) || grant.startBefore <= 0 ||
      !Number.isSafeInteger(grant.maxCreditMicroUsd) || grant.maxCreditMicroUsd <= 0) return null;
  return grant;
}
