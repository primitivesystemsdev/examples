# Worker examples by task

**Already sent a request?** [Check the original job](README.md#already-sent-a-request) before setup or another attempt.

| Goal | Start here |
| --- | --- |
| Check a calculation before moving it to a worker | Compare a known answer in [TypeScript](examples/shipping-quote/README.md) or [Python](examples/python-known-answer/README.md) without printing the report. |
| Build a Node.js worker without a framework | [Create a SQLite export worker from the terminal](docs/first-worker.md#keep-a-worker-you-can-edit) · [Inspect the code](examples/first-export/worker.mjs) |
| Add the first worker to a FastAPI app | [Run your own Python function](python/first_worker/README.md#run-your-own-function) or [pick up a stock forecast after FastAPI stops](python/first_worker/README.md) |
| Does my Next.js task need a worker? | [Choose between `after()`, a PostgreSQL worker and Vercel Workflow](docs/nextjs.md#choose-where-to-start) |
| Add a first background worker to a Next.js app | [Start with a private CSV, a retry and a download after restart](https://github.com/primitivesystemsdev/nextjs-background-jobs) |
| Run a first worker against live PostgreSQL rows | [Reconcile a month of orders](examples/postgres-worker/README.md) · [Return 202 and recover a lost reply](examples/postgres-worker/route.md) |

## Web apps

### Next.js, React Router, TanStack Start, T3 and Expo

| Goal | Start here |
| --- | --- |
| Recover a Next.js export after a restart | [App Router integration test](nextjs/README.md) |
| Let a customer close the tab and download a report after a deploy | [Next.js SaaS Starter and Postgres proof](saas-starter/README.md) · [Owner-only downloads](docs/private-downloads.md) |
| Handle a completion webhook before the API response or after a retry | [Next.js, six concurrent deliveries and one PostgreSQL receipt](docs/completion-webhooks.md) |
| How do I add a background job to the Next.js Supabase starter? | [Run a PostgreSQL orders report with Supabase Auth](examples/next-postgres/README.md#supabase-auth) · [Quote a stock forecast and reopen the result after signing back in](examples/next-supabase-forecast/README.md) |
| Run an orders report in a T3 app | [Check a NextAuth session and Drizzle grant, then keep working after HTTP 202](examples/t3-postgres/README.md). The worker shares PostgreSQL with the app. |
| Start a background worker in React Router 8 | [Queue a palette contrast report, stop the server and reopen the finished report](examples/react-router-worker/README.md) |
| Generate a TanStack Start app with a first worker | [Finish a local CSV after restart and check its status page](examples/tanstack-worker/README.md) |
| Run a TanStack Start report on PostgreSQL | [Return 202 from a server route and check the same report after a reload](examples/tanstack-postgres/README.md) |
| Start a job from a TanStack Start server function | [Recover a dropped reply and reload the forecast in the same session](tanstack-start/README.md) |
| Close an Expo Web tab while a CSV is pending | [Save the request in Expo Router and finish it in a local Node process](docs/first-worker.md#finish-a-csv-after-closing-an-expo-web-tab) |

### Express, Fastify, Hono, GraphQL, Meteor and BFFGen

| Goal | Start here |
| --- | --- |
| Why does a retry still say 202 after the invoice is ready? | [Check the saved result in Express after a lost reply or an expired idempotency key](examples/express-idempotency/README.md) |
| Finish a CSV while Express is stopped | [Save a request, run the SQLite worker, then download after restart](examples/express-export/README.md) |
| Did the support report save before the tab closed? | [Check the same ID in Express](examples/express-export/backlog/README.md) or [ask AI SDK Chat for the status](examples/ai-sdk-chat/backlog/README.md) |
| Find a CSV on another device after closing the tab | [Let a signed-in user find and download a saved export without the request key](examples/express-export/README.md#find-an-export-from-another-device) |
| Check a CSV export after a lost 202 | [Run a GET-only Bruno collection against the restarted Express API](examples/express-export/bruno/README.md) |
| An approved build in Fastify 5 | [Save it and check the result after a restart](examples/fastify-report/README.md#save-an-approved-build-report) with a bodyless POST and GET |
| Process an upload in Fastify 5 | [Save a JSON manifest](examples/fastify-report/README.md) or [accept a multipart CSV](examples/fastify-report/README.md#upload-a-csv-from-a-form) and download the report after restart |
| Add a first worker to a Hono API | [Finish a stock report after the app exits](examples/stock-report/README.md) or [recover a lost SDK receipt](hono/README.md) |
| Did a GraphQL mutation run after a 504? | [Recover a cut plan with Apollo Client and a separate worker](examples/graphql-cut-plan/README.md) |
| Retry a Meteor Method after a disconnect | [Queue a delivery route, stop Meteor and recover the shortest trip](examples/meteor-routes/README.md) |
| Can I start a job if one service is down? | [Check a partial BFFGen response before planning a vehicle load](examples/bffgen-load/README.md) |

### SvelteKit, Nuxt, Nitro, Astro and Solid

| Goal | Start here |
| --- | --- |
| Start a worker from a SvelteKit form action | [Download a saved CSV after a restart](examples/own-function/sv/README.md#download-a-saved-csv). [Use `sv create` to add a local invoice worker](examples/own-function/sv/README.md#start-a-fresh-app) or [recover a saved reorder plan after restart](sveltekit/README.md) |
| Recover a price audit after a Nuxt restart | [Create a Nuxt app](nuxt/README.md#try-the-failure-locally) and recover a missing reply in the same session |
| Two Nitro tasks return the same report | [Save separate SQLite requests and pick up the second after a restart](examples/nitro-reports/README.md) |
| Run a background job from an Astro Action | [Start with Create Astro](astro/README.md#try-it-locally) and recover a missing link report without browser JavaScript |
| Finish an export after closing a Solid 2 tab | [Set up the monthly CSV app and run its worker in another terminal](docs/first-worker.md#run-a-monthly-export-in-solid-2) |

### FastAPI, Django admin, Flask and standalone Python

| Goal | Start here |
| --- | --- |
| Will a FastAPI background task survive a crash? | [Restart FastAPI in the browser](https://primitivesystemsdev.github.io/examples/fastapi/) · [Test both apps with one Python file](worker-pilot/fastapi/README.md#run-it-without-cloning) · [Recover a lost reply](python/README.md#do-fastapi-backgroundtasks-survive-a-server-restart) · [Poll after 202](python/README.md#how-do-i-poll-after-fastapi-returns-202) |
| Show job progress in FastAPI | [Compare polling, SSE and WebSockets on the same saved forecast](python/forecast_events/README.md#polling-sse-or-websockets-for-job-progress) |
| Can FastAPI and the worker run on different machines? | [Download the PostgreSQL worker](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-postgres-worker-e0ca0c25), [verify and unpack it with `gh fastapi-worker init-postgres`](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#use-postgresql-without-a-shared-disk), [try an invoice report offline](python/postgres_reports/README.md#try-the-calculation-without-a-database) or [keep a worker running on a separate host](python/postgres_reports/SERVICE.md) |
| Add a background job to the Full Stack FastAPI Template | Keep `CurrentUser`. [Try SQLite on one disk](python/first_worker/full-stack-fastapi.md) or [download the PostgreSQL worker and dashboard](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-template-reports-691756d6). [Check the ZIP](python/postgres_reports/full_stack/README.md#prepare-a-copy-for-the-template) or [reopen an existing report](python/postgres_reports/full_stack/README.md#check-a-saved-report-from-the-dashboard). Lost the POST reply? [Check the saved report from Python](python/postgres_reports/full_stack/README.md#check-a-saved-report-from-python) with `openapi-python-client` 0.30.0. It uses only GET, shows whether a 200 means pending or completed, and verifies the owner and original March input. |
| Download an invoice PDF after the FastAPI app stops | [Render the file once and check access on every download](python/first_worker/README.md#download-a-saved-invoice-pdf) |
| Generate a PDF in a Python background worker | [Approve a forecast in FastAPI and save the original PDF after the worker exits](python/forecast_pdf/README.md) |
| Will the TypeScript worker agree with my Python result? | [Try both workers offline](examples/fastapi-match/README.md#download-the-march-example), [save the starter’s completed March receipt](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/3646f7a892179470db00db6da1d6851201538e70/README.md#compare-the-completed-march-match) or [check a saved FastAPI receipt](examples/fastapi-match/README.md#already-have-the-125-cent-march-receipt). No sign-in or package install needed for the local check. |
| Export selected rows from Django admin | [Submit after commit and recover a lost reply](python/stock_reports/README.md). Download a CSV or [make an Excel workbook with django-import-export](python/stock_reports/EXCEL.md). [Get the 30 KB demo](https://github.com/primitivesystemsdev/examples/releases/download/django-stock-b80dc26a/django-stock-reports.zip). |
| Find unfinished Flask exports after a restart | [List pending revisions, submit from the CLI and serve a private CSV](python/README.md#how-can-flask-return-202-before-the-worker-starts) |
| Run a Python function outside an HTTP request | [Save your Python file or package with its input](examples/python-project-job/README.md) or [run the stock forecast](python/first_worker/PROJECT.md#run-the-worker-without-http) |
| Resume a batch of Scribe transcripts after a restart | [Calculate speaker time from saved word timestamps](python/scribe_batch/README.md) without sending the audio again |

### Cloudflare, Lovable, Supabase and Vercel

| Goal | Start here |
| --- | --- |
| A Cloudflare Queues consumer runs out of CPU | [Resume a report from a D1 checkpoint and test a failed continuation](examples/cloudflare-queues/README.md) |
| How do I let a Lovable user reopen a report without starting it twice? | [Try a React download button that forgets the file on sign-out](examples/edge-inventory/README.md#check-a-saved-report-in-lovable) |
| Can a Supabase Edge Function collect a report after a tab closes? | [Stage a read-only function and recover the owner’s CSV](examples/edge-inventory/README.md) |
| Where does a Supabase Queues worker put the result? | [Save a report in Postgres and recover a missed acknowledgement](examples/supabase-queues/README.md) |
| Vercel Queues delivered a report ticket twice | [Check a saved CSV and commit one summary](examples/vercel-queues/README.md) |
| A Vercel Workflow lost the receipt for a background job | [Retry the submit and wake a sleeping workflow locally](workflow-devkit/README.md) |
| A Vercel Workflow completed with `still_pending` | [Read the saved job without restarting the workflow](docs/inventory.md#what-if-vercel-workflow-finishes-before-the-report) |

## Files and reports

### CSV imports, invoice matching, Excel, data grids, GeoJSON and PDFs

| Goal | Start here |
| --- | --- |
| Can I find duplicate invoices before importing a large CSV? | [Preview a staged file](examples/csv-import-worker/README.md#preview-your-own-invoice-file-before-importing) or [try a duplicate 5,000 records apart](examples/csv-import-worker/stream/README.md#find-a-duplicate-before-importing) |
| A CSV upload timed out. Did the invoices make it into billing? | [Drop the replies and check the batch after each step](examples/csv-import-worker/README.md#try-one-batch-without-keeping-any-files) |
| Which invoices could a payment cover? | [Check a CSV for two ways to match the same amount](examples/csv-import-worker/README.md#which-invoices-could-one-payment-cover) · Save the input and recover the answer after a timeout |
| Finish a Typesense import after a lost reply | [Resume a frozen book catalog from the last confirmed ID](examples/drizzle-catalog/README.md) with Drizzle and PostgreSQL. |
| Finish a large ExcelJS export after closing the app | [Stream 20,001 parcels across three sheets and check the saved workbook](examples/exceljs-worker/README.md) |
| Check an Excel workbook in the background | [Match orders to split deliveries after the workbook is replaced](examples/workbook-receipts/README.md) |
| Export selected DataTables rows from several pages | [Pick five items, stop the server and download four matching rows](examples/grid-snapshot/README.md#try-it-in-chrome). |
| Why did I get only the five rows on screen? | Export all 1,001 posts from [AG Grid](examples/react-admin-export/ag-grid/README.md), [Refine](examples/react-admin-export/refine/README.md) or [TanStack Table](examples/react-admin-export/table/README.md). |
| Export more than 1,000 rows in React-admin | [Recover the posts export](examples/react-admin-export/README.md) or [verify a 100,000-row CSV from Express](examples/react-admin-export/EXPRESS.md#check-a-100000-row-monthly-csv) |
| Can I download GeoJSON after closing a MapLibre tab? | [Export the original bounds, time range and source on a Node.js worker](examples/maplibre-export/README.md) |
| Generate a PDF in Node after the request ends | Queue a 50-page statement and return the verified PDF from [Express](examples/statement-pdf/README.md#return-the-pdf-after-the-app-exits) or [Next.js App Router](examples/statement-pdf/next/README.md) |
| React PDF blocks other requests while generating a large file | [Render 500 stocktake sheets in a worker and recover the PDF after a lost reply](examples/react-pdf-export/README.md) |
| A PDF changes when a worker retries | [Regenerate 50 pages and recover the first receipt](examples/statement-pdf/README.md) |

### Missing rows, duplicate writes and interrupted CSV downloads

| Goal | Start here |
| --- | --- |
| Check for missing rows even when the CSV size and count agree | [Compare ordered records with a private source receipt](docs/csv-completeness.md) |
| Two result rows came back for two forecasts, but one forecast is missing | [Check overlapping SQLite exports with Nushell](python/nushell_receipts/README.md) |
| Reproduce two writes with the same hash | Run `node examples/check.mjs` offline |
| Catch a wrong file ID before deploying a report | [Exercise the report’s crash and retry locally](README.md#run-the-report-locally) |
| Retry a failed CSV download without losing the last good file | [Save only the bytes that match the job receipt](docs/verify-a-job-output.md) |
| Did the customer get the CSV in time? | [Compare execution and delivery time in Jupyter](python/first_run.ipynb) · [Check an existing run from the terminal](python/README.md#did-my-first-export-meet-its-deadline) |
| Verify a real private CSV without a signup | [Check one free export with npm 11](docs/hosted-export.md#try-the-export-without-cloning-the-repo) · [Run the same check with Python alone](python/README.md#verify-a-free-hosted-export-from-python) |
| Continue after a free trial returns HTTP 429 | [Verify write counts offline and report the hosted result separately](docs/hosted-export.md#what-if-the-free-trial-returns-http-429) |

### Notebooks, dashboards, stock forecasts and staffing

| Goal | Start here |
| --- | --- |
| Which outages could stop dispatch on a Miro process map? | [Audit one-way arrows and recover a saved result](examples/miro-process-map/README.md) · [32-second demo](examples/miro-process-map/process-map.mp4) |
| Would cosine improve retrieval in LanceDB? | [See which queries lost rank and score a saved comparison after the app closes](python/rank_report/README.md) |
| Close Jupyter before a forecast finishes | [Check a saved batch](python/PACKING.md#open-the-lesson) or [download the notebook and worker](https://github.com/primitivesystemsdev/examples/releases/tag/stockroom-packing-d3375a52) to price two orders from one forecast. |
| Run a marimo notebook calculation after closing the app | [Approve a forecast, stop the server and compare the saved results after a restart](python/marimo_stock/README.md) |
| Run a forecast after Gradio stops | [Queue one calculation, restart Gradio and change the margin without rerunning it](python/gradio_stock/README.md) |
| Did a new renderer save time? | [Stop a Panel server and reopen its paired benchmark](examples/dashboard-reopen/README.md) after a separate worker checks every assignment. |
| Keep a Shiny for Python dashboard responsive | [Change an order while a worker simulates 100,000 months of demand](python/shiny_stock/README.md) |
| Resume a forecast in a Solara app | [Recover a missing receipt after restarting the dashboard](python/README.md#how-can-a-solara-app-resume-a-forecast-after-a-restart) |
| Build an Observable Framework dashboard from a finished job | [Read 100,000 sales rows and their receipt from one ZIP](examples/observable-export/README.md) |
| How many cases should I order after a sales report finishes? | [Save a restock plan from a SQLPage report and check it after restart](examples/sqlpage-restock/README.md) |
| Run a Monte Carlo inventory simulation | [Check 100,000 synthetic months and estimate a longer run](docs/inventory.md) |
| Compare staffing limits in a ProjectForecaster export | [Resume a schedule simulation from the last completed scenario](examples/project-forecast/README.md) |

### Price reports and comparing local results with SDK jobs

| Goal | Start here |
| --- | --- |
| Compare a catalog with a shopping feed by SKU | [Check base prices locally and see whether the inputs fit a background job](docs/price-audit.md) |
| Run an approved price report from the browser | [Review a standalone job and check its private CSV against the local result](docs/browser-prices.md) |
| Save a verified price report after a lost reply | [Use the npm SDK without a CLI, check the shop and export receipt, and save once in SQLite](docs/accept-prices.md) |
| Resume an oversized price report | [Preview the part count locally and recover the next unverified part](docs/price-batch.md) |
| Will a saved report still match if I move it to an SDK job? | [Compare one completed request locally](examples/own-function/README.md#would-the-sdk-job-return-the-same-result-for-a-saved-request) without submitting a job or changing the queue. |
| Does my second TypeScript worker's result match a standalone copy? | [Stage and compare `first-job-v2/`](docs/first-worker.md#stage-and-compare-a-named-worker) on your machine before deciding whether to deploy. |

## Agents and automation

### MCP, shadcn, AI SDK, assistant-ui and Mastra

| Goal | Start here |
| --- | --- |
| Let an agent check one job without seeing the result | [Give Codex or Claude Code a status-only MCP tool](examples/mcp-tasks/STATUS.md) |
| Return an MCP task while a worker runs | [Use the TypeScript SDK to start, poll and check a local simulation](examples/mcp-tasks/README.md) |
| Finish a report after the MCP client closes | [Save a request and read it later with two standard tools](examples/mcp-tasks/README.md#run-without-the-tasks-extension) |
| Find a worker with shadcn MCP | [Browse the eight items](docs/shadcn.md#search-github-without-changing-the-project), [recover a chat approval](docs/shadcn.md#recover-an-ai-sdk-chat-decision) or [choose a CSV importer and preview duplicates](docs/shadcn.md#choose-a-csv-importer) |
| Keep a CSV out of an LLM tool result | [Request a monthly export and reopen the receipt in another terminal](examples/llm-export/README.md) |
| My AI tool times out before a report is ready | [Return early and check the original job in AI SDK Chat, `generateText` or Mastra](docs/agent-tool-timeout.md) |
| Approve a background job in Chainlit | [Close the chat, run a stock forecast in a separate process and reopen the answer](examples/chainlit-forecast/README.md) |
| Add a long-running tool to Vercel AI SDK 7 | [Approve a simulation and recover its status across chat sessions](ai-sdk-worker/README.md) |
| Close the chat while a tool runs in AI SDK React | [Add an approval panel with shadcn and read the saved result after a restart](examples/ai-sdk-chat/README.md) |
| Reopen a report after the app stops | [Recover the same forecast in assistant-ui](examples/assistant-ui-report/README.md) |
| Let Mastra wait for an approved report | [Choose between the finished report and just its status](examples/mcp-tasks/mastra/README.md) without giving the agent a submit tool. |
| Did the job save when the chat closed? | [Try a lost reply across TanStack AI, MCP and the OpenAI Agents SDK](examples/agent-job/README.md#download-the-example) |

### Pydantic AI, OpenAI Agents, LangGraph, Strands and other agent tools

| Goal | Start here |
| --- | --- |
| Add a background worker to a Pydantic AI tool in FastAPI | [Approve an invoice match, close the chat and read the result from the app](python/INVOICE-CHAT.md) |
| A Pydantic AI chat needs a long calculation | [Run a deferred tool in a separate Python worker](python/CHAT.md) or [resume a paused chat after approval](python/CHAT.md#resume-the-same-chat-after-approval) |
| Check a job after an OpenAI Agents SDK run ends | [Restore an approval and read the forecast from a new agent](examples/openai-agents-forecast/README.md) |
| Resume a LangGraph.js tool after losing the reply | [Approve a report, recover the pending request and check it from a fresh graph](examples/own-function/langgraph/README.md) |
| Can a Strands agent check a job after the chat ends? | [Approve a forecast in the Python app and read it from a fresh session](examples/strands-forecast/README.md#run-the-whole-example-in-one-command) |
| Check a Strands tool from a new process | [Save a latency report and recover the p95 with a read-only tool](examples/own-function/strands/README.md) |
| Check a job after closing a TanStack AI chat | [Approve a forecast, run it separately and read it in a new session](examples/tanstack-ai-forecast/README.md) |
| Check a Genkit job after closing the chat | [Try the 62 KiB example](https://github.com/primitivesystemsdev/examples/releases/tag/genkit-forecast-333a8638) or [read the original job](examples/genkit-approved-forecast/README.md#check-the-original-job) |
| Would a second worker help my AgentOS report? | [Compare two export times against a deadline with a local MCP tool](examples/agentos-worker-planner/README.md) |
| Resume an AgentOS tool in a new session | [Save an approved stock forecast and retrieve it after the call ID changes](examples/agentos-forecast/README.md) |
| Can PraisonAI check my job after the original caller exits? | [Install a read-only tool and recover a saved invoice in a second process](python/praisonai_worker/README.md) |
| Can my Railtracks agent tell me when a report is ready? | [Check two saved payments without giving the agent amounts or permission to run them](python/invoice_package/RAILTRACKS.md) |
| A smolagents chat closed while saving a CSV | [Check the file after restarting the agent](examples/smolagents-export/README.md). [Recover November’s export without overwriting October’s file](examples/smolagents-export/recover_download.ipynb). |
| Jev routed a ticket to billing. Was the customer charged twice? | [Save a check, close the terminal and match the settled charges](examples/jev-billing/README.md) |

### Webhooks, Shopify, GitHub Apps, Slack, Discord and Telegram

| Goal | Start here |
| --- | --- |
| A webhook sender missed your 202 | [Check a paid order after a retry](examples/paid-order-retry/README.md) and reject a changed amount under the same delivery ID |
| Handle Shopify price changes in a React Router app | [Retry a product update and run a separate Node worker](examples/shopify-price-event/README.md) |
| Queue a report from a Probot handler | [Distinguish a redelivery from closing the same issue again](examples/probot-webhook/README.md) |
| Move a GitHub webhook report out of the request | [Save a completed workflow job and find the slowest steps after the receiver exits](examples/workflow-job-report/README.md) |
| Start a worker from a Slack command | [Compare two stock levels with Bolt for Python and read the private result after restart](python/slack_stock/README.md) |
| Check a Slack report after the bot restarts | [Run a staffing calculation with Chat SDK and First Worker](examples/chat-sdk-worker/README.md) |
| Download a report after a Discord interaction expires | [Queue a standings calculation and collect the CSV with a fresh slash command](examples/discord-report/README.md) |
| Start a Telegram bot and worker together | [Simulate a lunch rush and collect the CSV after a restart](examples/telegram-worker/README.md) |

### Node-RED, n8n, Dify and Langflow

| Goal | Start here |
| --- | --- |
| Which local CSV export can I pick up? | [Check a saved ID and month in Node-RED](node-red/README.md#which-export-needs-attention-after-a-restart) |
| Did a retried worker write twice? | [Import a Node-RED flow to test a lost reply and missing write records](node-red/README.md) |
| Can I get a CSV from a local worker in n8n? | [Compare two stock forecasts using only built-in nodes](n8n/README.md#turn-a-local-stock-forecast-into-a-csv) · [Read a deployed job with the private node](n8n/README.md#build-and-test-without-a-key) |
| Check an existing background job in a Dify workflow | [Branch on the run status and opt in to JSON results](dify/README.md) |
| Check a saved run from a later Langflow conversation | [Load two self-hosted components and try a receipt offline](examples/langflow/README.md) |

### Editors, Replit, Pi, dev containers, Nx, Backstage, CI and tests

| Goal | Start here |
| --- | --- |
| Finish a CSV export in Replit after closing Shell | [Save a request and pick it up in a new Shell or a manual workflow](docs/mcp-clients.md#replit-agent) |
| Queue a TypeScript function from Pi and run it after exit | [Save and check a job from a pinned Pi extension](examples/pi-first-export/README.md#use-the-pinned-git-extension) or [use the local checkout](examples/pi-first-export/README.md#try-it-in-an-empty-project) |
| Start a worker in a dev container | [VS Code ZIP](README.md#use-vs-code-without-local-git-or-node) · [GitHub template](https://github.com/primitivesystemsdev/node-background-worker) · [Generate it locally](examples/devcontainers/README.md) |
| Run a worker from Nx Console | [Read current SQLite status after each step](docs/first-worker.md#run-the-worker-from-nx-console) |
| Offer a first Node.js worker in Backstage | [Stop a CSV worker, then resume a sales report from its original input](examples/backstage/README.md) |
| Check a long-running report from GitHub Actions | [Preview an inventory CSV offline, hand off the run ID and verify the result in a later job](examples/inventory-action/README.md) |
| Which Playwright tests flake on more than one run? | [Count flaky runs by project from saved JSON reports](examples/playwright-history/README.md) |
| How many Vitest shards fit my time budget? | [Simulate runner counts from JSON reports and use the plan in Vitest](examples/vitest-shards/README.md) |

## Queues and deployment

### Lost replies, local queues and input checks

| Goal | Start here |
| --- | --- |
| Will an accepted job finish without a client retry? | [Test pickup in a fresh process before submitting again](docs/first-worker.md#will-the-job-finish-if-the-customer-never-retries) |
| The POST timed out before I got a run ID. Can I retry? | [A retry can start the first run](docs/field-guide.md#what-happens-when-the-server-loses-the-response). [Stop after one attempt if a late start is unsafe](queue-bridge/RECOVERY.md#can-i-stop-after-one-uncertain-submission). |
| Is my local queue empty? | [Count pending and completed jobs on macOS from the terminal or Raycast](examples/queue-status/README.md) |
| Validate one job in an existing TypeScript app | [Check the result, retry settings and local build before sign-in](docs/validate-typescript.md) |
| Check whether a JSON job input will change before submission | [Detect duplicate names, rounded IDs and oversized input offline](docs/check-job-input.md) · [Check a sample in OpenCode](docs/check-job-input.md#check-a-sample-in-opencode) |

### PostgreSQL, Graphile Worker, pg-boss, BullMQ and Payload

| Goal | Start here |
| --- | --- |
| Save a CPU-intensive Node.js calculation to Postgres | [Reject an outdated forecast and let only one of two retries write](docs/inventory.md#save-a-background-job-result-to-postgres) |
| A Graphile Worker job succeeded but displayed an older report | [Reproduce an out-of-order write and guard the current revision](examples/graphile-report/README.md) |
| Keep an Open SaaS request responsive during a calculation | [Run a forecast on a worker thread with Wasp and pg-boss](examples/wasp-forecast/README.md) |
| Did pg-boss queue the report? | [Check a Drizzle transaction after a lost reply](examples/pg-boss-recovery/drizzle/README.md). If the queue declines a second report, its request rolls back. |
| Decide whether to retry a pg-boss job after a lost HTTP reply | [Roll back a database write, then recover a shipping label](examples/pg-boss-recovery/README.md) |
| The plan saved in PostgreSQL but no BullMQ job arrived | [Commit the request with the edit and recover a lost Redis reply](queue-bridge/RECOVERY.md#when-a-plan-edit-must-also-enqueue-work) |
| Why does Postgres stay awake when my BullMQ queue is idle? | [Measure idle queries, scheduled starts and abandoned job recovery](examples/bullmq-postgres-idle/README.md) |
| Did the BullMQ lock expire or was a timer just late? | [Check Redis at the write and measure redelivery](queue-bridge/cpu-period/README.md#did-bullmq-actually-lose-the-lock) |
| Urgent BullMQ jobs still wait after adding worker threads | [Compare priority and separate queues with four slots](queue-bridge/RESULTS.md#should-notices-have-their-own-queue) · [Replay two deadlines without Docker](queue-bridge/RESULTS.md#which-bullmq-setups-met-both-deadlines) |
| Stop CPU work delaying a BullMQ worker | [Compare inline, threaded and isolated work](queue-bridge/README.md) · [Recover one report after a crash](queue-bridge/RECOVERY.md) |
| A Payload job waits after another handler finishes | [Compare shared and dedicated runners with a fixed batch](examples/payload-batches/README.md) |

### Worker counts, deadlines and cron schedules

| Goal | Start here |
| --- | --- |
| How many background workers do I need? | [Try six reports in your browser](https://primitivesystemsdev.github.io/examples/) · [Compare worker counts with a local MCP App](examples/worker-planner/README.md) · [Check two reports in Hermes](examples/hermes/report_slots/README.md) · [Compare two workers with the estimate](worker-pilot/measure-exports.md) · [Replay your timings with GitHub CLI or npm](docs/how-many-background-workers.md#use-your-own-timings) |
| Can two jobs with different deadlines share a worker? | [Find the interval where required work exceeds available time](worker-pilot/README.md#can-two-job-types-share-a-worker) |
| Node timers still run late in a container | [Check CPU throttling and compare one or two worker threads](queue-bridge/cpu-period/README.md) |
| Should a recurring calculation stay on the worker? | [Compare failed attempts, missing results and monthly costs offline](worker-pilot/README.md) |
| What if my NestJS cron job loses the reply? | [Hand off a packing forecast between two schedulers without an automatic retry](examples/nest-schedule/README.md) |
| What if my worker missed both 1 a.m. hours? | [Recover two hourly reports with Croner and a local TypeScript worker](examples/hourly-reports/README.md) |
| Recover missed daily reports after a cron outage | [Replay three dated forecasts, lose a reply and check the complete CSV](docs/daily-inventory.md) · [Connect Vercel Schedules to a Next.js route and handle duplicate requests](docs/daily-inventory.md#how-do-i-call-this-from-vercel-cron) |

### Hosted runs, runtime limits, costs and prepayment

| Goal | Start here |
| --- | --- |
| Run a 20-minute TypeScript job twice a month | [Cloud Run Jobs and Primitive Systems, including a private CSV](docs/typescript-cloud-run-jobs.md) |
| Compare a 20-minute job with an existing worker | [Connect one Codex, Claude Code or Cursor project](docs/mcp-clients.md#connect-one-project) or [review personal access for Replit Agent](docs/mcp-clients.md#replit-agent) and check `job_limits` and `estimate_job` |
| Will a hosted run fit my budget? | [Check the credit reservation against a limit before uploading the job](docs/first-worker.md#check-the-cost-before-uploading-a-job) |
| Check runtime limits, SDK fingerprints or retry pricing | [Field guide for a 30-minute export](docs/field-guide.md) |
| Find the docs, skills, API and payment offer from one domain | [Verify the homepage link and server card with Node](docs/mcp.md#discover-the-docs-endpoint) · [AI Catalog](https://primitivesystems.dev/.well-known/ai-catalog.json) |
| Check card prepayment for TypeScript background jobs over MPP | [Verify the offer without a wallet](docs/machine-payments.md) |

The docs MCP is read-only. For a 600-second timeout and two possible attempts, the maximum hold is **$0.132**. A batch of 300 attempts billed at 600 seconds and 30 additional 20-second retries costs **$18.18** before credits and tax. The 60-second minimum applies to each launch. [Reproduce the numbers](docs/field-guide.md#how-much-does-a-retry-cost). [Can all 300 finish overnight?](docs/mcp.md#can-300-exports-finish-overnight) One project needs at least 50 hours and 10 minutes under these assumptions.
