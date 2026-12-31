import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { createForecastHandler } from "./handler.mjs";
import { approvalReader } from "./approval.mjs";
import { receiptStore } from "./store.mjs";

const client = new DynamoDBClient({ region: process.env.AWS_REGION, maxAttempts: 1 });
export const handler = createForecastHandler({
  issuer: process.env.REPORT_ISSUER,
  apiId: process.env.REPORT_API_ID,
  stage: process.env.REPORT_STAGE,
  store: receiptStore({ client, tableName: process.env.REPORT_RECEIPTS }),
  loadApproval: approvalReader({ client, tableName: process.env.REPORT_APPROVALS }),
  apiKey: process.env.PRIMITIVE_REPORT_KEY,
});
