import { randomUUID } from "node:crypto";
import { isDeepStrictEqual as same } from "node:util";
import { GetItemCommand, PutItemCommand } from "@aws-sdk/client-dynamodb";

const isId = id => typeof id === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(id);
const isEtag = etag => typeof etag === "string" && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(etag);
const isRecord = data => typeof data === "object" && data !== null && !Array.isArray(data);

function check(valid, message) {
  if (!valid) throw new TypeError(message);
}

function keyFor(id) {
  check(isId(id), "Invalid receipt ID");
  return "forecast#" + id;
}

// Reject values that JSON would drop or change, such as undefined, NaN and Date.
function encode(data) {
  check(isRecord(data), "Receipt must be an object");
  const payload = JSON.stringify(data);
  check(typeof payload === "string" && same(JSON.parse(payload), data), "Receipt is not exact JSON");
  return payload;
}

function decode(item, pk) {
  check(isRecord(item) && Object.keys(item).length === 3 && item.pk?.S === pk &&
    isEtag(item.etag?.S) && typeof item.payload?.S === "string", "Malformed stored receipt");
  const data = JSON.parse(item.payload.S);
  check(isRecord(data), "Malformed stored receipt");
  return { data, etag: item.etag.S };
}

function conditionFor(options) {
  check(isRecord(options) && Object.keys(options).length === 1, "Exactly one write condition is required");
  if (options.onlyIfNew === true) return { ConditionExpression: "attribute_not_exists(#pk)", ExpressionAttributeNames: { "#pk": "pk" } };
  check(isEtag(options.onlyIfMatch), "Invalid write condition");
  return {
    ConditionExpression: "#etag = :previous",
    ExpressionAttributeNames: { "#etag": "etag" },
    ExpressionAttributeValues: { ":previous": { S: options.onlyIfMatch } },
  };
}

export function receiptStore({ client, tableName }) {
  check(typeof client?.send === "function", "A DynamoDB client is required");
  check(typeof tableName === "string" && tableName.length > 0, "A table name is required");

  return {
    async getWithMetadata(id, options) {
      const pk = keyFor(id);
      check(options?.consistency === "strong" && options.type === "json", "Strong JSON reads are required");
      const { Item } = await client.send(new GetItemCommand({
        TableName: tableName, Key: { pk: { S: pk } }, ConsistentRead: true,
      }));
      return Item === undefined ? null : decode(Item, pk);
    },

    async setJSON(id, data, options) {
      const pk = keyFor(id);
      const condition = conditionFor(options);
      const payload = encode(data);
      const etag = randomUUID();
      const command = new PutItemCommand({
        TableName: tableName,
        Item: { pk: { S: pk }, etag: { S: etag }, payload: { S: payload } },
        ...condition,
      });
      try {
        await client.send(command);
      } catch (error) {
        if (error?.name === "ConditionalCheckFailedException") return { modified: false };
        throw error;
      }
      return { modified: true, etag };
    },
  };
}
