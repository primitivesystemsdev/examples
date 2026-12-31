# Return a report ID before API Gateway times out

A shop forecasts how many years out of 1,000 will have a stockout. The customer can close the tab while the forecast runs. When they sign in again, the app needs to show the same report.

This example is for an existing AWS HTTP API with a JWT authorizer, a DynamoDB table for report approvals and no worker yet. [API Gateway allows 30 seconds for the HTTP integration](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-quotas.html). Measure the calculation first. The 1,000-year example is fast enough to return directly. Try the worker route if a larger calculation can exceed the request budget.

**Already clicked Start?** Find the ID in the signed-in app. Use only `GET /reports/{id}` for that ID. A timeout can hide a successful write. A new copy of the example can’t find a record from an existing app. [Check it from your app](#read-the-forecast-from-your-app).

## Try it without AWS

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. No AWS account, Primitive key or payment is needed. Review the [dependencies](runtime/package.json) and [lockfile](runtime/package-lock.json) first. Ask before downloading packages. The tests use real SDKs, replace the network calls and run the [stock calculation](../netlify-forecast/jobs/stock-year.ts) locally.

**No checkout?** [Download lambda-forecast.zip](https://github.com/primitivesystemsdev/examples/releases/download/lambda-forecast-f91d82dc/lambda-forecast.zip) and verify its SHA-256 before extracting.

```sh
shasum -a 256 lambda-forecast.zip
# ee94d211a4cff3eb3eceb2d15636f1b58abf35789eff95734920e4994bc3c314
```

Stop if the hash differs. Extract into a new private folder and follow the README inside `lambda-forecast/`.

**Using the examples checkout?** On macOS or Linux, copy the files to a new private folder.

```sh
(
  set -eu
  umask 077
  demo=$(mktemp -d)
  printf 'Example folder %s\n' "$demo"
  mkdir -p "$demo/examples/netlify-forecast/jobs"
  cp -R examples/lambda-forecast "$demo/examples/"
  cp examples/netlify-forecast/forecast.mjs "$demo/examples/netlify-forecast/"
  cp examples/netlify-forecast/jobs/stock-year.ts "$demo/examples/netlify-forecast/jobs/"
  cd "$demo"
  cp examples/lambda-forecast/runtime/package*.json .
  npm ci --ignore-scripts --no-audit --no-fund --no-workspaces
  node --test --test-concurrency=1 examples/lambda-forecast/*.test.mjs
)
```

[The test](handler.test.mjs) drops the app’s `202` and starts a fresh Node process to read the result. The shop gets **379 stockouts in 1,000 years**. A different account gets `404`. The read sends zero submissions.

## Read the forecast from your app

Use [the small app client](app/client.mjs) from this checkout. It isn’t in the original ZIP and has no dependencies. Save this as `report-actions.mjs` in the repository root. For another app, copy `client.mjs` into it and change the import path.

```js
import { recoverAttemptedReport, startApprovedReport } from "./examples/lambda-forecast/app/client.mjs";

// Only a Start click on a new, approved report. Never run this on load.
export async function onStartClick(reportId, signedInFetch, claimStart) {
  if (await claimStart(reportId) !== true) return { state: "unknown" };
  return startApprovedReport(reportId, signedInFetch);
}

// Reload, Check result and any earlier attempt.
export function onCheck(reportId, signedInFetch) {
  return recoverAttemptedReport(reportId, signedInFetch);
}
```

After the app records the attempt, Start sends one empty POST and may check the same ID once with GET. Check sends one GET and never a POST. If Start timed out or the tab closed, sign in as the same owner, get the original ID from the app and use only `onCheck`.

Your app supplies two functions.

- **`claimStart(reportId)`** returns `true` only after your app durably records the first attempt. For example, set an attempt time on the approved report only if it belongs to the signed-in owner and the time is still empty. This is separate from Lambda’s receipt. Disable Start before calling it. If the write fails, throws or loses a race with another tab, stop and use `onCheck`.
- **`signedInFetch(path, options)`** sends the request and returns the Fetch `Response`.
  - **Owner.** Bind it to one API base URL and one signed-in account. Check the account before sending and before returning the reply. Reject if it changed. Check again before displaying the result, as the user can switch accounts while the body loads. The handler takes the owner from the verified JWT, so send no owner header. Start needs both `reports:start` and `reports:read` because it may check the result.
  - **HTTP.** Pass every option through and add only the authorization needed. Send no query or body. Disable retries, including a resend after a token refresh. If your app server relays the call, preserve the status, body, `Content-Type` and `Cache-Control`. Keep the Primitive keys in Lambda.
  - **Timeout.** Pass `options.signal` to `fetch` so an aborted request can’t be sent late. The client allows 30 seconds per request including its body. The two calls after the app records the attempt can take up to 60 seconds in total.

| State | What the app should do |
| --- | --- |
| `ready` | Show `result.stockouts` out of `result.years`. No other state has a result. |
| `pending` or `accepted` | Keep the ID and let the owner check later. |
| `forbidden` | Check the sign-in and scopes, then use `onCheck`. |
| `missing` | Check the signed-in owner and approval. Another owner’s report also looks missing. |
| `unknown` or any other state | Keep the ID and [reconcile the original run](#what-gets-saved). |

No state authorizes a second start. A timeout can hide a submitted run, and a refused start can leave a saved claim. Lost, late or unrecognized replies never count as success. If Start received `accepted` but its GET failed, it still returns `accepted`.

To [test the client](app/client.test.mjs) with fake replies, use Node 24.24+ on 24.x or 26.15.1+ on 26.x and run this from the repository root. It needs no install, network or account.

```sh
node --test examples/lambda-forecast/app/client.test.mjs
```

## What gets saved

Before a customer starts a report, the app allocates a unique, permanent request ID and saves the approved inputs. The owner can list their own IDs later. Use a new ID only for a new, separately approved request.

1. The app calls `POST /reports/spring` with no body. Lambda reads the owner’s approval and checks the active job, cost ceiling and available credit.
2. [The receipt store](store.mjs) claims `forecast#spring` with a [conditional write](https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_PutItem.html). Two tabs racing on the same request can’t both claim it.
3. The handler checks the approval again, submits once to Primitive and saves the returned run ID under the same key. It returns `202` once it has the receipt. The browser already has the report ID `spring`.
4. `GET /reports/spring` uses a [strongly consistent read](https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_GetItem.html) and verifies the run evidence. It never claims or starts work.

| What went missing? | What the owner can do |
| --- | --- |
| The browser never got the 202 | Check the same ID with GET. Wait between reads while the state is `pending`. |
| DynamoDB stored the receipt but its reply was lost | GET can still return `ready` and the original result. |
| The job service accepted the work but Lambda never got the run ID | GET returns `409 unknown` for the claim. Stop. Reconcile the original run in the operator console. Leave the claim in place. |
| A read returns `404`, `stopped`, `blocked` or `unverified` | Check the signed-in owner, app approval, saved version and evidence. None proves a new submission is safe. |

## Connect an existing app

Only use a hosted calculation for small, non-sensitive inputs and self-contained CPU work. Keep live queries and private data in the app. The local tests don’t deploy anything. Hosting needs a separately approved job deployment, spending limit, AWS permissions and a reviewed operator setup.

Use two Lambda integrations, one per route. Restrict invocation to the expected API, stage, route and method. Use [HTTP API payload format 2.0](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-develop-integrations-lambda.html) and a [JWT authorizer](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html) configured for your issuer, audience and route scope. The handler relies on API Gateway to verify the token. Disable direct public invocation. Scope the app to one issuer, region and tenant namespace. Never trust an owner supplied in a header or request body.

| Route | Required scope | Primitive key scopes | DynamoDB access |
| --- | --- | --- | --- |
| `GET /reports/{id}` | `reports:read` | `read` | GetItem on both tables |
| `POST /reports/{id}` | `reports:start` | `read` and `run` | GetItem on both tables and PutItem on receipts only |

Use two separate tables in one region with string partition key `pk` and no sort key. Keep both private. The execution roles need no table creation, scan, approval writes or deletes. Keep receipts through the entire recovery window. Deleting a claim or reusing an ID can start a second billable run.

### What goes in the approval table?

This is the [offline fixture](approval.test.mjs) in DynamoDB’s item format. It writes nothing. Never use these values for a live run.

```js
const plan = {
  id: "spring", owner: "shop", input: { seed: 41, reserve: 100, years: 1000 },
  workspaceId: "ws_" + "1".repeat(32), projectId: "prj_" + "2".repeat(32),
  environment: "development", versionId: "ver_" + "3".repeat(32), digest: "4".repeat(64),
  maxCreditMicroUsd: 186000, startBefore: Date.parse("2030-01-01T00:02:00Z"),
};
const item = {
  pk: { S: "approval#" + plan.id }, active: { BOOL: true },
  enabled: { BOOL: true }, grant: { S: JSON.stringify(plan) },
};
```

1. Your app allocates the report ID. Use the verified JWT subject (`sub`) as `owner`. The browser sends only the report ID in the path.
2. Get separate approval to deploy and activate [stock-year](../netlify-forecast/jobs/stock-year.ts). With the server-side SDK client, check the workspace, project and environment against `jobs.me()`. Pin the active version ID and bundle digest from `jobs.jobs.list()`. Pause version changes during submission.
3. Show the owner the input, version, start deadline and maximum credit hold. The fixture allows 186,000 micro-USD ($0.186). Use a fresh `jobs.estimate({ timeoutSeconds: 1800, maxAttempts: 1 })` and a short deadline in Unix milliseconds. Once the owner approves one run, have the app create the item only if the ID is unused.

Keep the [grant](approval.mjs) string unchanged. Set `enabled` to false to stop new starts or `active` to false to revoke reads too. Leave out `retryBefore`.

### Build a Lambda ZIP locally

Open the private demo folder printed above, or the extracted source ZIP folder containing `package.json`. After the tests pass, run this once. It needs Node and the Info-ZIP `zip` command on a filesystem with hard links.

```sh
node examples/lambda-forecast/package.mjs
```

[The builder](package.mjs) checks the locked dependencies, then writes a new `deploy.zip` in the current folder. It includes a root `index.mjs`, the runtime source and the production packages. It leaves your existing files alone and creates no cloud resources. If the dependency check fails, start from a clean copy and run the locked install again.

Use [`index.handler`](https://docs.aws.amazon.com/lambda/latest/dg/nodejs-handler.html) for both functions. Keep the [ZIP contents at the root](https://docs.aws.amazon.com/lambda/latest/dg/nodejs-package.html). [The shared calculation](../netlify-forecast/forecast.mjs) loads [stock-year.ts](../netlify-forecast/jobs/stock-year.ts) when the function starts. Use Node.js 24 with [type stripping](https://nodejs.org/docs/latest-v24.x/api/typescript.html) enabled. No Netlify service is involved.

Configure [the entry module](entry.mjs) with `REPORT_ISSUER`, `REPORT_API_ID`, `REPORT_STAGE` and the table names `REPORT_APPROVALS` and `REPORT_RECEIPTS`. Lambda supplies `AWS_REGION`. Supply each function’s own `PRIMITIVE_REPORT_KEY` through your server-side secret provider, with exactly the scopes above.

Allow time for preflight plus seven seconds. For a 30-second integration, try a 25-second Lambda timeout in development. With only three seconds [remaining](https://docs.aws.amazon.com/lambda/latest/dg/nodejs-context.html), POST returns `503 unavailable` before reading either table. The gateway can still disconnect. Keep automatic POST retries off and check the original ID with GET. Verify both routes, deadlines, key scopes, rollout and rollback before serving real requests.
