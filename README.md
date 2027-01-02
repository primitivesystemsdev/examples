# Primitive Systems · Background workers for web apps

**Already submitted or unsure?** [Check the original request](#already-sent-a-request). Skip setup and don’t submit again.

Your route times out after 10 seconds. Save the request, return a status URL and let a worker finish the report after the tab closes.

**Still choosing where the report should run?** [Check a month of invoices without setting up a queue](docs/standalone-report.md). You can verify the answer by hand and run the same calculation locally.

**Ask your coding agent**

> Move my 90-second report to a worker. Keep `buildReport`. Reuse our queue if it fits. Show me the files you’d add. Ask before downloading, editing or running code.

[Try your JavaScript function](docs/first-worker.md#check-a-javascript-function-before-setup) · [Your TypeScript report](#run-your-typescript-report-after-the-tab-closes) · [Local CSV](#did-a-retry-write-the-same-csv-twice) · [Python](python/own_calculation/README.md) · [FastAPI](AGENTS.md#fastapi) · [Coding agents](AGENTS.md)

## Did a retry write the same CSV twice?

Try a local CSV in an empty private folder. No account needed. Use npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Approve the CLI download and execution first. Stop if 0.100.0 is unavailable.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.100.0 --local-sample
```

The worker crashes after saving 200 synthetic rows. Look for `"attempts":[42,0]` and `"writes":1`. The retry skips the write. The demo removes its database.

[Compare retry IDs](WORKER-WALKTHROUGHS.md#did-a-retry-write-the-same-csv-twice) · [Keep a queue across restarts](#run-your-first-background-job)

## Run your TypeScript report after the tab closes

Reuse a queue that meets the deadline. Keep short, interruptible work inline. For live orders or separate hosts, [use PostgreSQL](examples/first-worker-package/README.md#start-a-postgresql-worker).

[Get a two-file example](docs/first-worker.md#try-the-report-in-your-app) · [Next.js](AGENTS.md#choose-a-first-worker) · [Choose a host](docs/first-worker.md#where-should-a-90-second-report-run)

For SQLite, share a private, persistent disk on one Mac or Linux host. Use npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Record `pwd -P` in your app package. If `first-job/` exists, [check it](#already-sent-a-request) and skip setup.

**Plan your report.** Use a trusted, pure function and synthetic `sample.json`. Limit JSON input and result to 256 KiB each. Use your file and export in all three commands.

Get approval to download and run the CLI and save a private plan. Use an unused path for `worker-plan.json`. `--yes` keeps npm’s prompt out of the plan.

```sh
(umask 077 && set -C && npx --yes --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.100.0 --plan-function './src/report.mts#buildReport' > worker-plan.json) &&
cat worker-plan.json
```

Planning reads your entry without running it. Don’t edit or commit the plan. Stop on any error and keep the files.

**Review the plan.** Require `schemaVersion: 1`, `stop: true` and `setupAuthorized: false`. Match `entrySha256` to your source. Check `files` (paths, sizes and digests), `argv` and your imports. If the source changes, review a new plan under another name.

**Create the worker only with setup approval.**

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.100.0 --init --from './src/report.mts#buildReport'
```

**Check the new files** before editing or running anything in `first-job/`.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.100.0 --check-function-setup './src/report.mts#buildReport' < worker-plan.json
```

Continue only on exit 0 with `{"schemaVersion":1,"stop":true,"setupAuthorized":false,"planMatches":true,"checkedFiles":12}`. Otherwise stop, keep the plan and folder and don’t repeat setup.

Stop unless `spec` and `sha256` in `first-job/job.json` match the reviewed export and digest. The check skips imports. Review your code and imports before approving `check-module`. It runs top-level code with your permissions.

Skip the printed `demo-1`. [Check the module and save `report-1` once](examples/first-worker-package/README.md#check-the-module-and-save-one-report). Reopen the original folder and `confirm` with unchanged bytes.

- Stop on errors, a missing or wrong ID or `conflict` even at exit 0.
- For `pending`, use `work-checked` only with approval and no active worker.
- For `succeeded`, read the answer with `result-checked`.

## Add a worker to your app

**Try a second local job.** After verifying `report-1`, print the two-terminal steps.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.100.0 --help app
```

Already tried `app-2`? Wait for the save to settle and use only step 3 with the original bytes.

For a fresh `app-2`, require `{"pending":0,"completed":1}`, no other workers or writers and approval. Start the one-job worker. After `Ready.` submit once from Node within 60 seconds. On timeout or lost reply, use only step 3.

[Keep a worker running](examples/first-worker-package/npm.md#run-your-typescript-function-from-your-app) only for approved work. Authorize every call.

- Store owner, unique ID and exact bytes on the server before `requestJobChecked`. Return 202 only after saving.
- On refresh or lost reply use only `readJobChecked`. Check `ok` and `"value" in job` since `null` can be valid. Validate the result and recheck access before sharing.

**No worker host?** Use standalone TypeScript without runtime imports, network or file access. Limit non-sensitive wrapped input to 256 KiB and the non-null inline result to 64 KiB.

With approval, [compare `report-1` locally](docs/worker-hosting.md#try-your-90-second-report-on-primitive). Start at **Stage the job** or [check an existing stage](docs/worker-hosting.md#check-the-existing-stage). This uploads nothing. Stop unless `matchesSavedResult: true` with no `hostedTrialIssue`.

For [one paid hosted run](docs/worker-hosting.md#compare-one-hosted-answer), approve deployment separately from sending input and spending credit. After any submission attempt, [read the original records](examples/bring-a-job/TERMINAL.md#read-the-original-records) only.

## Already sent a request?

Wait for the save to settle. Read only. Use the same account, disk, folder, queue, ID and exact input. Stop if unsure.

- [Function or invoice](docs/first-worker.md#did-my-request-save) · [November CSV](WORKER-WALKTHROUGHS.md#reopen-the-november-export) · [HTTP or tool](AGENTS.md#missing-http-or-tool-reply)
- [Hosted CSV](docs/hosted-export.md#keep-the-csv-or-recover-a-lost-reply) · [Hosted TypeScript](examples/bring-a-job/TERMINAL.md#read-the-original-records)
- [Python, Vite, PostgreSQL, forecasts and more](WORKER-WALKTHROUGHS.md#already-sent-a-request)

## Run your first background job

[Save an invoice in `invoice-worker/`](WORKER-WALKTHROUGHS.md#run-your-first-background-job) and close the terminal.

### Finish the invoice from a new terminal

[Confirm `demo-1` before pickup](WORKER-WALKTHROUGHS.md#finish-the-invoice-from-a-new-terminal). Expect a total of 250 cents. Then [start a worker before a fresh `wait-1`](examples/first-worker-package/README.md#start-the-worker-before-the-request). Already tried it? Go straight to `confirm`.

### Compare the invoice for a serverless host

[Check the 23-byte answer locally](WORKER-WALKTHROUGHS.md#compare-the-invoice-for-a-serverless-host).

### Pick a different first example

[Find your stack](WORKER-WALKTHROUGHS.md#pick-a-different-first-example) · [Deployment options](WORKER-WALKTHROUGHS.md#add-a-worker-to-your-app)

<details>
<summary>Keep a 100,000-row CSV or recover a November export</summary>

## Close the terminal before your CSV is ready

[Save once and reopen SQLite](WORKER-WALKTHROUGHS.md#close-the-terminal-before-your-csv-is-ready) · [Offline checkout](WORKER-WALKTHROUGHS.md#try-a-csv-offline-from-a-checkout)

### Use VS Code without local Git or Node

[Open a verified Dev Container ZIP](WORKER-WALKTHROUGHS.md#use-vs-code-without-local-git-or-node).

### Use local Node and npm

[Create a new `first-export/`](WORKER-WALKTHROUGHS.md#use-local-node-and-npm) in an empty private folder.

### Reopen the November export

[Check the original queue and month](WORKER-WALKTHROUGHS.md#reopen-the-november-export) before pickup. Stop on an uncertain restore.

</details>

## Which example should I run?

[Full catalog](EXAMPLE-CATALOG.md) · [Frameworks and checks](WORKER-EXAMPLES.md) · [Detailed walkthroughs](WORKER-WALKTHROUGHS.md)

<details>
<summary>Web apps, files, automation, deployment and recovery tests</summary>

### Web apps

[CSV with Express stopped](examples/express-export/README.md) · [All web apps](EXAMPLE-CATALOG.md#web-apps)

### Files and reports

[Check for missing rows](docs/csv-completeness.md) · [Files and reports](EXAMPLE-CATALOG.md#files-and-reports)

### Agents and automation

[Handle a tool timeout](docs/agent-tool-timeout.md) · [Webhooks and workflows](EXAMPLE-CATALOG.md#agents-and-automation)

### Queues and deployment

[Pickup without a retry](docs/first-worker.md#will-the-job-finish-if-the-customer-never-retries) · [Queues and hosts](EXAMPLE-CATALOG.md#queues-and-deployment)

## Can a customer close the tab and get a private CSV after a deploy?

[Test a restart and revoked access](saas-starter/README.md) with a simulated Jobs API.

## Should we replace an existing worker?

[Check stalls and duplicates](WORKER-WALKTHROUGHS.md#should-we-replace-an-existing-worker).

## Run the report locally

[Test a crash after commit](WORKER-WALKTHROUGHS.md#run-the-report-locally).

## Recover a lost Next.js response

[Verify a private download after restart](WORKER-WALKTHROUGHS.md#recover-a-lost-nextjs-response).

## Run a Monte Carlo inventory simulation in TypeScript

[Check stockouts with a fixed seed](WORKER-WALKTHROUGHS.md#run-a-monte-carlo-inventory-simulation-in-typescript).

## Check a payment request without paying

[Inspect a public offer](WORKER-WALKTHROUGHS.md#check-a-payment-request-without-paying). A 402 requests payment.

</details>

## Use the public docs in a coding agent

> Read our handler and deployment docs. Which work has to survive a restart? Can we reuse a queue? Suggest a test for a lost reply. Stop before downloads, edits or execution.

[Task index](llms.txt) · [MCP clients](docs/mcp-clients.md) · [Plugin ZIP and checksum](https://github.com/primitivesystemsdev/examples/releases/tag/plugin-v1.0.4)

<details>
<summary>Choose a guide or test a chat tool</summary>

<a name="build-a-first-csv-worker-with-claude-code-or-github-copilot"></a>

### Install the first Node.js worker skill in your project

[Review the Node guide](WORKER-WALKTHROUGHS.md#install-the-first-nodejs-worker-skill-in-your-project).

<a name="preview-six-worker-guides-without-cloning"></a>

<a name="preview-seven-worker-guides-without-cloning"></a>

#### Preview eight worker guides without cloning

[Browse the guides](WORKER-WALKTHROUGHS.md#preview-eight-worker-guides-without-cloning).

#### Pin one guide to a Git commit instead

[Verify the revision and files](WORKER-WALKTHROUGHS.md#pin-one-guide-to-a-git-commit-instead).

### Let someone close the chat while a tool runs

[Resume Pydantic AI or AI SDK Chat](WORKER-WALKTHROUGHS.md#let-someone-close-the-chat-while-a-tool-runs).

### Standalone skills

[Diagnose retries offline](WORKER-WALKTHROUGHS.md#standalone-skills).

</details>

## License

The [MIT license](LICENSE) applies to the first-party example code and accompanying documentation in `examples/`, `jobs/`, `mpp/`, `n8n/`, `nextjs/`, `python/`, `queue-bridge/`, `saas-starter/` and `skills/`. The [plugin license](plugins/primitive-systems/LICENSE) lists its six covered files. The [public TypeScript SDK](https://github.com/primitivesystemsdev/typescript-sdk/blob/main/LICENSE) has its own MIT license.

These grants exclude branding, trademarks, the CLI, the hosted service and private platform code. Third-party code and dependencies retain their own licenses.
