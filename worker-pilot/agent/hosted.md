# Run a 90-second TypeScript report after a serverless request ends

**Lost the submission reply?** [Read the original terminal records](https://github.com/primitivesystemsdev/examples/blob/39917146eb321488f5b08970f01cb8d3d5099e5a/examples/bring-a-job/TERMINAL.md#read-the-original-records). Check Runs for a missing or unclear receipt. Never resubmit to check. Only `matched` verifies the answer.

Primitive can run a report that outlasts your route if the app can prepare a small, non-sensitive snapshot. You don’t need a worker host. Keep authentication, secrets and database access in the app.

Use one pure TypeScript function without runtime imports. Choose your own worker if the calculation needs network access, secrets or native binaries. The [trial limits](https://github.com/primitivesystemsdev/examples/blob/39917146eb321488f5b08970f01cb8d3d5099e5a/examples/bring-a-job/README.md#input-and-result-limits) are 256 KiB for the JSON request including its `input` wrapper and 64 KiB for a non-null inline JSON answer without an artifact reference.

## Check a sample locally

In a private folder on macOS or Linux, use Node 24.24+ on 24.x and npm 11. Get permission to download and run First Worker. No checkout, account or credit needed.

```sh
printf '%s' '{"units":[3,5,7]}' | npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.96.0 --check-stage-input
```

Expect `{"mode":"input-only","ok":true,"inputEnvelope":null}`. Change `7` to `"7"` and it flags list item 3. This checks synthetic input shape and size without running app code or submitting anything.

## Compare one answer

[Save and stage your report locally](https://github.com/primitivesystemsdev/examples/blob/39917146eb321488f5b08970f01cb8d3d5099e5a/docs/first-worker.md#try-your-90-second-report-on-primitive) with representative synthetic data. Review the function and staged files before approving each local execution. Raise the default 30-second timeout to 120 seconds for one attempt. Require `matchesSavedResult: true` and no `hostedTrialIssue`.

For [one paid development run](https://github.com/primitivesystemsdev/examples/blob/39917146eb321488f5b08970f01cb8d3d5099e5a/examples/bring-a-job/TERMINAL.md#start-with-the-local-match), use a verified account with workspace credit and an empty development project. Verify the destination, version, [pricing](https://primitivesystems.dev/pricing) and fresh estimate. The [120-second example](https://github.com/primitivesystemsdev/examples/blob/39917146eb321488f5b08970f01cb8d3d5099e5a/docs/first-worker.md#compare-one-hosted-answer) reserves $0.018 at `usage-usd-1`. The final charge can differ. Get approval to deploy, then separate approval to send input and spend credit once. Check the settled charge even if the answer differs.

[Connect the app](https://github.com/primitivesystemsdev/examples/blob/39917146eb321488f5b08970f01cb8d3d5099e5a/examples/bring-a-job/README.md#connect-the-app). Keep the project key server-side. Persist the owner, target, input and idempotency key before submitting. Save the run ID before returning HTTP 202. Recheck ownership on every read.
