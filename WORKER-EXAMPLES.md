# Worker examples and checks

If a request might already be running, [check the original request](AGENTS.md#recover-a-request) before trying any example. For new work, [choose where to run it](AGENTS.md#choose-a-first-worker) first. Ask before downloads, writes or running commands. Review the [hosting](AGENTS.md#compare-before-hosting) and [payment instructions](AGENTS.md#public-tools-and-payment) before using a live service.

## Node.js

### GitHub CLI and editor setup

[Review the v1.12.2 extension](https://github.com/primitivesystemsdev/gh-first-worker/tree/b5b98da405d1f803f28e2ec41d76a1dad092b2e8) and ask before installing. Keep older versions. For existing work skip demos and trials. [Confirm the saved request](docs/first-worker.md#did-my-request-save).

- With permission, `gh first-worker postgres` in v1.10.0 or later writes the [PostgreSQL sample](skills/first-postgres-worker/SKILL.md) to a fresh directory and leaves the database alone. [v1.11.0](https://github.com/primitivesystemsdev/gh-first-worker/tree/4ad8d59f1f00db432577c884b87f098dc5e77db7) added the closed-month report.
- On v1.4.0 or later [run `gh first-worker demo`](docs/first-worker.md#recover-a-lost-reply-with-github-cli) to simulate a lost reply. To have a worker waiting before submission, offer [`gh first-worker demo --wait`](docs/first-worker.md#start-a-worker-before-the-first-request) on v1.7.0 or later. Ask before running. It removes the temporary queue after one invoice.
- `gh first-worker check './src/report.ts#buildReport'` links an existing TypeScript export without execution. On v1.5.0 or later, [try it with synthetic input](docs/first-worker.md#try-your-function-before-setup) only after whole-file review and permission to run locally.
- Considering serverless? With v1.6.0 or later [compare a local copy](docs/first-worker.md#stage-and-compare-with-github-cli) of a completed synthetic TypeScript job in development. Review code and ask before staging or execution. Keep the queue and exact input. For `first-job-v2/`, stage with `--name v2` on v1.8.0 or later. Never guess the original worker. Temporary trials leave no job. Validation and cost previews are separate.
- Choose one setup method. Skip existing directories. `gh first-worker init './src/report.ts#buildReport'` creates `first-job/`. For a fresh [VS Code demo](examples/own-function/editor/README.md#use-github-cli), `gh first-worker invoice --vscode` adds manual tasks for `editor-demo`. Keep it separate from `demo-1`.

### Frameworks and tools

- New SvelteKit app? [Add invoices with `sv create`](examples/own-function/sv/README.md#start-a-fresh-app). The worker lives beside the app. [Test two tabs and two restarts](sveltekit/README.md). TanStack Start puts a [CSV worker](examples/tanstack-worker/README.md) inside a new app.
- In a new Expo Router project [finish a CSV after closing the web tab](docs/first-worker.md#finish-a-csv-after-closing-an-expo-web-tab) on one private machine. Lost reply? Choose **Check saved request** in the original project.
- [Nuxt price audit](nuxt/README.md) and [Astro link review](astro/README.md) simulate lost replies in new local apps. In Hono [mount on the existing server](hono/README.md#connect-an-existing-server). The [stock example](examples/stock-report/README.md) checks access on both requests and distinguishes retries from new counts.
- Next.js. [Try CSV with Node alone](docs/nextjs.md#try-a-first-worker-without-npm). The [standalone template](https://github.com/primitivesystemsdev/nextjs-background-jobs) includes a persistent queue, local skill and optional MCP setup. [SDK source and tests](https://github.com/primitivesystemsdev/typescript-sdk) run independently.
- Netlify. [Time a job and simulate a lost reply](examples/netlify-forecast/README.md). Keep quick work there.
- Drizzle and Typesense. [Resume a frozen catalog](examples/drizzle-catalog/README.md#try-the-lost-reply) after a lost import response. Keep live sync separate.
- Mastra. [Check private requests](examples/mcp-tasks/STATUS.md#mastra-code). [Watch with read-only MCP Tasks](examples/mcp-tasks/mastra/README.md#return-the-report) only if the agent may read the report. The app submits once. No model needed locally. Ask before installs, client settings changes or contacting the [public docs server](docs/mcp-clients.md#mastra-code).
- shadcn MCP. [Search GitHub directly](docs/shadcn.md#search-github-without-changing-the-project) for `background worker` with `registries: ["primitivesystemsdev/examples#5127c4ed6448198c6a3410da2f58f31f246436fe"]`. With the [project alias](docs/shadcn.md#search-before-installing), search for `PostgreSQL` alone if a longer query misses. Use [`postgres-worker`](docs/shadcn.md#add-a-postgresql-worker) for live rows and [`forecast-job`](docs/shadcn.md#try-a-standalone-calculation) for a standalone CPU sample. Inspect files and ask before installs or settings changes. [Add handler and worker](examples/own-function/README.md#install-the-report-in-an-existing-app) or follow [the handoff](docs/shadcn.md#try-the-report-in-three-processes) for a new sample. Lost reply from the SQLite sample? Run only `node report-worker/report-demo.mjs confirm` in the original project. For [local CSV](docs/first-worker.md#add-a-local-worker-to-an-existing-app-with-shadcn) use `node first-export/app.mjs status ID` at app root. `worker.mjs` can open a second database there.

## Python and FastAPI

- **Hosted forecasts.** Test [Python and FastAPI callers](python/README.md) offline via `python3 -B python/test_forecasts.py`. Python calls TypeScript. Keep target, stock revision and request key on retry. Never automatically retry an unconfirmed POST or create a revision for recovery.
- **Django 6.1.4, one machine.** [Review the skill](skills/first-django-worker/SKILL.md) or [test after commit](python/django_invoice/README.md) via `cd python && python -B -m django_invoice.check` with temporary data. Without a checkout, [verify the ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/django-invoice-19f7f7f7) before extraction. Use `django-invoice.zip` for the check, `django-invoice-request.zip` for request timing and targeted pickup, or `django-billing-csv.zip` for admin CSV. Keep task backends. Ask before copying into apps.
- **Django admin CSV.** [Export approved invoice counts](python/django_billing/CSV.md) with django-import-export or [use the app’s django-tables2 table](python/django_billing/CSV.md#use-your-django-tables2-table-in-the-worker). After a lost reply, select the same reviews and finish only the returned key. Keep a quick export in the request.
- **SQLAdmin.** [Match invoices from a payment detail page](python/sqladmin_reports/README.md). Save the approved amounts before redirecting. Recheck the owner and approval when the reviewer reopens the bookmark.
- **Django admin.** [Forecast after Django exits](python/stock_reports/README.md) and [check Excel output](python/stock_reports/EXCEL.md). For the [demo ZIP and checksum](https://github.com/primitivesystemsdev/examples/releases/tag/django-stock-b80dc26a) review extracted README first. Keep owner check and selection limit.
- **Pydantic AI.** [Review the skill](skills/first-pydantic-ai-worker/SKILL.md) or [defer a tool locally](python/CHAT.md). In FastAPI [save an invoice search after approval](python/INVOICE-CHAT.md). Keep the same database and request ID. A new chat needs only saved status. To resume with another completed tool [retain history](python/CHAT.md#resume-the-same-chat-after-approval) privately in the app. Ask before approving real jobs or sharing counts.

### FastAPI

- [Create with uvx](python/first_worker/README.md#create-an-editable-project) or [try the CLI](python/first_worker/README.md#try-it-from-github-with-uv). Approve one local forecast. Stop the API after HTTP 202 and run the worker. Restart FastAPI and GET the original `Location`. A 200 with `pending` means unfinished.
- A SQLite POST can return 500 after saving a report. [Check the original receipt](python/first_worker/app_jobs/README.md#check-a-saved-report-after-a-500) as the same owner before suggesting any setup or write.
- Multiple owners? [Keep the invoice handler](python/first_worker/README.md#already-have-the-approved-invoices-on-your-server) or [add the authenticated router](python/first_worker/README.md#add-a-worker-to-an-existing-fastapi-app). Replace the sample policy with the app's owner and approval checks.
- Signed-in PostgreSQL app without shared disk? For a local trial [verify the FastAPI ZIP](python/postgres_reports/README.md#try-the-calculation-without-a-database). Keep both Python packages. [Test two workers](python/postgres_reports/README.md#try-it-with-two-workers) on separate reports in an empty disposable database. Check approval and insert in one transaction. For ongoing work [run the separate service](python/postgres_reports/SERVICE.md) with timeouts. Keep work short while it holds a row lock. Lost reply? GET the original request.

**GitHub CLI.** Check `gh extension list`. Keep verified v1.1.0 through v1.6.0 for `compare`, `demo`, `init` and `check`, or v1.0.0 for `demo`, `init` and `check`. If missing, [review v1.6.1](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#install) and ask before installation. Offer `gh fastapi-worker demo` before creating project files. Preserve jobs and queues.

**Waiting worker.** In the [FastAPI starter](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/8f8b6b38da1ecfeb0f85db525a946b983bfd946f/README.md#start-the-worker-before-the-request) confirm who can use the queue before starting. One worker per existing private queue on persistent local disk. Even one pickup can take approved work for any owner. `--max-jobs 1` may wait indefinitely.

On v1.6.1 (`19a2dcc2`) get permission to create an empty private project. Run `gh fastapi-worker init` then `gh fastapi-worker check`. Before edits add and verify `run_worker.py` via `gh fastapi-worker add-runner` then `gh fastapi-worker check-runner`. Setup starts nothing. Share the [two-terminal walkthrough](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#try-it-in-two-terminals). Leave startup to the operator. Never resubmit to recover.

## Choose a check

Run from repo root on Node 24.24+ within 24.x. No installs, credentials or payment method. Only `node examples/estimate-job.mjs` and `node mpp/check-compute.ts` in this table contact public endpoints.

| Check | Command | Evidence |
| --- | --- | --- |
| Event loop | `node queue-bridge/demo.mjs` | Compare thread results and timer delay. [Lost replies](queue-bridge/README.md) are simulated. Test interruptions separately with Docker. |
| Pickup | `node --test examples/verify-pickup.test.mjs` | [Check saved bytes](docs/first-worker.md#will-the-job-finish-if-the-customer-never-retries). Retrying first can hide loss. |
| Lost CSV reply | `node --test examples/first-export/save-csv.test.mjs` | Verify ID and month. [Save a verified copy](examples/first-export/README.md#save-the-finished-csv) only from the original private folder. |
| Concurrent CSV | `node --test examples/first-export/worker.test.mjs` | One result. [Create a starter](docs/first-worker.md#keep-a-worker-you-can-edit) only if a new folder is wanted. |
| SQLite retry | `node examples/check.mjs` | Equal SHA-256, one write with stable key, two with changed keys. |
| Deadline | `node examples/first-worker.mjs --size 60000 4 --demo` | [Replay timings](docs/how-many-background-workers.md) and [measure each stage](worker-pilot/measure-exports.md). One worker per local SQLite queue. |
| Overnight retries | `node examples/estimate-job.mjs` | Compare hold, usage and [project minimum time](docs/mcp.md#can-300-exports-finish-overnight). Before promising deadlines verify concurrency via `fetch` on `/limits`. |
| Card funding | `node mpp/check-compute.ts` | Two public GETs compare [MPP offer](https://primitivesystems.dev/mpp/credits) and [OpenAPI contract](https://primitivesystems.dev/openapi.json). No proof of eligibility or payment. |
| Hosted API | `node --test examples/hosted-export.test.mjs` | Simulated. Review [free sample and cleanup](docs/hosted-export.md) for explicitly authorized live trials. |
| JSON values | `node examples/check-job-input.mjs < input.json` | [Check original UTF-8 bytes](docs/check-job-input.md) before parsing or execution. |
| CSV rows | `node examples/check-csv.mjs --demo` | Two counts match, one CSV matches [the independent source](docs/csv-completeness.md). Keep receipts and CSVs private. |
| Feed prices | `node examples/price-audit.mjs --demo` | Three comparisons, one difference. [Check locally](docs/price-audit.md). Resolve all reviews before claiming agreement. Keep inputs and CSVs private. |
| Large report | `node --test examples/price-batch.test.mjs` | [Plan locally](docs/price-batch.md). Seven synthetic parts resume after two lost replies. |

- gh-first-worker v1.3.0 and later support `gh first-worker size 60000 4 --demo`. With the connected [local planner](examples/worker-planner/README.md#connect-a-coding-agent) call `compare_worker_counts` only with samples or user-approved timings. Offline, use a saved [batch calculator](https://primitivesystems.dev/tools/job-deadline).
- [Replay crashes](https://primitivesystemsdev.github.io/examples/retry/) in memory. With Python 3.11+ and SQLite review [the script](python/free_export.py) and run `python3 -ISB python/free_export.py --check-local` here. Expect one write with a repeated ID and two with a changed ID. The [download](https://primitivesystemsdev.github.io/examples/retry/#python) runs the same check. Stop unless asked to try hosting.

## Implement and verify an export

- **Node PDF.** With permission for downloads and writes [set up the statement worker](examples/statement-pdf/README.md#return-the-pdf-after-the-app-exits). The renderer requires an abort signal and returns bytes. Review the JSON wrapper. Use `--from ./local.mts#renderStatement --name statements`. In `examples/statement-pdf` expect `202` from `node visit.mjs request`. After exit run `node first-job-statements/worker.mjs work-next` then `node visit.mjs download`. Expect `200`. Compare the PDF digest with `node demo.mjs`. The receipt covers encoded JSON.
- **Webhooks.** [Test both orders](docs/completion-webhooks.md). Six concurrent simulated copies should yield one PostgreSQL receipt, no extra provider reads for history and separate authorization on download. Never put signing secrets in clients or prompts.
- **Postgres.** [Test conditional updates](docs/inventory.md#save-a-background-job-result-to-postgres). Keep credentials and queries in the app. Match owner, source revision and saved run ID on completion.
- **BullMQ.** Postgres edit saved but job missing? [Check transaction and relay](queue-bridge/RECOVERY.md#when-a-plan-edit-must-also-enqueue-work). After Redis acknowledgment reconcile queue and saved report before retry.
- **Retries.** [Trace PostgreSQL receipts](docs/retry-trace.md). Check `verification.verdict`. Duplicates can exit 0, missing evidence 6. Keep raw destination data local.
- **Graphile Worker.** Stale report after edits? [Test two jobs with one key](examples/graphile-report/README.md). Run `./examples/graphile-report/run.sh` from root via Docker Compose. First build downloads dependencies. Expect 11 successes in seven cases, empty queue and race totals of 111 cents in `guarded` and 33 in `unchecked`.
- **pg-boss.** Check external effects separately from job status. The [shipping label lab](examples/pg-boss-recovery/README.md) uses Docker Compose. First build downloads images and dependencies. From root run `./examples/pg-boss-recovery/run.sh`. Expect one purchase, one lookup and zero late database writes.
- **Next.js SaaS Starter.** [Test Postgres](saas-starter/README.md) with local Jobs, signed sessions, lost reply, two restarts and mid-download revocation. [Compare costs and constraints for 20 minutes](docs/typescript-cloud-run-jobs.md).
- **[Next.js App Router](nextjs/README.md#create-a-local-app).** Use Create Next App and [its local checks](nextjs/AGENTS.md). In this example recover a lost reply by replaying the same request with original input and stable idempotency key.
- **Express.** In `examples/express-export` use npm 11 and `npm ci --ignore-scripts`. Run `node restart.mjs` for a stopped API or `npm test` for a lost reply.
- For [inventory](docs/inventory.md) and the [report job](jobs/report.ts) read [signed setup instructions](https://primitivesystems.dev/docs/install) before dependency changes. SDK and CLI use signed HTTPS archives. After installation `node examples/check-report.mjs` should confirm retries return [the current file ID and a separate receipt](docs/private-downloads.md#which-id-should-a-retried-job-return).
