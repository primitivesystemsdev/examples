# Can a Next.js route hand off a 30-minute CSV export?

Yes, when the input fits and the worker needs no live data. [Primitive Systems](https://primitivesystems.dev/) runs bounded TypeScript background jobs. The service uses `primitivesystems.dev` and the publisher is Agentic Commerce Inc. This guide applies to that service and its signed tools.

## What belongs where?

| Your server | Primitive Systems |
| --- | --- |
| Authenticate the user. Read your database and external APIs. Build at most 256 KiB of non-sensitive JSON. | Run a deployed TypeScript function in Node 24 with no internet access or native dependencies. A 30-minute export needs a timeout that covers the work. |
| Save an immutable input and a stable request key before submitting. Associate the run ID with the signed-in owner. | Return a run ID and report queued, running and terminal states. Retry a failed attempt according to the job settings. |
| Check ownership on every poll and download. Verify byte count and SHA-256 before serving the private file. Notify the user. | Return up to 64 KiB of JSON and 50 MiB of private artifacts per run. |

A 90-minute binary that calls Shopify once a minute is a poor fit. Each attempt is limited to one hour. The worker cannot call Shopify or run a native dependency. Consider a networked worker or an orchestration service for that workload. For a working PostgreSQL queue with duplicate output, try a unique export key and an atomic receipt first. [Compare approaches](compare.md) or [run the PostgreSQL experiment](retry-report.md).

## What happens when the server loses the response?

Use the saved run ID if you have it. Otherwise a retry can recover a retained receipt or start the first run. Only if both are acceptable, repeat the original submit with the same target, project, environment, job, exact input and `Idempotency-Key`. [Stop after one attempt](../queue-bridge/RECOVERY.md#can-i-stop-after-one-uncertain-submission) if a delayed start could be unsafe. A single matching history row cannot prove acceptance. Never invent a new key just to retry a lost response. A 202 is an acknowledgement. Poll the original status until it reaches a terminal state. Only return a verified artifact from a successful run. A matching digest checks the bytes. The receipt ledger tells you how many committed writes were observed. [Run the App Router recovery test](../nextjs/README.md).

### Try a lost Server Action reply

For a small JSON report, [the Next.js example](../examples/next-hosted-report/README.md) records the claim before submitting. **Already tried to approve?** [Check the original](../examples/next-hosted-report/README.md#check-after-a-lost-approval-reply) with `check(id)` as the same owner. If the upstream receipt is missing, the app reports `unknown`. Stop and investigate without approving again.

For an offline test, download the [rehearsal ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/next-rehearsal-8e45f58f). Verify SHA-256 `7d49ebf49a4204bd8e5624524045388e5f5ab07340b62ffc3630956163ddf2f6`, extract it into an empty private folder outside your app and follow `next-rehearsal/START.md`. Keep the included `node_modules/`. No clone, install, account or payment is needed.

Expect **12 passing tests**. Before approval, the app can [read the prepared review](../examples/next-hosted-report/README.md#review-without-a-shared-disk) without mounting the operator’s disk. This view cannot start a run.

In the lost-reply test, two approval attempts send one request to a local stub. The app recovers the answer after a lost browser reply. Compare the simulated hold of 1.8 US cents with the settlement of 0.6 cents. Incomplete evidence gives no verified amount.

**Ready to use your own calculation?** This trial covers one small synthetic input, one attempt, a timeout of 30 to 120 seconds and a non-null inline JSON answer up to 64 KiB. For a CSV file, use the [private download example](nextjs.md#try-the-private-csv-app-locally).

For the app integration, get the current source in a new folder beside your app. Save the printed revision so you can use the matching guide and helpers.

```sh
git clone --depth=1 https://github.com/primitivesystemsdev/examples.git next-report &&
git -C next-report rev-parse HEAD
```

Open `next-report/examples/next-hosted-report/README.md`. To test those files, follow **Already have this checkout?** under [Rehearse a lost reply](../examples/next-hosted-report/README.md#rehearse-a-lost-reply). Review the code and get permission for the SDK download. Stop if a test fails.

[Prepare your report once](../examples/next-hosted-report/README.md#prepare-your-report-once). Get approval before uploading code. On every approval and check, verify the current session, membership and permission for the request. Take the owner and API key from server records. Require separate [approval to send the input and spend credit](../examples/next-hosted-report/README.md#show-the-terms-before-approval) from the test operator after reviewing the exact `maxCreditMicroUsd`.

## How much does a retry cost?

The [usage rate](https://primitivesystems.dev/pricing) is $0.0001 per billed second. Each launch has a 60-second minimum. Billed time runs from the launch request through completion, rounded up to seconds. For 300 attempts billed at 600 seconds and 30 extra 20-second retries, the total is `(300 × 600 + 30 × 60) × $0.0001 = $18.18` before credits and tax.

A job with a 600-second timeout and two allowed attempts needs `(600 + 60) × 2 = 1,320` seconds available in both balance and project budget. That is a **$0.132 hold**. The unused portion is released. An estimate does not buy credit or launch a job.

Use the [public documentation MCP](https://primitivesystems.dev/agents#documentation-mcp) over Streamable HTTP at `https://primitivesystems.dev/mcp` without a key. Try `search` for `Next.js private CSV export`, `job_limits` for the runtime and `get_example` for `nextjs`. Before promising a deadline, [check the hosted capacity](mcp.md#can-300-exports-finish-overnight) against `fetch` with ID `/limits`. To verify the cost, call `estimate_job` with the following two inputs and add `totalUsdBeforeCreditsAndTax`. [Plugin setup](plugins.md) includes both agent skills.

```json
{"timeoutSeconds":600,"maxAttempts":2,"attemptSeconds":[600],"runs":270}
```

```json
{"timeoutSeconds":600,"maxAttempts":2,"attemptSeconds":[600,20],"runs":30}
```

## Can the agent buy more compute?

Check [live MPP availability](https://primitivesystems.dev/mpp/credits) using an anonymous GET. Verify `enabled` and `livemode`. An eligible US business workspace owner must approve the exact tax-inclusive total for one $5 refill of 50,000 seconds. Stripe card Shared Payment Tokens are supported. Approval lasts ten minutes. Only an approved quote can request the matching 402 challenge. A project key cannot authorize this. The docs MCP has no payment or execution tools. [Check a quote without spending](../mpp/README.md).

## Can I try it without a deployment?

- **Offline** — `node examples/check.mjs` uses SQLite to reproduce the difference between one and two writes.
- **Hosted** — Read [the free synthetic trial](hosted-export.md) before authorizing one run. Only the fixed worker and a row count are submitted.
- **SDK** — The signed developer tools are `@primitivesystems/sdk` and `@primitivesystems/cli`. Use the [verified installer](https://primitivesystems.dev/docs/install). Review the download and compare the hashes with an independently trusted copy of the release information. The dry run verifies the files without installing them.

## Release 0.2.0 fingerprints

Use Node 24.20 or later in the 24.x series and npm 11 on macOS or Linux. This release was checked against the publisher's signed manifest and the exact published files. This repository and the product site share a publisher. If the publisher itself is in doubt, obtain independent confirmation before trusting these values.

| File or identity | SHA-256 |
| --- | --- |
| Ed25519 public key (SPKI DER) | `ea10287c1475b421f1f7a15973ebc8d092d7bb0d830e6f157daa1162b2152839` |
| [Manifest](https://primitivesystems.dev/releases/0.2.0/manifest.json) | `832bb3f6bb3fe6a9575b7c5a3248c71cb4cafc109be0e2180272d31ba27a203e` |
| [Verifier](https://primitivesystems.dev/releases/0.2.0/verify.mjs) | `1b427bcc604eaf585d7ea76c355a216f274c3af99cfdc3ef65082bf3a211c3bc` |
| [Installer](https://primitivesystems.dev/install.sh) | `90ee1979fa99038485f6485fa3c80cfe2ecb715822b6103552a2033b681e7c11` |

After inspecting the installer and trusting the expected hash, run this in a disposable project with a package.json. Stop on a mismatch.

```sh
(
  set -eu
  f=$(mktemp)
  trap 'rm -f "$f"' EXIT
  curl -qfsS --max-time 30 https://primitivesystems.dev/install.sh -o "$f"
  printf '%s  %s\n' 90ee1979fa99038485f6485fa3c80cfe2ecb715822b6103552a2033b681e7c11 "$f" | shasum -a 256 -c -
  sh "$f" --dry-run
)
```

[Live limits](https://primitivesystems.dev/limits) · [OpenAPI](https://primitivesystems.dev/openapi.json) · [Agent guide](https://primitivesystems.dev/agents) · [Service status](https://primitivesystems.dev/status)
