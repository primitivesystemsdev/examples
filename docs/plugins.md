# Use Primitive Systems from a coding agent

**Claude Code or Codex?** [Choose a plugin for your first report](../plugins/README.md). The same name, `first-worker`, loads one skill in Codex and nine in Claude Code.

[Choose a worker skill for your project](https://primitivesystemsdev.github.io/examples/skills/). Get the GitHub CLI commands for Codex, Claude Code, GitHub Copilot, Cursor, OpenCode, Amp, Kiro CLI, Junie, Devin Local (Windsurf), Cline, Gemini CLI or [Zed](https://primitivesystemsdev.github.io/examples/skills/#first-node-csv-worker/zed). You can also [build the page offline](../worker-pilot/skills/README.md#run-the-page-locally).

**Using `npx skills`?** [Preview eight guides and choose one](../README.md#preview-eight-worker-guides-without-cloning). Already installed one? [Check your copy](#choose-the-check-for-your-copy) before [trying a Node report](#build-a-first-csv-export-worker).

**Using Cursor?** [Save a sample invoice and check it in a new chat](#check-an-invoice-after-closing-cursor) without installing a package. For a live query, [plan a 90-second report in Cursor](cursor-planner.md).

**Using TanStack Intent?** [Compare a forecast locally before picking a host](../examples/workspace-forecast/README.md#choose-one-guide) or [read the local Fetch guide](https://tanstack.com/intent/registry/%40primitivesystemsdev%2Ffirst-worker/primitive-local-forecast) before installing, then [try it in a new project](../examples/first-worker-package/README.md#try-the-packaged-guide-with-tanstack-intent). Finished the Fetch sample? [Compare the saved `route-demo-1` result](../examples/bring-a-job/README.md#compare-a-forecast-saved-through-http) without saving again.

**Already in a reviewed checkout of this repository?** Copy one worker guide into a trusted project and check it offline. Run this from the checkout root, replacing `../my-app` with your project.

**OpenCode V2** · Replace `codex` on the last line with `opencode` to [check for another project guide with the same ID](#check-a-copied-guide-in-opencode-v2). If you already copied the guide, skip straight to that check.

For an [existing Python calculation](../skills/first-python-worker/SKILL.md), set `skill=first-python-worker` and `check=--python-source`. If you already ran a trial, [check its receipt](../python/own_calculation/README.md#check-the-receipt) in the original folder before doing any setup.

For a [pure TypeScript function](#time-a-typescript-function-before-choosing-a-queue), set `skill=first-typescript-worker` and `check=--typescript-source`. For a [named JavaScript export](../skills/first-javascript-worker/SKILL.md) in `.js` or `.cjs`, set `skill=first-javascript-worker` and `check=--javascript-source`. For a [PostgreSQL report](../skills/first-postgres-worker/SKILL.md), change the two settings below to `skill=first-postgres-worker` and `check=--postgres-source`. Expect `codex first-postgres-worker matches`.

```sh
project=../my-app
skill=first-node-csv-worker
check=--worker-source
test -d "$project" &&
mkdir -p "$project/.agents/skills" &&
mkdir "$project/.agents/skills/$skill" &&
cp "skills/$skill/SKILL.md" "$project/.agents/skills/$skill/" &&
node examples/verify-skills.mjs --offline "$check" "$project" codex
```

With the defaults, expect `codex first-node-csv-worker matches`. For [Pydantic AI](../python/CHAT.md), use `skill=first-pydantic-ai-worker` and `check=--pydantic-source`. For Django, use `skill=first-django-worker` and `check=--django-source`. For FastAPI, set `skill=first-fastapi-worker` and `check=--fastapi-source`. For Claude Code, use `.claude` in place of `.agents` and `claude-code` in place of `codex`. The commands stop if the project already has that guide. Copying it starts no worker. For Vercel AI SDK, [copy the approval guide with its acceptance checks](#did-the-approved-job-start).

**No checkout?** [Try a first background job in Claude Code](#build-a-worker-in-claude-code), [add one guide with the skills CLI](../README.md#install-the-first-nodejs-worker-skill-in-your-project) or install the [TypeScript](#time-a-typescript-function-before-choosing-a-queue), [Node](#build-a-first-csv-export-worker), [FastAPI](#try-a-first-fastapi-worker), [Django](#try-a-first-django-worker) or [Pydantic AI](#try-a-first-pydantic-ai-worker) guide in a trusted project with GitHub CLI. If the project machine has no GitHub login, [transfer one reviewed skill offline](offline-skills.md).

[Connect just the public documentation server to one project](mcp-clients.md#connect-one-project) in Codex or Claude Code to compare a slow TypeScript job with your current worker. No Primitive account or plugin is required. If you prefer to stay offline, [add the two checklists](#compare-workers-inside-a-project) instead.

The optional `primitive-systems` plugin bundles [two read-only skills](../plugins/primitive-systems/skills/) and [the same documentation server](https://primitivesystems.dev/agents#documentation-mcp). Its five read-only tools can search and fetch public guides, check limits, retrieve examples and estimate compute. The server cannot read a project, submit work or buy credit. A client can still have its own shell and network permissions. Review the [plugin files](../plugins/primitive-systems/) before installing. Keep private data, credentials, source code and actual job inputs out of documentation queries.

See [what your client sends and how long data is kept](documentation-privacy.md).

[Try the public tools in a terminal](mcp.md) to check an estimate or watch eight example conversations before installing.

The two checklists help with workload selection and retry analysis using public tools or sanitized evidence. They contain no installation commands, hooks or executable downloads. The standalone versions of those two checklists work from the conversation alone, including a small synthetic ledger for manual review. Run `node examples/verify-skills.mjs --offline` to check the guidance or omit the flag to compare both live aliases and public digests. The two distributions have different contents and digests.

The website and the GitHub workload checklist ship separately. The live check accepts two exact website releases and reports when the site still serves the earlier wording. Both the public file and its discovery URL must match the same index. Use the [GitHub checklist](../skills/primitive-background-jobs/SKILL.md) for the explicit commercial disclosure. Check project copies against the Git revision you reviewed. A successful site check alone does not verify a project copy.

## Did the chat save my forecast?

First find the ID and folder. Both stock examples return the same numbers. If you don’t know which one you ran, keep the files and stop.

| Original request | How to check it |
| --- | --- |
| Local comparison in `forecast-worker/` | [Confirm `demo-1` against the saved input](../examples/first-worker-package/compare-forecast-skill.md#check-for-earlier-work-first). An invoice also uses `demo-1` in its own folder. |
| Local route in `forecast-worker/` | Use GET for `route-demo-1` as shown below. |
| Hosted terminal trial | [Read the original records](../examples/bring-a-job/TERMINAL.md#read-the-original-records). |

If you're starting fresh, try asking First Worker 1.0.23 to check where to run a forecast.

> My serverless route has ten seconds. I don't have a job queue yet. Show me how to compare a local forecast before choosing a host. Ask before downloading or running anything.

### Did staging finish?

With First Worker 1.0.23, open the original project containing `forecast-worker/`. If staging may have started, [check the existing copy](../examples/first-worker-plugin/skills/add-background-job/SKILL.md#check-the-staged-copy) before trying a comparison. Keep the original files, even if the check fails.

> I lost the reply while staging demo-1 in forecast-worker. Check whether review/ matches the saved forecast. Ask before downloads or commands. Don't recreate files, run the staged code or upload anything.

Expect exit 0 and `Match. All 5 files`. A copy from 0.58.x can match too. This checks the contents only. It doesn't tell you whether the copy ever ran.

### Check the local route

If you already ran the [Genkit](../examples/genkit-approved-forecast/README.md#check-the-original-job), [TanStack AI](../examples/tanstack-ai-forecast/README.md#check-a-save), [OpenAI Agents SDK](../examples/openai-agents-forecast/README.md#check-the-original-job) or [TanStack Intent Fetch](../examples/first-worker-package/forecast-skill.md#check-with-get) sample, keep that directory. You can [check it without installing a plugin](../examples/first-worker-package/forecast-skill.md#check-with-get).

With First Worker 1.0.23 installed, open the project that contains `forecast-worker/`. In Claude Code the plugin is named `worker-quickstart`. Ask your agent to check just the sample.

> I closed the terminal after trying to save the stock forecast. Check route-demo-1 in this project using the local read command. Tell me whether it's pending or finished. Don't install anything, save it again or run the calculation.

Reading the status never starts the calculation. A finished sample returns 623 stockouts in 10,000 trials. If the agent can't confirm the status, keep the original files and investigate before doing anything else.

## Check an invoice after closing Cursor

**Already tried to save?** Reopen the original local `first-worker-trial/` and use the folder code you kept before saving. Skip setup. [Check the save in a terminal](../examples/antigravity/README.md#use-the-terminal-on-its-own) if the skill is missing. Stop if the code is missing, the folder check fails or the database might have been replaced in place. Never submit again to find out.

For a first run, [verify and review the invoice ZIP](../examples/antigravity/README.md#start-from-the-zip). Stop after step 2. The worker is ready. Skip the plugin install. From the fresh `first-worker-trial/`, copy just the manual skill with permission. If you already have `try-first-worker` or a `.cursor` folder, use the terminal walkthrough instead.

```sh
mkdir .cursor &&
mkdir .cursor/skills &&
cp -R primitive-first-worker/skills/try-first-worker .cursor/skills/
```

Open only `first-worker-trial/` locally. In [Agent chat](https://cursor.com/docs/context/skills), type `/` and select `try-first-worker` for each request. Check that it’s the project copy. Use only the synthetic sample. Chat can share context with your provider.

> Use the fresh ZIP and the folder check in `.cursor/skills/try-first-worker/scripts/check-folder.mjs`. Show me the folder code. Wait for my approval before saving demo-1 once. Stop before pickup.

In a new chat, select the skill again and supply that original code.

> Use `.cursor/skills/try-first-worker/scripts/check-folder.mjs` with my original code and confirm demo-1. Report only its status. Don’t save or start the job.

If pending, confirm no worker is running before you approve finishing the job once. If it succeeded, only ask to read the result. Expect three items totaling 250 cents and one completed job. To remove the skill, delete only the `.cursor/skills/try-first-worker` copy you added.

## Try a first worker in Antigravity

[Try the ZIP](../examples/antigravity/README.md) or [open the workspace plugin](../examples/antigravity/primitive-first-worker/README.md) in a reviewed checkout. Save the sample invoice with `/try-first-worker` and stop before running it. Close the terminal. In a fresh conversation, use the original folder code to check the save. If you forked into a new worktree, the check stops even if the report, input and request ID look identical.

[Review the folder check](../examples/antigravity/primitive-first-worker/skills/try-first-worker/scripts/check-folder.mjs) or run `node --test examples/antigravity/trial.test.mjs` from the checkout root on macOS or Linux. The test runs the guide in two local folders without installing anything. To reproduce the ZIP from a reviewed checkout with Python 3.11+ and Node, run `python3 -ISB examples/antigravity/bundle.py first-worker-trial-1.0.0.zip`. This runs the local invoice generator in a temporary directory.

### Did you install try-first-worker with GitHub CLI?

The [manual skill](../examples/antigravity/primitive-first-worker/skills/try-first-worker/SKILL.md) includes a folder check. You need the invoice example too. For a new trial, [review and extract the ZIP](../examples/antigravity/README.md#start-from-the-zip). Stop after step 2 if you already installed the skill. One copy is enough.

Start in `first-worker-trial/`. Open the skill you installed and follow **Save one invoice** for a fresh ZIP. Skip the generator. Keep the folder code. In a new terminal, use the same folder and [check the save](../examples/antigravity/primitive-first-worker/skills/try-first-worker/SKILL.md#check-the-save). A finished invoice has three items totaling 250 cents and one completed job.

If you might have sent the request already, leave setup alone. Go back to the original folder and use the code you saved before the request. Stop if the code is missing or the folder check fails.

## Preview the Node CSV guide with KungFu

Already using KungFu v0.9.1? Read the [pinned guide](https://github.com/primitivesystemsdev/examples/blob/2844f9a65b415b469fcde20057f1b53e01878ded/skills/first-node-csv-worker/SKILL.md) in your terminal without adding a catalog or changing an alias.

```sh
kungfu load --raw https://raw.githubusercontent.com/primitivesystemsdev/examples/2844f9a65b415b469fcde20057f1b53e01878ded/skills/first-node-csv-worker/SKILL.md
```

`load` uses the network and can cache the guide locally. It prints the full Markdown without installing a skill or running a job. Look for `name: first-node-csv-worker`.

If you may have submitted an export already, go to **Recover a saved job** and keep the original ID. For a new export, **Try a CSV retry before changing the project** shows how to compare two synthetic CSVs. Run that example separately and look for `csvsEqual: true`.

## Try a TypeScript function with GitHub CLI

> Can my report run outside the request? Check `./src/report.ts#buildReport` without executing it. Tell me which files it needs and ask before running any code or installing anything.

Use this [project skill](https://github.com/primitivesystemsdev/gh-first-worker/blob/6c3d922266c0c3603119afe3514b4b6260fabe4b/skills/typescript-background-worker/SKILL.md) for one TypeScript export. If the app may already have accepted a job, [check the original request](first-worker.md#did-my-request-save) first.

With GitHub CLI 2.94.0, preview the guide on GitHub.

```sh
gh skill preview primitivesystemsdev/gh-first-worker typescript-background-worker@v1.22.0
```

In a trusted Git project, check `gh skill list` for an existing copy. If you want a new project skill, run these commands for Codex. For Claude Code, replace `codex` with `claude-code` in both commands.

```sh
gh skill install primitivesystemsdev/gh-first-worker typescript-background-worker --pin v1.22.0 --agent codex --scope project
gh skill list --scope project --agent codex --json skillName,version,pinned
```

Look for `typescript-background-worker`, version `v1.22.0` and `"pinned":true`. The skill adds instructions. To run the [sample with GitHub CLI](first-worker.md#try-your-function-before-setup), review and install the extension separately. The sample runs the entire module with your local permissions. If you have a saved result and need a serverless host, [compare the finished job locally](first-worker.md#stage-and-compare-with-github-cli).

Have a function and a sample file? [Try the slow requests example](https://github.com/primitivesystemsdev/gh-first-worker/blob/6c3d922266c0c3603119afe3514b4b6260fabe4b/skills/typescript-background-worker/SKILL.md#save-a-csv-from-a-function). After reviewing both files and checking the function, use v1.21.0 or later to run it once.

```sh
gh first-worker try './report.mts#slowRequests' --input-file sample.json
```

For `[90,225,200,335]`, expect only requests 2 and 4 in the CSV. The trial removes its queue. If you already submitted a job, skip the trial and check that request in the original worker.

Want to start with a synthetic invoice? After checking the extension is v1.22.0, try this request.

> Can a worker be ready before the first request comes in? Use the [waiting worker demo](first-worker.md#start-a-worker-before-the-first-request) in a temporary folder. Show me the result and how many jobs finished. Leave my app alone.

## Check a CSV after losing the save reply

> I saved november.csv and closed the terminal. Check the original November 2026 export in first-export. Leave pending jobs and files untouched.

First Worker 1.0.23 can [check the original export](../examples/first-worker-plugin/skills/add-background-job/SKILL.md#check-a-saved-csv). The read-only file check ships with npm 0.39.0 and later and [gh-first-worker v1.22.0](https://github.com/primitivesystemsdev/gh-first-worker/blob/6c3d922266c0c3603119afe3514b4b6260fabe4b/README.md#check-a-saved-csv). Upgrading the plugin leaves generated workers unchanged. For a new example, `gh first-worker csv` creates a local worker without starting a job.

If a function returned a CSV string and `report.csv` is already on disk, [check that file](../examples/first-worker-plugin/skills/add-background-job/SKILL.md#save-a-functions-csv) against the saved request. Keep the original ID and input. If the project has more than one worker, [find the one that saved the request](../examples/first-worker-plugin/skills/add-background-job/SKILL.md#which-worker-saved-the-request) first. Two workers can use the same ID for different calculations.

## Which FastAPI worker fits my app?

> I’m using the Full Stack FastAPI Template. Can I still read my report if the tab closes before the POST returns?

[Check the original URL first](../examples/first-worker-plugin/skills/add-background-job/SKILL.md#fastapi-or-django). The template uses `/api/v1/reports/march`. For a new report, its PostgreSQL adapter uses the existing sign-in and a server-side approval. There are separate examples for other FastAPI apps and a local SQLite worker.

## Can a forecast finish after the tab closes?

> My TypeScript app runs on serverless functions. Can a shop approve a forecast on one device and read it on another? Show me an offline example before changing my app.

In First Worker 1.0.23, start with [the two routes](https://github.com/primitivesystemsdev/typescript-sdk/blob/7e56a8b20ae819c300c5425b9a6d51eed4f985be/examples/forecast/routes.md#run-it-offline). Run `sh examples/check-routes.sh` from a reviewed SDK checkout with Node 24.24+ on 24.x on macOS or Linux. Two approvals race, one simulated job starts and the owner gets a forecast of 199 units after the app reopens. If the receipt never arrives, the app leaves the request unresolved.

If you copied an earlier example, review [the reservation calculation](https://github.com/primitivesystemsdev/typescript-sdk/blob/7e56a8b20ae819c300c5425b9a6d51eed4f985be/examples/forecast/review.md). Each 120-second attempt adds 60 seconds for startup. The sample reserves 360 seconds across two attempts. An older copy expecting 240 can reject a valid quote. Update both handlers together and keep existing requests. If an approval reply went missing, look up its saved ID before doing anything else.

When the app has temporary disk, [save the request in PostgreSQL](https://github.com/primitivesystemsdev/typescript-sdk/blob/7e56a8b20ae819c300c5425b9a6d51eed4f985be/examples/forecast/postgres.md) and [show the input and price before approval](https://github.com/primitivesystemsdev/typescript-sdk/blob/7e56a8b20ae819c300c5425b9a6d51eed4f985be/examples/forecast/review.md). The job takes small JSON inputs and cannot call external services. Keep a calculation that needs live data on a worker with network access.

## Use your own query in a PostgreSQL worker

> My billing page needs an overdue count. We have a TypeScript query and Postgres. Show me how to let the customer leave the page while it runs. Ask before installing anything.

**Did a deployment stop partway through?** Before checking a request, pause writes and pickup and [compare the stopped worker with its approved files](../examples/postgres-report/README.md#check-a-worker-after-an-interrupted-deploy). Even a saved success can reflect the wrong calculation.

In First Worker 1.0.23, [use your query](../examples/first-worker-plugin/skills/add-background-job/SKILL.md#run-your-own-postgresql-query). The app saves the approved statement ID and cutoff. A separate process reads the rows for that customer. If the first reply disappears, [check the statement](../examples/next-postgres/bills/README.md#check-from-another-tab-or-device) before starting anything else.

To see why the customer matters, [run the Docker example](../examples/postgres-report/compose/README.md). Alice and Bob both use `due-1`. Alice gets two overdue bills and Bob gets one.

## Run a report on current orders in PostgreSQL

> My Next.js app needs a 90-second report on live orders. The request times out after 10 seconds. I have Postgres and no worker. Ask before installing anything.

In First Worker 1.0.23, [start with PostgreSQL](../examples/first-worker-plugin/skills/add-background-job/SKILL.md#use-existing-postgresql) if a separate Node process can reach the same primary. The app saves the request and returns 202. The worker reads the orders when it runs. [Try the November report](../examples/first-worker-package/README.md#start-a-postgresql-worker) with a disposable database. Two of five orders should need attention.

Already have a `/reports` page? For a new monthly report in Next.js, [plan the route first](#check-a-postgresql-guide-installed-by-github-cli). In [TanStack Start](../examples/first-worker-package/README.md#run-a-background-job-in-tanstack-start), use the inactive templates from npm 0.92.1. Review them and test the handler before connecting the app. Reserve `/api/reports` and its children if free. Set the same path in the client and handler. For a T3 app with NextAuth and Drizzle, [check the signed-in user and their grant](../examples/t3-postgres/README.md).

Can your report wait until the next cron run? [Run one pass](../examples/first-worker-plugin/skills/add-background-job/SKILL.md#run-once-or-keep-polling) and check the saved request. The worker can pick up any eligible report. [Try two runs on a local database](../examples/postgres-service/LOCAL.md) to see what changes when the queue is empty. On Railway, [use a cron job](../examples/postgres-service/RAILWAY.md#run-one-report-per-railway-cron-job).

If the app lost the reply, skip setup. [Confirm the original request](../examples/postgres-worker/route.md#try-an-interrupted-request) with the same account, route, ID and month. In the demo choose **Check report** in Next.js or **Check** in Start.

For a FastAPI report that must use the approved invoice amounts even if the rows change later, [save those inputs](../python/postgres_reports/README.md#submit-once-and-check-the-result). Recover the report with GET at the original URL.

## Try a worker in VS Code or replay your timings

First Worker 1.1.0 includes [one guide](../examples/first-worker-plugin/skills/add-background-job/SKILL.md) for [Codex](#try-a-first-worker-in-codex), [Copilot CLI](#try-a-first-worker-in-copilot-cli) and [Claude Code](#try-one-job-after-a-restart). With the plugin installed, start with your own function.

> My app calls `buildReport` in `src/report.mts`. The result takes 90 seconds. Keep the function. Check whether we already have a queue. Ask before editing or running anything. Show me how to save one sample and check it after the caller exits.

If the app and worker share one private persistent disk, check the saved answer before [sending another report to a waiting worker](../examples/first-worker-plugin/skills/add-background-job/SKILL.md#connect-the-app). Keep the first ID and bytes. For a lost reply, check that request instead of starting the next one.

For an app without a report function, try a sample invoice.

> Can I start a TypeScript worker before the first request arrives? Show me one invoice. Leave my project alone and ask before installing or running anything.

[Start the worker first](first-worker.md#start-a-worker-before-the-first-request) with `gh first-worker demo --wait` on v1.22.0. Look for `workerReadyBeforeRequest` set to `true` and one completed invoice worth 250 cents. To keep the files, ask for [the two-terminal version](../examples/first-worker-plugin/skills/add-background-job/SKILL.md#start-the-worker-before-the-first-job). It uses a fresh queue so the worker can't pick up someone else's report.

> Can a job finish if the app misses the reply? With my permission, use GitHub CLI to try one invoice in a temporary folder. Leave my app alone and show me the queue counts.

With [gh-first-worker v1.4.0 through v1.22.0](first-worker.md#recover-a-lost-reply-with-github-cli), `gh first-worker demo` shows the request pending after the caller exits, then one completed job worth 250 cents. It removes the temporary queue. To keep an editable worker, try this instead.

> I want to run my first background job in VS Code. Use GitHub CLI in a new private folder and show me how to confirm the same invoice after closing the editor. Ask before installing anything or saving a job.

After reopening the generated folder, use the [confirmation task](../examples/own-function/editor/README.md#if-you-lose-the-save-reply) for `editor-demo`. The terminal example uses a different ID.

> Two reports arrive five seconds apart. Each needs 30 seconds. Can one worker return both results within 45 seconds of their requests? Use the First Worker timing replay. Leave my project unchanged.

A single worker makes the second user wait 55 seconds. [Replay the pair](https://github.com/primitivesystemsdev/gh-first-worker/blob/6c3d922266c0c3603119afe3514b4b6260fabe4b/README.md#will-one-worker-be-enough) before choosing how many slots to test.

## Try a first worker in Codex

To see whether a report can finish after the web process exits, [read the short guide](../examples/first-worker-plugin/skills/add-background-job/SKILL.md). The First Worker plugin adds that one skill, with no servers, hooks or credentials. Installing it leaves your app alone. For the terminal example, npm downloads first-worker 0.98.0. You can also use the [GitHub CLI extension](https://github.com/primitivesystemsdev/gh-first-worker/tree/6c3d922266c0c3603119afe3514b4b6260fabe4b) without npm on macOS or Linux.

For a 90-second TypeScript report with all inputs ready, [save one synthetic request](../examples/first-worker-plugin/skills/add-background-job/SKILL.md#use-a-function-from-the-app). Skip the temporary trial. Confirm the original ID in a new terminal and check the saved answer before you [connect the generated handler](../examples/first-worker-plugin/skills/add-background-job/SKILL.md#connect-the-app). [Try the same pattern in Hono and React](../examples/hono-forecast/README.md).

Use a Codex CLI with `codex plugin` support. The commands below install from a [local marketplace](https://developers.openai.com/plugins/build/plugins#install-a-local-plugin-manually) and change the Codex settings and plugin cache for your user account. Keep the reviewed checkout available. For a single project, add the [individual guide](#build-a-first-csv-export-worker) to its `.agents/skills/` instead. That is a separate skill with its own pinned version.

From the root of this checkout, inspect [the marketplace](../.agents/plugins/marketplace.json) and [the manifest](../examples/first-worker-plugin/plugin.json). Check your existing sources with `codex plugin marketplace list`. If `primitive-tools` already points here, skip the add command. If it points elsewhere, check the source before proceeding.

```sh
codex plugin marketplace add "$PWD"
codex plugin list --marketplace primitive-tools --available --json
```

Look for `first-worker@primitive-tools` version `1.1.0`. Codex CLI 0.144.4 can show `null` here. In that case, confirm `source.path` points to `examples/first-worker-plugin` in this checkout and check the version in its `plugin.json`.

The separate `primitive-systems` plugin connects to the public docs. To install just First Worker, run

```sh
codex plugin add first-worker@primitive-tools
codex plugin list --marketplace primitive-tools --json
```

To upgrade from an earlier version, review the new files and rerun the add command above. Existing workers stay unchanged. Check that the installed entry is enabled and shows 1.1.0.

Codex CLI 0.144.4 can show `local` after installation. In Bash or Zsh, set `installed` to the absolute path printed after `Installed plugin root` by the add command. From the root of the reviewed checkout, compare the three source files with the cached copies.

```sh
(
  set -o pipefail
  (cd examples/first-worker-plugin &&
    shasum -a 256 plugin.json LICENSE skills/add-background-job/SKILL.md) |
    (cd "${installed:?Set installed to the Installed plugin root directory}" &&
      shasum -a 256 -c -)
)
```

Expect three `OK` lines. Stop if any file is missing or differs. Check the root `plugin.json` even if the CLI also generated a file under `.codex-plugin/`.

In a new Codex session, select `first-worker:add-background-job` and try this request.

> Can a report finish after I close the terminal? Use the editable invoice sample in a new private directory and keep it so I can inspect the result. Keep my app unchanged. Show me the pending count, the total in cents and the final count.

Expect one pending request, then a total of 250 cents and one completed job. If you lose the reply, ask the agent to confirm the saved bytes before it picks up that job. Run every command from the trial folder and keep the full `./invoice-worker/` paths.

For an app with a shared private disk, try this with a synthetic invoice in development.

> Use first-worker:add-background-job to add our first background job. Check that the app and worker can share a persistent disk. If there's a queue, show me how it works first. Keep existing files and routes intact. Ask before adding settings. Save one synthetic invoice with `POST /invoices`. From a new process, send the same JSON as the same owner to `POST /invoices/requests/confirm`. Don't repeat `POST /invoices`.

The first POST returns `202`. Confirmation returns `200` with `pending` or `succeeded` and the invoice's `statusUrl`. Stop on `409` or `503`. The server must derive the owner from the signed-in session on every request. A GET by ID can't show which amounts were saved. [Review the HTTP checks](first-worker.md#recover-a-lost-http-reply).

To remove the plugin, use `codex plugin remove first-worker@primitive-tools`. To remove a marketplace you added just for this test, use `codex plugin marketplace remove primitive-tools`. Removing the plugin leaves any worker files and saved requests on disk.

## Add a first worker in OpenCode V2

Use the [standalone guide](https://github.com/primitivesystemsdev/examples/blob/2a595948244890fe4d1dcfa7d28569d7733b656e/examples/first-worker-plugin/skills/add-background-job/SKILL.md) to save a request and finish the job after the caller exits. Still deciding where the work should run? The optional [OpenCode plugin from npm](check-job-input.md#choose-a-worker-in-opencode) can compare options from seven answers or [check a sample JSON file](check-job-input.md#check-a-sample-in-opencode).

Review the guide before installing. In a new trusted project, run this in Bash or Zsh with `curl` and `shasum` before opening OpenCode. It installs one [project skill](https://opencode.ai/docs/skills/#discovery) and stops if `.opencode` exists. Check for [another copy](https://opencode.ai/docs/skills/#precedence) in parent directories or your user settings first.

```sh
(
  mkdir -m 700 .opencode &&
  cd .opencode &&
  rev=2a595948244890fe4d1dcfa7d28569d7733b656e &&
  curl -qfsS "https://raw.githubusercontent.com/primitivesystemsdev/examples/$rev/examples/first-worker-plugin/skills/add-background-job/SKILL.md" -o guide.part &&
  printf '%s  guide.part\n' e9d481ffdf9d431af1513a25f39df06d2045609ba28505751c57235bc57d7b0b | shasum -a 256 -c - &&
  mkdir -p skills/add-background-job &&
  mv guide.part skills/add-background-job/SKILL.md
)
```

Continue only after `guide.part: OK` and a successful move. If the download or check fails, discard the partial file and remove the empty directory you just created before retrying.

With a reviewed checkout, you can instead add the absolute path to `examples/first-worker-plugin/skills` to the [`skills` array](https://opencode.ai/docs/skills/#sources) in the project's `opencode.json`. Keep that checkout pinned.

Open a new session in that project. Once OpenCode has loaded its skills, type `@add-background-job` and check the skill before sending the prompt. In OpenCode 2.6.7 the first API response can show an empty list while the server starts. Check again in the same session before reinstalling.

> @add-background-job Show me how to save a sample invoice, close the terminal and pick up that same invoice without submitting it again.

Keep the agent’s [skill permissions](https://opencode.ai/docs/skills/#permissions) in place. Review downloads, writes and code execution before approving them.

The invoice needs Node 24.24+ on 24.x or 26.15.1+ on 26.x. For the terminal example, the pinned guide uses npm 11 and first-worker 0.98.0. Confirm the original input in a fresh process, then finish just that pending job. Expect `{"count":3,"total":250}` in cents.

For a VS Code project, ask for the five manual invoice tasks instead. If you're still deciding how many workers to run, ask to [replay six report timings](how-many-background-workers.md#run-the-demo) with GitHub CLI and skip the invoice. The replay creates no queue.

To remove the guide, remove only `.opencode/skills/add-background-job/SKILL.md` or the single source entry you added. Keep any saved queue.

<a id="load-the-four-worker-guides-in-opencode-v2"></a>

<a id="load-the-five-worker-guides-in-opencode-v2"></a>

<a id="load-the-six-worker-guides-in-opencode-v2"></a>

<a id="load-the-seven-worker-guides-in-opencode-v2"></a>

## Load the eight worker guides in OpenCode V2

Use `first-python-worker` to test a standalone `calculate(batch)` before choosing a framework. Use `first-typescript-worker` for a pure TypeScript function on one machine with a persistent disk. If the report needs live rows across machines, use `first-postgres-worker`. For just the invoice example, [install one guide](#add-a-first-worker-in-opencode-v2).

**Already tried a Python calculation?** [Check the original trial](https://github.com/primitivesystemsdev/examples/blob/477a175fe79eac2cd0ccdc8f0798c83f68ae6815/skills/first-python-worker/SKILL.md#already-tried) without importing the module. Skip setup.

Review the [catalog](https://github.com/primitivesystemsdev/examples/blob/477a175fe79eac2cd0ccdc8f0798c83f68ae6815/skills/index.json) and its files. In a trusted project, check for [duplicate IDs](https://opencode.ai/docs/skills/#precedence) and add this [catalog URL](https://opencode.ai/docs/skills/#catalogs) to `skills` in `opencode.json`. Replace an older URL for this catalog instead of loading both. Keep other settings.

```json
{
  "skills": ["https://raw.githubusercontent.com/primitivesystemsdev/examples/477a175fe79eac2cd0ccdc8f0798c83f68ae6815/skills/"]
}
```

OpenCode downloads instructions. It doesn’t install a worker or run a job. Start a new session, wait for skills to load and check the selected guide before sending a prompt.

**Already tried saving the TypeScript sample?** [Check the original request](https://github.com/primitivesystemsdev/examples/blob/477a175fe79eac2cd0ccdc8f0798c83f68ae6815/skills/first-typescript-worker/SKILL.md#already-saved-or-not-sure) before setup or another save.

- `@first-python-worker` My terminal closed during a scoring trial. Show me how to check the saved answer with the original module, case and folder. Don’t install anything or run the module.
- `@first-typescript-worker` Can `./src/report.mts#buildReport` run outside the request? Show me how to check that `[50,75,125]` gives a count of 3 and a total of 250, then time it. Ask before downloading or running anything.
- `@first-node-csv-worker` Save an invoice and show me how to finish it from a new terminal without submitting it twice.
- `@first-postgres-worker` Our Next.js app lost the response to `POST /reports`. How do I check that request without saving it again?
- `@first-fastapi-worker` Return a job ID from my route and check the same request if the client loses its reply.
- `@first-django-worker` Queue an invoice only after the transaction commits.
- `@first-pydantic-ai-worker` Finish an approved forecast after I close the chat and let me read it from a new one.
- `@approved-job-receipt` Keep one calculation per approval and let me see its result after I close the chat.

Review proposed downloads and commands before running them. Keep your project’s skill permissions in place.

The catalog loads the Pydantic AI guide as instructions for your agent. The [forecast demo](../python/CHAT.md) has the Python code to run and is a separate download.

**Working offline?** OpenCode 2.6.7 requests the index at startup even when it has the files cached. Use a [verified guide ZIP](offline-skills.md) for your chosen release. If you kept the [older seven-guide catalog](https://github.com/primitivesystemsdev/examples/blob/3e40e585a299be2a6765c1b163f53e5ea1a826da/skills/index.json), keep using [its 1.61.0 files](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.61.0). Remove the URL and follow the [local copy steps](offline-skills.md#add-the-reviewed-copy) for each guide you need. OpenCode discovers the project’s `.agents/skills/` folder. If you keep the extracted guides elsewhere, use their parent folder’s absolute path in `skills`. The examples can still need packages on first use.

To remove the source, delete only the entry you added and start a fresh session. No worker or queue files need to change.

## Try a first worker in Copilot CLI

Have a slow, pure TypeScript function and no queue? [Choose the standalone TypeScript guide for Copilot](https://primitivesystemsdev.github.io/examples/skills/#first-typescript-worker/github-copilot) and skip the plugin below. After installing, run `/skills reload` and check `/skills get first-typescript-worker` (or `/skills info first-typescript-worker` if your CLI lists `info` instead). Confirm Copilot found the project copy you reviewed before running any code.

Review the [catalog](../.github/plugin/marketplace.json) and [add-background-job skill](../examples/first-worker-plugin/skills/add-background-job/SKILL.md). This plugin adds one skill and no hooks or MCP servers. Installation downloads files from GitHub.

Run `copilot plugin marketplace list`. If `primitive-tools` is missing, run `copilot plugin marketplace add primitivesystemsdev/examples`. If it already points to this repository, run `copilot plugin marketplace update primitive-tools`. Stop if the name points elsewhere.

```sh
copilot plugin marketplace browse primitive-tools
```

Look for `first-worker`. For a first install, run the following commands.

```sh
copilot plugin install first-worker@primitive-tools
copilot plugin list
```

Already installed First Worker? Refreshing the marketplace updates the listing. To update your installed copy, review the change and run `copilot plugin update first-worker@primitive-tools`. Check `copilot plugin list` for 1.1.0. Your existing app and worker keep their files.

In a new session, open `/skills` and look for `add-background-job` from `first-worker`. Check the source if another skill has the same name. Copilot can use the skill when you ask about your first background job. Review the proposed steps before allowing downloads, writes or execution. The optional local restart test saves one request, then returns 250 cents in a fresh process.

Remove the plugin with `copilot plugin uninstall first-worker@primitive-tools`. This leaves saved jobs on disk.

## Check a PostgreSQL guide installed by GitHub CLI

If a deploy stopped partway through, [check the original worker](../skills/first-postgres-worker/SKILL.md#recover-a-lost-reply-first) before restarting. Updating a guide leaves existing workers unchanged.

For a [new report](../skills/first-postgres-worker/SKILL.md#run-your-own-typescript-query), choose one setup. First Worker 0.76.0 writes a sample query with `--bills` in an empty folder without connecting to a database. If you already have a TypeScript query, use 0.57.0 with `--report` instead.

Did a request save before the tab closed? [Choose PostgreSQL and your coding agent](https://primitivesystemsdev.github.io/examples/skills/#first-postgres-worker). Review [the guide](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-postgres-worker/SKILL.md) and the project destination before installing it. Leave any existing request alone while you check the guide.

**Adding a monthly report to an existing Next.js app?** In the package serving the signed-in page, ask before downloading or running First Worker 0.92.1. [Check the route](../skills/first-postgres-worker/SKILL.md#add-the-files-for-a-separate-report-queue) with `--plan-next-report --json`. Omit `--json` for text. Both checks read names only.

For example, leave `app/(team)/reports/page.tsx` and `app/(team)/feed.xml/route.ts` in place. Expect `PLAN_API_REPORTS`. The page keeps `/reports` and the proposed handler goes outside the group at `app/api/reports/[[...path]]/route.ts`. With the same layout under `src/`, expect `src/app/api/reports/[[...path]]/route.ts`, `src/app/NovemberReport.tsx` and both files under `src/lib/`.

Stop on `REFUSED_*`, error or unexpected output. If `workerStatus` is `existing` (text `found`), keep the worker, path and database. Skip setup. Even on exit 0, stop after review. The JSON says `setupAuthorized: false`. For a missing worker, check middleware, rewrites and callers before separately approving `--fit-app` with the same 0.92.1 CLI.

**Older guides.** Version 1.51.0 used the 0.70.0 text plan and manual setup. Version 1.52.0 used 0.71.0 for text and fitted setup. Versions 1.53.0 through 1.65.0 used 0.73.0 for JSON and 0.71.0 for fitted setup. Follow one guide throughout.

For TanStack Start, the route goes in `src/routes/reports.$.ts` and the client in `src/lib/order-report.ts`.

For a new report, start with the data. A [15-minute Next.js report](../examples/next-postgres/README.md#run-a-15-minute-report-from-nextjs) needs a closed month and its own queue. To save an approval and a new request in the same transaction, use [node-postgres](../examples/approve-report/README.md) or [Prisma 8](../examples/prisma-report/README.md). An approval alone does not freeze the amounts.

From the current examples checkout, with your Codex project at `../my-app`, verify a pinned install offline.

```sh
node examples/verify-skills.mjs --offline --gh-installed ../my-app first-postgres-worker@c822672c80f0efeff066f9ceff031582925aac4f codex
```

Expect `codex first-postgres-worker matches`. For Claude Code, replace `codex` with `claude-code`. For `github-ref: refs/tags/skills-v1.68.0` without `github-pinned`, use `first-postgres-worker@skills-v1.68.0`. For a plain file copied from the [release ZIP](offline-skills.md), use the [ZIP comparison](offline-skills.md#add-the-reviewed-copy). Use `--postgres-source` for a guide copied directly from the current checkout.

Kept 1.67.0? Use `first-postgres-worker@d011aa8aead8243e354d87e6e7b5112f13c87ac5` for a pinned install or `first-postgres-worker@skills-v1.67.0` for that tag.

Kept 1.66.0? Use `first-postgres-worker@c04a04d381eefabaceac83c7e3271eceb3826db5` for a pinned install or `first-postgres-worker@skills-v1.66.0` for that tag.

Kept 1.65.0? Use `first-postgres-worker@477a175fe79eac2cd0ccdc8f0798c83f68ae6815` for a pinned install or `first-postgres-worker@skills-v1.65.0` for that tag.

Kept 1.64.0? Use `first-postgres-worker@463f024ddb6520c0d18bd9a12669a5294f955574` for a pinned install or `first-postgres-worker@skills-v1.64.0` for that tag.

Kept 1.63.0? Use `first-postgres-worker@3528cab046c93267e6528d25b2e49f7101b54d13` for a pinned install or `first-postgres-worker@skills-v1.63.0` for that tag.

Kept 1.62.0? Use `first-postgres-worker@d9ded0a0ba77cc338b1241db6f305124e98f57e8` for a pinned install or `first-postgres-worker@skills-v1.62.0` for that tag.

Kept 1.61.0? Use `first-postgres-worker@3e40e585a299be2a6765c1b163f53e5ea1a826da` for a pinned install or `first-postgres-worker@skills-v1.61.0` for that tag.

Kept 1.60.0? Use `first-postgres-worker@36e52e7ea4ad8879a5b1e62cfb9c34c33f01c2e2` for a pinned install or `first-postgres-worker@skills-v1.60.0` for that tag.
Kept 1.59.0? Use `first-postgres-worker@66c57734a4958932611ff93790f4c15fbd9ab8c7` for a pinned install or `first-postgres-worker@skills-v1.59.0` for that tag.

Kept 1.58.0? Use `first-postgres-worker@d3375a5286f49f19b29100d28a09fa6e4e60cb09` for a pinned install or `first-postgres-worker@skills-v1.58.0` for that tag.

Kept 1.57.0? Use `first-postgres-worker@47d9889ee033aaef69d38627491bc24dd8dd6709` for a pinned install or `first-postgres-worker@skills-v1.57.0` for that tag.

Kept 1.56.0? Use `first-postgres-worker@07dcf8139bfa14a3fd50f174980e72bed6ba1d0b` for a pinned install or `first-postgres-worker@skills-v1.56.0` for that tag.

Kept 1.55.0? Use `first-postgres-worker@2844f9a65b415b469fcde20057f1b53e01878ded` for a pinned install or `first-postgres-worker@skills-v1.55.0` for that tag.

Kept 1.54.0? Use `first-postgres-worker@8967ff467900ed97158f72746c2a035e652755b9` for a pinned install or `first-postgres-worker@skills-v1.54.0` for that tag.

Kept 1.53.0? Use `first-postgres-worker@815a9e4f5939ffeb3825eea5676e4802809ea7ad` for a pinned install or `first-postgres-worker@skills-v1.53.0` for that tag.

Kept 1.52.0? Use `first-postgres-worker@34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8` for a pinned install or `first-postgres-worker@skills-v1.52.0` for that tag.

Kept 1.51.0? Use `first-postgres-worker@4e4f286ee66088bc152a34d321043675c6d1cff9` for a pinned install or `first-postgres-worker@skills-v1.51.0` for that tag.

Kept 1.50.0? Use `first-postgres-worker@72c59e320719ce063c047ab6add305fd5f3c4b35` for a pinned install or `first-postgres-worker@skills-v1.50.0` for that tag.

Kept 1.49.0? Use `first-postgres-worker@c61a24f63b6d7fa58e99e22439ad52ece924ffad` for a pinned install or `first-postgres-worker@skills-v1.49.0` for that tag.

Kept 1.48.0? Use `first-postgres-worker@fc52429e6555ad75d935feee54ed264aa3e76416` for a pinned install or `first-postgres-worker@skills-v1.48.0` for that tag.

Kept 1.47.0? Use `first-postgres-worker@0b5a9e6134edd11edcfcf0a52fdc9aaefaddd4ae` for a pinned install or `first-postgres-worker@skills-v1.47.0` for that tag.

Kept 1.46.0? Use `first-postgres-worker@6175c2f24b13a33bfbbb9f87a0e81e3489532afa` for a pinned install or `first-postgres-worker@skills-v1.46.0` for that tag.

Kept 1.45.0? Use `first-postgres-worker@4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd` for a pinned install or `first-postgres-worker@skills-v1.45.0` for that tag.

Kept 1.44.0? Use `first-postgres-worker@d9a5f9c1e6ee4dae219cc45d390e6e69fcee69c2` for a pinned install or `first-postgres-worker@skills-v1.44.0` for that tag.

Kept 1.43.0? Use `first-postgres-worker@87eb60ac64c47c136470b936711100a8bfb60eb0` for a pinned install or `first-postgres-worker@skills-v1.43.0` for that tag.

Kept 1.42.0? Use `first-postgres-worker@6c74ec3aa776451068edd6de74c29592666f22a5` for a pinned install or `first-postgres-worker@skills-v1.42.0` for that tag.

Kept 1.41.0? Use `first-postgres-worker@df99dfee9984d9e5302bfd8a678ff8b420dc6e8b` for a pinned install or `first-postgres-worker@skills-v1.41.0` for that tag.

Kept 1.40.0? Use `first-postgres-worker@4163105b1983a3e8b35299afcff48a388bc57856` for a pinned install or `first-postgres-worker@skills-v1.40.0` for that tag.

Kept 1.39.0? Use `first-postgres-worker@a5c707171dc189ed91200d9091129af3f9a1a26d` for a pinned install or `first-postgres-worker@skills-v1.39.0` for that tag.

Kept 1.38.0? Use `first-postgres-worker@3e464c449a0947c33d06506607312a859641e1cd` for a pinned install or `first-postgres-worker@skills-v1.38.0` for that tag.

Kept 1.37.0? Use `first-postgres-worker@7958fa363d41a3a99aecf954b680f02ebc07770e` for a pinned install or `first-postgres-worker@skills-v1.37.0` for that tag.

Kept 1.36.0? Use `first-postgres-worker@940d8d6bbfa08bbfb5722efc3827132f880e0db3` for a pinned install or `first-postgres-worker@skills-v1.36.0` for that tag.

Kept 1.35.0? Use `first-postgres-worker@f002c846c15d91204f0c83a7a0a183c9e2f27c06` for a pinned install or `first-postgres-worker@skills-v1.35.0` for that tag.

## Choose the check for your copy

Use the check that matches how the worker guide reached your project. Run the source checks from the root of an examples checkout.

| Copy | Check |
| --- | --- |
| Unmodified Python `SKILL.md` copied from the checkout | `--python-source PATH CLIENT` |
| [Python guide copied by `skills add` from a Git commit](#check-the-git-pinned-python-guide) | `--python-git PATH COMMIT CLIENT` |
| Unmodified TypeScript `SKILL.md` copied from the checkout | `--typescript-source PATH CLIENT` |
| Unmodified Node `SKILL.md` copied from the checkout | `--worker-source PATH CLIENT` |
| Unmodified PostgreSQL `SKILL.md` copied from the checkout | `--postgres-source PATH CLIENT` |
| Unmodified Django `SKILL.md` copied from the checkout | `--django-source PATH CLIENT` |
| Unmodified FastAPI `SKILL.md` copied from the checkout | `--fastapi-source PATH CLIENT` |
| Unmodified Pydantic AI `SKILL.md` copied from the checkout | `--pydantic-source PATH CLIENT` |
| [Vercel AI SDK guide and acceptance checks](#did-the-approved-job-start) copied from the checkout | `--approval-source PATH CLIENT` |
| A worker guide installed with `gh skill install` | `--gh-installed PATH SKILL@REVISION CLIENT` |
| A project copy from the [eight-guide catalog](../README.md#preview-eight-worker-guides-without-cloning) | [Check the copied files and lock](#check-a-project-catalog-copy) |
| A worker guide from a release ZIP | [Compare every file with the ZIP](offline-skills.md#add-the-reviewed-copy) |

### Check a project catalog copy

If you have the examples checkout that matches the catalog, run this from its root with Node 24 or 26. Replace `../my-app` and the guide name with yours. Use `claude-code` for a copy in `.claude/skills/`.

```sh
node examples/check-catalog-copy.mjs ../my-app first-python-worker codex
```

Expect `OK first-python-worker for codex matches this checkout.` This checks the selected folder, including its license and any reference file, and its entry in `skills-lock.json`. It accepts project copies from either catalog URL using `skills@1.12.2`. It reads local files without starting an agent or installing anything. Review the guide before using it.

Use a trusted, idle project with regular files and no links in the guide. The check stops on extra files, a lock over 1 MiB or a different version. Keep an older copy intact and compare it with the matching checkout or ZIP.

**Without a checkout.** Find your guide in `skills-lock.json`. Expect `sourceType` to be `well-known` and `installMode` to be `copy`. Match `wellKnownDigest` to the guide’s [catalog digest](https://primitivesystemsdev.github.io/examples/.well-known/agent-skills/index.json) at install time. Keep `LICENSE` even though the source checks reject that extra file.

To check the files in `.agents/skills/`, [verify the matching release ZIP](offline-skills.md#verify-before-copying) with its own SHA-256. The two ZIPs use different paths. Skip copying and run only the [file comparison](offline-skills.md#add-the-reviewed-copy). Stop unless it prints `All files match.`

### Which worker guide did Goose find?

[Goose can find the same skill name in several folders](https://github.com/aaif-goose/goose/blob/v1.64.0/documentation/docs/guides/context-engineering/using-skills.md). Check the directory it selected before using a guide. For a Python calculation, [read the guide first](../skills/first-python-worker/SKILL.md). If you already submitted a job, check its original queue or [read your saved trial](../skills/first-python-worker/SKILL.md#already-tried) before trying another run.

Use [Goose CLI 1.64.0](https://github.com/aaif-goose/goose/releases/tag/v1.64.0), Bash or Zsh, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Start in a trusted project root. Set `checkout` to this reviewed examples checkout. Pick one name from [the guide index](../skills/index.json).

```sh
checkout=/absolute/path/to/examples
skill=first-python-worker
goose skills list | cat
```

**Already listed or installed?** Skip the install. The check below works for project catalog copies only. For a Git or ZIP install, [choose the matching check](#choose-the-check-for-your-copy).

**New copy.** In your own terminal, approve only the selected guide in `.agents/skills/`. Other agents can read that directory. This downloads the installer and guides and updates `skills-lock.json`. Decline `find-skills` if offered. The installer can save that answer in your home directory.

```sh
npx --workspaces=false --ignore-scripts skills@1.12.2 add https://primitivesystemsdev.github.io/examples/ \
  --project --agent goose --skill "$skill" --copy --no-telemetry
```

**Check the copy.** Pipe a fresh list so the terminal doesn't shorten the paths. Listing needs no model call. Goose may refresh its model catalog on startup.

```sh
(
  set -o pipefail
  goose skills list | node "$checkout/examples/check-catalog-copy.mjs" . "$skill" goose
)
```

Expect a successful exit and `OK first-python-worker for goose matches this checkout.` The checker compares the lock and files, then checks that Goose listed that exact folder once. On failure, keep the files and inspect the Location column and checkout version. On success, read `.agents/skills/first-python-worker/SKILL.md` locally. In a configured Goose session with Skills enabled, `/skills first-python-worker` loads it.

### Check a source or GitHub copy

For a [Git-pinned `skills add --copy` install](../README.md#pin-one-guide-to-a-git-commit-instead), use the source check for that guide from an examples checkout at the same revision. For example, run this for Django after replacing `../my-app` with your project directory.

```sh
node examples/verify-skills.mjs --offline --django-source ../my-app codex
```

Expect `codex first-django-worker matches`. Check `skills-lock.json` separately.

The source checks compare your copy byte for byte with the guide in the checkout. They also stop if the checkout's own guide has changed from the reviewed version. Compare an older source copy with the checkout it came from.

For a source copy in `.agents/skills/`, use [`opencode` for OpenCode V2](#check-a-copied-guide-in-opencode-v2). Use `codex` for the shared directory if you chose Codex, Cursor, GitHub Copilot or [Windsurf](https://github.com/vercel-labs/skills/blob/248fea646fa7fdc2ebee05b7c083550047bc884b/src/agents/definitions.ts#L810-L815) with `skills@1.12.2`. Use `claude-code` for `.claude/skills/`. The check reads files without starting an agent.

For the eight **1.68.0** guides from this repository, run `gh --version` and use `--gh-installed` below. GitHub CLI 2.108.0 adds the repository ID to the file. The check recognizes the full files from 2.94.0 and 2.108.0 and prints each matching digest. Use the exact commit for a pinned install or the release tag for an automatic install. Keep the file intact if the check fails. The source check is for copies without GitHub metadata.

Use the [verifier from this checkout](../examples/verify-skills.mjs) for the commands below. The verifier at the guide’s own commit predates the 1.68.0 installation records. Keep the guide pinned when you check it.

### Check a copied guide in OpenCode V2

Each check covers one guide ID. For the default Node copy above, run this from the checkout root with your trusted project path in place of `../my-app`. Expect `opencode first-node-csv-worker matches`.

```sh
node examples/verify-skills.mjs --offline --worker-source ../my-app opencode
```

For a different plain copy under `.agents/skills/`, use [its source flag](#choose-the-check-for-your-copy). For example, check the [TypeScript guide](../skills/first-typescript-worker/SKILL.md) with this command.

```sh
node examples/verify-skills.mjs --offline --typescript-source ../my-app opencode
```

Expect `opencode first-typescript-worker matches`. A file such as `.opencode/skills/first-typescript-worker.md` can take precedence over the shared copy. On a conflict, stop and review both paths before starting a chat. The check covers the two project skill directories only. Check parent projects, user settings, explicit sources and permissions separately.

For an older Git pin whose source check lacks `opencode`, verify its files with `codex` at the original revision and check for [duplicate IDs](https://opencode.ai/docs/skills/#precedence) manually. A `codex` match covers the shared copy only.

In a new session, confirm the TypeScript guide is selected before trying its sample export.

> @first-typescript-worker Can `./src/report.mts#buildReport` finish inside the request? Show me the timing steps for `[50,75,125]` and how to confirm `report-1` after a lost reply. Ask before downloading, running code or saving anything.

### Check which worker guide Amp sees

For the GitHub CLI examples below, change `client=codex` to `client=amp`. If you already have the shared project copy, verify it first. The offline check covers the file on disk.

From your project, run `amp skills list` to check discovery. [Amp uses the first matching skill name](https://ampcode.com/docs/customize/skills#skill-sources-and-precedence). A copy under `~/.config/agents/skills/`, `~/.agents/skills/` or `~/.config/amp/skills/` takes priority over `.agents/skills/` in the project. Listing skills in another shell doesn't refresh an open session.

## Find the guide in your editor

Use these project folders for the [TypeScript](#time-a-typescript-function-before-choosing-a-queue), [FastAPI](#try-a-first-fastapi-worker), [Django](#try-a-first-django-worker), [Pydantic AI](#try-a-first-pydantic-ai-worker) and [Node.js](#build-a-first-csv-export-worker) guides. Set `client` in the example you choose.

| Coding agent | Set this value | Where GitHub CLI installs the guide |
| --- | --- | --- |
| [JetBrains Junie](https://junie.jetbrains.com/docs/agent-skills.html) | `client=junie` | `.junie/skills/` |
| [Devin Local](https://docs.devin.ai/desktop/devin-local/customizations) | `client=universal` | `.agents/skills/` |
| [Cline](https://github.com/cline/cline/pull/9074) | `client=cline` | `.agents/skills/` |
| [Gemini CLI](https://geminicli.com/docs/cli/skills/) | `client=gemini-cli` | `.agents/skills/` |
| [Zed](https://zed.dev/docs/ai/skills) | `client=universal` | `.agents/skills/` |

For Zed, use the project scope and open the Git root as a trusted worktree. The offline check verifies the installed files. Open **AI → Skills** in Zed and check the project tab for the guide.

Check what your editor already loads before installing another copy. Junie reads `.agents/skills/` in trusted projects. [Devin Local](https://docs.devin.ai/desktop/devin-local/customizations) reads `.devin/skills/`, `.agents/skills/` and the older `.windsurf/skills/`.

For a new [Devin Local project](https://primitivesystemsdev.github.io/examples/skills/#first-node-csv-worker/devin), use `client=universal` with either GitHub CLI version. Already have a guide? Check it in place. Use `devin` as the last argument of `--gh-installed` for a [2.108.0 install](https://github.com/cli/cli/blob/v2.108.0/internal/skills/registry/registry.go#L175-L178) under `.devin/skills/`, or `windsurf` for a 2.94.0 copy under `.windsurf/skills/`.

After installation, start a fresh session and ask the agent to show the guide’s path before it runs anything. If you see two copies, compare their contents and keep the one you reviewed. For GitHub CLI copies, `--gh-installed` checks the path in the table above. It can’t tell you which file the editor chose.

## Check a Python function before choosing a queue

**Already tried it?** For an app job, read the original queue. For a local trial, [check the receipt](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-python-worker/SKILL.md#already-tried) against the same module, case and folder. The check never imports your calculation. If the result is uncertain, keep the files and stop.

For a new case, [choose Python function and your agent](https://primitivesystemsdev.github.io/examples/skills/#first-python-worker) or preview the guide in a trusted project with GitHub CLI 2.94.0 or 2.108.0. For Claude Code use `client=claude-code`.

```sh
rev=c822672c80f0efeff066f9ceff031582925aac4f
skill=first-python-worker
client=codex
gh skill preview primitivesystemsdev/examples "skills/$skill@$rev"
```

If the project has no copy and you approve the download, install this guide.

```sh
gh skill install primitivesystemsdev/examples "skills/$skill" --pin "$rev" --scope project --agent "$client"
```

In the same shell, switch to a current examples checkout and replace `../my-app` with your project path.

```sh
node examples/verify-skills.mjs --offline --gh-installed ../my-app "$skill@$rev" "$client"
```

Expect `codex first-python-worker matches` for Codex. Stop on a mismatch. For `github-ref: refs/tags/skills-v1.68.0` without `github-pinned`, use `"first-python-worker@skills-v1.68.0"` in the check. For a [plain source copy](#choose-the-check-for-your-copy), use `--python-source`.

For a retained 1.67.0 install, use `"first-python-worker@d011aa8aead8243e354d87e6e7b5112f13c87ac5"` for the pin or `"first-python-worker@skills-v1.67.0"` for the tag.

For a retained 1.66.0 install, use `"first-python-worker@c04a04d381eefabaceac83c7e3271eceb3826db5"` for the pin or `"first-python-worker@skills-v1.66.0"` for the tag.

For a retained 1.65.0 install, use `"first-python-worker@477a175fe79eac2cd0ccdc8f0798c83f68ae6815"` for the pin or `"first-python-worker@skills-v1.65.0"` for the tag.

For a retained 1.64.0 install, use `"first-python-worker@463f024ddb6520c0d18bd9a12669a5294f955574"` for the pin or `"first-python-worker@skills-v1.64.0"` for the tag.

In a new session, ask “How can I compare my standalone `calculate(batch)` with one known answer? Show me the steps before reading files, installing anything or running code.” The [local trial](offline-skills.md#try-one-python-function) needs a separate setup.

## Time a TypeScript function before choosing a queue

Already tried saving a job? [Check the original ID on the same disk](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-typescript-worker/SKILL.md#already-saved-or-not-sure) before changing anything.

For a pure function with no queue, [review the guide](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-typescript-worker/SKILL.md). If you already use the [Claude Code plugin](#use-the-worker-guides), try `/first-worker:first-typescript-worker` there and skip the separate install.

The sample exports `buildReport` from `src/report.mts`. Run the preview from the project root so `./src/report.mts#buildReport` points to that function.

For a first worker, try one input with a known answer before saving a job. With First Worker 0.102.0, you can [preview five files for a standalone copy](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-typescript-worker/SKILL.md#plan-a-new-copy) after the local report finishes. If you already tried staging it, check the original copy and stop.

From a trusted project, preview with GitHub CLI 2.94.0 or 2.108.0. For Claude Code, replace `client=codex` with `client=claude-code`.

```sh
rev=c822672c80f0efeff066f9ceff031582925aac4f
skill=first-typescript-worker
client=codex
gh skill preview primitivesystemsdev/examples "skills/$skill@$rev"
```

If your project has no copy and you approve the download, install just this guide.

```sh
gh skill install primitivesystemsdev/examples "skills/$skill" --pin "$rev" --scope project --agent "$client"
```

Check the installed file from the latest examples checkout in the same shell. Replace `../my-app` with the project path.

```sh
node examples/verify-skills.mjs --offline --gh-installed ../my-app "$skill@$rev" "$client"
```

For `github-ref: refs/tags/skills-v1.68.0` without `github-pinned`, use `"first-typescript-worker@skills-v1.68.0"` in place of `"$skill@$rev"`. For a [plain source copy](#choose-the-check-for-your-copy), use `--typescript-source`.

For a retained 1.67.0 install, use `"first-typescript-worker@d011aa8aead8243e354d87e6e7b5112f13c87ac5"` for the pin or `"first-typescript-worker@skills-v1.67.0"` for the tag.

For a retained 1.66.0 install, use `"first-typescript-worker@c04a04d381eefabaceac83c7e3271eceb3826db5"` for the pin or `"first-typescript-worker@skills-v1.66.0"` for the tag.

For a retained 1.65.0 install, use `"first-typescript-worker@477a175fe79eac2cd0ccdc8f0798c83f68ae6815"` for the pin or `"first-typescript-worker@skills-v1.65.0"` for the tag.

For a retained 1.64.0 install, use `"first-typescript-worker@463f024ddb6520c0d18bd9a12669a5294f955574"` for the pin or `"first-typescript-worker@skills-v1.64.0"` for the tag.

For a retained 1.63.0 install, use `"first-typescript-worker@3528cab046c93267e6528d25b2e49f7101b54d13"` for the pin or `"first-typescript-worker@skills-v1.63.0"` for the tag.

For a retained 1.62.0 install, use `"first-typescript-worker@d9ded0a0ba77cc338b1241db6f305124e98f57e8"` for the pin or `"first-typescript-worker@skills-v1.62.0"` for the tag.

For a retained 1.61.0 install, use `"first-typescript-worker@3e40e585a299be2a6765c1b163f53e5ea1a826da"` for the pin or `"first-typescript-worker@skills-v1.61.0"` for the tag.

Look for `codex first-typescript-worker matches` for Codex. Stop on a mismatch. In a new session, ask “Can this report finish within the request deadline? Show me the synthetic timing test. Ask before downloads, writes or execution.” The timed trial discards its queue. Saving a job that survives a restart takes separate approval.

### Check the Git-pinned Python guide

**Lost the terminal reply?** Skip installation. [Check the original trial](https://github.com/primitivesystemsdev/examples/blob/463f024ddb6520c0d18bd9a12669a5294f955574/skills/first-python-worker/SKILL.md#already-tried) without importing the module. Keep the original files and stop if the receipt cannot be confirmed.

For the [Python guide copied from Git](../README.md#pin-one-guide-to-a-git-commit-instead) with `skills@1.12.2`, check the project lock and installed file together. You only need [the current verifier](../examples/verify-skills.mjs) and Node 24.24+ on 24.x. Review the script and save it beside the project folder as `verify-skills.mjs`. Run this from the project root. Use `claude-code` for a Claude Code copy.

```sh
rev=463f024ddb6520c0d18bd9a12669a5294f955574
node ../verify-skills.mjs --offline --python-git . "$rev" codex
```

Expect `codex first-python-worker matches skills-lock.json and commit` followed by the full revision above. The check reads the local lock and guide without starting an agent or downloading anything. It compares the repository, path, copy mode, revision and file hashes. On a mismatch, keep both files for review. Don't change the expected revision to match the lock.

**File only.** From your Codex project, `shasum -a 256 .agents/skills/first-python-worker/SKILL.md` should print `01e06543dc192d27dd10ca76688d1679635a4fd31aabb98567bcdd4f9908fb6b`. Use `.claude` for Claude Code. This skips the lock, so check `installMode` (`copy`), `commit` and `ref` yourself.

For a [plain source copy](#choose-the-check-for-your-copy), use `--python-source` from the matching checkout. For [OpenCode V2](#check-a-copied-guide-in-opencode-v2), keep the project path check. For a copy from the website, [check the catalog files and lock](#check-a-project-catalog-copy).

For a new trial, open a fresh session and ask “Use `first-python-worker` to plan one synthetic test of my existing `calculate(batch)`. Show how I can check the result after closing the terminal. Don’t read files, install packages or run code yet.”

### Check the Git-pinned TypeScript guide

If you might have saved `report-1`, [check that request first](https://github.com/primitivesystemsdev/examples/blob/3e40e585a299be2a6765c1b163f53e5ea1a826da/skills/first-typescript-worker/SKILL.md#already-saved-or-not-sure). Skip setup and never resend to check.

For a TypeScript copy from [the earlier seven-guide revision](https://github.com/primitivesystemsdev/examples/tree/3e40e585a299be2a6765c1b163f53e5ea1a826da/skills), check that `ref` and `commit` in `skills-lock.json` both match `3e40e585a299be2a6765c1b163f53e5ea1a826da`. A newer checkout can have a different digest. From the project root, use `.agents` for Codex or replace it with `.claude` for Claude Code.

```sh
shasum -a 256 .agents/skills/first-typescript-worker/SKILL.md
```

Expect `044c6f9618c79ad1afd8b4280a1f040f6aacd684aab8790beb01c9728e149482`. Stop on a mismatch. This checks one file. For a full directory check, run `node examples/verify-skills.mjs --offline --typescript-source ../my-app codex` from an examples checkout at that commit. Substitute your project path and use `claude-code` for Claude Code.

For a new job, open a fresh project chat and ask “Use `first-typescript-worker` to walk me through `buildReport` with `[50,75,125]`. What result should I expect? Show me how to time it. Ask before downloading, running code or saving a job.” The sample should return `{"count":3,"total":250}`.

## Try a first Django worker

**Already requested March?** Skip installation. [Read the original queue](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-django-worker/SKILL.md#finish-one-saved-request) with the same code and account. `READY` does not rule out a running worker. Use `--work-demo` only if your copy supports it, the request is `READY`, no worker is active and you have permission. Read again to confirm `march-close SUCCESSFUL`.

**Importing invoices?** [Check a lost reply](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-django-worker/SKILL.md#check-a-csv-import) with the original request ID. The [CSV import demo](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-django-worker/SKILL.md#import-a-csv) interrupts a worker before commit and checks that no rows remain.

If `enqueue()` still blocks your view, check the configured task backend first.
Django's `ImmediateBackend` runs inline. If the project already has a worker,
use it. For a new queue on one private machine, [review the Django guide](../skills/first-django-worker/SKILL.md).
For a new trial, [verify the separate `django-invoice.zip`](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-django-worker/SKILL.md#try-one-report) with Django 6.1.4. Its local check finishes owner 1’s March request while April stays queued. The guide ZIP contains instructions only.

In a trusted project, preview the guide with GitHub CLI 2.94.0 or 2.108.0. Use `client=claude-code` for Claude Code or [look up your editor](#find-the-guide-in-your-editor).

```sh
rev=c822672c80f0efeff066f9ceff031582925aac4f
skill=first-django-worker
client=codex
gh skill preview primitivesystemsdev/examples "skills/$skill@$rev"
```

Review **Run a first Django task outside the request**. If the project already has a copy, check it before changing anything. Otherwise, install just this guide.

```sh
gh skill install primitivesystemsdev/examples "skills/$skill" --pin "$rev" --scope project --agent "$client"
gh skill list --scope project --agent "$client"
```

Check the installed file from the latest examples checkout in the same shell. Replace `../my-app` with the project path.

```sh
node examples/verify-skills.mjs --offline --gh-installed ../my-app "$skill@$rev" "$client"
```

If GitHub CLI chose `refs/tags/skills-v1.68.0` automatically and the file has no `github-pinned` field, use `"first-django-worker@skills-v1.68.0"` in place of `"$skill@$rev"`. [For a plain copy](#choose-the-check-for-your-copy), use `--django-source`.

For 1.67.0 use `"first-django-worker@d011aa8aead8243e354d87e6e7b5112f13c87ac5"` for that exact pin or `"first-django-worker@skills-v1.67.0"` for the tag.

For 1.66.0 use `"first-django-worker@c04a04d381eefabaceac83c7e3271eceb3826db5"` for that exact pin or `"first-django-worker@skills-v1.66.0"` for the tag.

For 1.65.0 use `"first-django-worker@477a175fe79eac2cd0ccdc8f0798c83f68ae6815"` for that exact pin or `"first-django-worker@skills-v1.65.0"` for the tag.

For 1.64.0 use `"first-django-worker@463f024ddb6520c0d18bd9a12669a5294f955574"` for that exact pin or `"first-django-worker@skills-v1.64.0"` for the tag.

For 1.63.0 use `"first-django-worker@3528cab046c93267e6528d25b2e49f7101b54d13"` for that exact pin or `"first-django-worker@skills-v1.63.0"` for the tag.

For 1.62.0 use `"first-django-worker@d9ded0a0ba77cc338b1241db6f305124e98f57e8"` for that exact pin or `"first-django-worker@skills-v1.62.0"` for the tag.

For 1.61.0 use `"first-django-worker@3e40e585a299be2a6765c1b163f53e5ea1a826da"` for that exact pin or `"first-django-worker@skills-v1.61.0"` for the tag.

For 1.60.0 use `"first-django-worker@36e52e7ea4ad8879a5b1e62cfb9c34c33f01c2e2"` for that exact pin or `"first-django-worker@skills-v1.60.0"` for the tag.
For 1.59.0 use `"first-django-worker@66c57734a4958932611ff93790f4c15fbd9ab8c7"` for that exact pin or `"first-django-worker@skills-v1.59.0"` for the tag.

For 1.58.0 use `"first-django-worker@d3375a5286f49f19b29100d28a09fa6e4e60cb09"` for that exact pin or `"first-django-worker@skills-v1.58.0"` for the tag.

For 1.57.0 use `"first-django-worker@47d9889ee033aaef69d38627491bc24dd8dd6709"` for that exact pin or `"first-django-worker@skills-v1.57.0"` for the tag.

For 1.56.0 use `"first-django-worker@07dcf8139bfa14a3fd50f174980e72bed6ba1d0b"` for that exact pin or `"first-django-worker@skills-v1.56.0"` for the tag.

For 1.55.0 use `"first-django-worker@2844f9a65b415b469fcde20057f1b53e01878ded"` for that exact pin or `"first-django-worker@skills-v1.55.0"` for the tag.

For 1.54.0 use `"first-django-worker@8967ff467900ed97158f72746c2a035e652755b9"` for that exact pin or `"first-django-worker@skills-v1.54.0"` for the tag.

For 1.53.0 use `"first-django-worker@815a9e4f5939ffeb3825eea5676e4802809ea7ad"` for that exact pin or `"first-django-worker@skills-v1.53.0"` for the tag.

For 1.52.0 use `"first-django-worker@34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8"` for that exact pin or `"first-django-worker@skills-v1.52.0"` for the tag.

For 1.51.0 use `"first-django-worker@4e4f286ee66088bc152a34d321043675c6d1cff9"` for that exact pin or `"first-django-worker@skills-v1.51.0"` for the tag.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/72c59e320719ce063c047ab6add305fd5f3c4b35/skills/first-django-worker), use `"first-django-worker@72c59e320719ce063c047ab6add305fd5f3c4b35"` for that exact pin or `"first-django-worker@skills-v1.50.0"` for an automatic tag install with `refs/tags/skills-v1.50.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/c61a24f63b6d7fa58e99e22439ad52ece924ffad/skills/first-django-worker), use `"first-django-worker@c61a24f63b6d7fa58e99e22439ad52ece924ffad"` for that exact pin or `"first-django-worker@skills-v1.49.0"` for an automatic tag install with `refs/tags/skills-v1.49.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/fc52429e6555ad75d935feee54ed264aa3e76416/skills/first-django-worker), use `"first-django-worker@fc52429e6555ad75d935feee54ed264aa3e76416"` for that exact pin or `"first-django-worker@skills-v1.48.0"` for an automatic tag install with `refs/tags/skills-v1.48.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/0b5a9e6134edd11edcfcf0a52fdc9aaefaddd4ae/skills/first-django-worker), use `"first-django-worker@0b5a9e6134edd11edcfcf0a52fdc9aaefaddd4ae"` for that exact pin or `"first-django-worker@skills-v1.47.0"` for an automatic tag install with `refs/tags/skills-v1.47.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/6175c2f24b13a33bfbbb9f87a0e81e3489532afa/skills/first-django-worker), use `"first-django-worker@6175c2f24b13a33bfbbb9f87a0e81e3489532afa"` for that exact pin or `"first-django-worker@skills-v1.46.0"` for an automatic tag install with `refs/tags/skills-v1.46.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd/skills/first-django-worker), use `"first-django-worker@4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd"` for that exact pin or `"first-django-worker@skills-v1.45.0"` for an automatic tag install with `refs/tags/skills-v1.45.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/d9a5f9c1e6ee4dae219cc45d390e6e69fcee69c2/skills/first-django-worker), use `"first-django-worker@d9a5f9c1e6ee4dae219cc45d390e6e69fcee69c2"` for that exact pin or `"first-django-worker@skills-v1.44.0"` for an automatic tag install with `refs/tags/skills-v1.44.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/87eb60ac64c47c136470b936711100a8bfb60eb0/skills/first-django-worker), use `"first-django-worker@87eb60ac64c47c136470b936711100a8bfb60eb0"` for that exact pin or `"first-django-worker@skills-v1.43.0"` for an automatic tag install with `refs/tags/skills-v1.43.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/6c74ec3aa776451068edd6de74c29592666f22a5/skills/first-django-worker), use `"first-django-worker@6c74ec3aa776451068edd6de74c29592666f22a5"` for that exact pin or `"first-django-worker@skills-v1.42.0"` for an automatic tag install with `refs/tags/skills-v1.42.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/df99dfee9984d9e5302bfd8a678ff8b420dc6e8b/skills/first-django-worker), use `"first-django-worker@df99dfee9984d9e5302bfd8a678ff8b420dc6e8b"` for that exact pin or `"first-django-worker@skills-v1.41.0"` for an automatic tag install with `refs/tags/skills-v1.41.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/4163105b1983a3e8b35299afcff48a388bc57856/skills/first-django-worker), use `"first-django-worker@4163105b1983a3e8b35299afcff48a388bc57856"` for that exact pin or `"first-django-worker@skills-v1.40.0"` for an automatic tag install with `refs/tags/skills-v1.40.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/a5c707171dc189ed91200d9091129af3f9a1a26d/skills/first-django-worker), use `"first-django-worker@a5c707171dc189ed91200d9091129af3f9a1a26d"` for that exact pin or `"first-django-worker@skills-v1.39.0"` for an automatic tag install with `refs/tags/skills-v1.39.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/3e464c449a0947c33d06506607312a859641e1cd/skills/first-django-worker), use `"first-django-worker@3e464c449a0947c33d06506607312a859641e1cd"` for that exact pin or `"first-django-worker@skills-v1.38.0"` for an automatic tag install with `refs/tags/skills-v1.38.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/7958fa363d41a3a99aecf954b680f02ebc07770e/skills/first-django-worker), use `"first-django-worker@7958fa363d41a3a99aecf954b680f02ebc07770e"` for that exact pin or `"first-django-worker@skills-v1.37.0"` for an automatic tag install with `refs/tags/skills-v1.37.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/940d8d6bbfa08bbfb5722efc3827132f880e0db3/skills/first-django-worker), use `"first-django-worker@940d8d6bbfa08bbfb5722efc3827132f880e0db3"` for that exact pin or `"first-django-worker@skills-v1.36.0"` for an automatic tag install with `refs/tags/skills-v1.36.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/f002c846c15d91204f0c83a7a0a183c9e2f27c06/skills/first-django-worker), use `"first-django-worker@f002c846c15d91204f0c83a7a0a183c9e2f27c06"` for that exact pin or `"first-django-worker@skills-v1.35.0"` for an automatic tag install with `refs/tags/skills-v1.35.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/ec9f7388ad5b97fbdb5bd1f9b4cb69041d7020ba/skills/first-django-worker), use `"first-django-worker@ec9f7388ad5b97fbdb5bd1f9b4cb69041d7020ba"` for that exact pin or `"first-django-worker@skills-v1.34.0"` for an automatic tag install with `refs/tags/skills-v1.34.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/cc412ece945e0d97b95ef4268c59c0c6e9ca9896/skills/first-django-worker), use `"first-django-worker@cc412ece945e0d97b95ef4268c59c0c6e9ca9896"` for that exact pin or `"first-django-worker@skills-v1.33.0"` for an automatic tag install with `refs/tags/skills-v1.33.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/0ed9f8dd3c554dc2d35420c3a279f4fceecbd982/skills/first-django-worker), use `"first-django-worker@0ed9f8dd3c554dc2d35420c3a279f4fceecbd982"` for that exact pin or `"first-django-worker@skills-v1.32.0"` for an automatic tag install with `refs/tags/skills-v1.32.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/99ba210e9deef9ef9806b7b00c817ae5c70b77cf/skills/first-django-worker), use `"first-django-worker@99ba210e9deef9ef9806b7b00c817ae5c70b77cf"` for that exact pin or `"first-django-worker@skills-v1.31.0"` for an automatic tag install with `refs/tags/skills-v1.31.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/fb180ff9bdf385f9ad094418c2cef8fc50155b56/skills/first-django-worker), use `"first-django-worker@fb180ff9bdf385f9ad094418c2cef8fc50155b56"` for that exact pin or `"first-django-worker@skills-v1.30.0"` for an automatic tag install with `refs/tags/skills-v1.30.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/fceb35aa7c98e2a50b927c4b143e514a0c793ff1/skills/first-django-worker), use `"first-django-worker@fceb35aa7c98e2a50b927c4b143e514a0c793ff1"` for that exact pin or `"first-django-worker@skills-v1.29.0"` for an automatic tag install with `refs/tags/skills-v1.29.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/d60d3f115d0c3ddbb2736867ce381280052f75ac/skills/first-django-worker), use `"first-django-worker@d60d3f115d0c3ddbb2736867ce381280052f75ac"` for that exact pin or `"first-django-worker@skills-v1.28.0"` for an automatic tag install with `refs/tags/skills-v1.28.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/ae46968be765a4577c1ed9eb2e9374cc815ded3f/skills/first-django-worker), use `"first-django-worker@ae46968be765a4577c1ed9eb2e9374cc815ded3f"` for that exact pin or `"first-django-worker@skills-v1.27.0"` for an automatic tag install with `refs/tags/skills-v1.27.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/fb45144eec3a28daaca860682dd626c4e725a45d/skills/first-django-worker), use `"first-django-worker@fb45144eec3a28daaca860682dd626c4e725a45d"` for that exact pin or `"first-django-worker@skills-v1.26.0"` for an automatic tag install with `refs/tags/skills-v1.26.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/63222517eca4e6791fbdef9304efe8ff0d26ed83/skills/first-django-worker), use `"first-django-worker@63222517eca4e6791fbdef9304efe8ff0d26ed83"` for that exact pin or `"first-django-worker@skills-v1.25.0"` for an automatic tag install with `refs/tags/skills-v1.25.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/1d4ca290eee96e4ee0a0c4acefd8422429becc4a/skills/first-django-worker), use `"first-django-worker@1d4ca290eee96e4ee0a0c4acefd8422429becc4a"` for that exact pin or `"first-django-worker@skills-v1.24.0"` for an automatic tag install with `refs/tags/skills-v1.24.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/a6fbdea1405ff03a424fd40a59d3da83f0041d4f/skills/first-django-worker), use `"first-django-worker@a6fbdea1405ff03a424fd40a59d3da83f0041d4f"` for that exact pin or `"first-django-worker@skills-v1.23.0"` for an automatic tag install with `refs/tags/skills-v1.23.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/a6fbdea1405ff03a424fd40a59d3da83f0041d4f/skills/first-django-worker), use `"first-django-worker@a6fbdea1405ff03a424fd40a59d3da83f0041d4f"` for that exact pin or `"first-django-worker@skills-v1.23.0"` for an automatic tag install with `refs/tags/skills-v1.23.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/2051452c2abb4de0364ffe7305ead19b773d03f9/skills/first-django-worker), use `"first-django-worker@2051452c2abb4de0364ffe7305ead19b773d03f9"` for that exact pin or `"first-django-worker@skills-v1.22.0"` for an automatic tag install with `refs/tags/skills-v1.22.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/2051452c2abb4de0364ffe7305ead19b773d03f9/skills/first-django-worker), use `"first-django-worker@2051452c2abb4de0364ffe7305ead19b773d03f9"` for that exact pin or `"first-django-worker@skills-v1.22.0"` for an automatic tag install with `refs/tags/skills-v1.22.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/e9fb9639b8a8b7717fdd76c36bb5f99cda22e191/skills/first-django-worker), use `"first-django-worker@e9fb9639b8a8b7717fdd76c36bb5f99cda22e191"` for that exact pin or `"first-django-worker@skills-v1.21.0"` for an automatic tag install with `refs/tags/skills-v1.21.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/e9fb9639b8a8b7717fdd76c36bb5f99cda22e191/skills/first-django-worker), use `"first-django-worker@e9fb9639b8a8b7717fdd76c36bb5f99cda22e191"` for that exact pin or `"first-django-worker@skills-v1.21.0"` for an automatic tag install with `refs/tags/skills-v1.21.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/0519b5bfbf3d85bc0c60209a27fa8f81e899cce5/skills/first-django-worker), use `"first-django-worker@0519b5bfbf3d85bc0c60209a27fa8f81e899cce5"` for that exact pin or `"first-django-worker@skills-v1.20.0"` for an automatic tag install with `refs/tags/skills-v1.20.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/0519b5bfbf3d85bc0c60209a27fa8f81e899cce5/skills/first-django-worker), use `"first-django-worker@0519b5bfbf3d85bc0c60209a27fa8f81e899cce5"` for that exact pin or `"first-django-worker@skills-v1.20.0"` for an automatic tag install with `refs/tags/skills-v1.20.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/177b74af27e7db37629fa8f1ee4560218b68e738/skills/first-django-worker), use `"first-django-worker@177b74af27e7db37629fa8f1ee4560218b68e738"` for that exact pin or `"first-django-worker@skills-v1.19.0"` for an automatic tag install with `refs/tags/skills-v1.19.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/177b74af27e7db37629fa8f1ee4560218b68e738/skills/first-django-worker), use `"first-django-worker@177b74af27e7db37629fa8f1ee4560218b68e738"` for that exact pin or `"first-django-worker@skills-v1.19.0"` for an automatic tag install with `refs/tags/skills-v1.19.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/8800d7122cbdd03a14dc673cb9f4a569fc12303a/skills/first-django-worker), use `"first-django-worker@8800d7122cbdd03a14dc673cb9f4a569fc12303a"` for that exact pin or `"first-django-worker@skills-v1.18.0"` for an automatic tag install with `refs/tags/skills-v1.18.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/8800d7122cbdd03a14dc673cb9f4a569fc12303a/skills/first-django-worker), use `"first-django-worker@8800d7122cbdd03a14dc673cb9f4a569fc12303a"` for that exact pin or `"first-django-worker@skills-v1.18.0"` for an automatic tag install with `refs/tags/skills-v1.18.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/bf1c6ba766ce66b83b6e32142b4db3c7a6c1696d/skills/first-django-worker), use `"first-django-worker@bf1c6ba766ce66b83b6e32142b4db3c7a6c1696d"` for that exact pin or `"first-django-worker@skills-v1.17.0"` for an automatic tag install with `refs/tags/skills-v1.17.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/bf1c6ba766ce66b83b6e32142b4db3c7a6c1696d/skills/first-django-worker), use `"first-django-worker@bf1c6ba766ce66b83b6e32142b4db3c7a6c1696d"` for that exact pin or `"first-django-worker@skills-v1.17.0"` for an automatic tag install with `refs/tags/skills-v1.17.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/79c181cd83125861446784131e7aca853a30f7d7/skills/first-django-worker), use `"first-django-worker@79c181cd83125861446784131e7aca853a30f7d7"` for that exact pin or `"first-django-worker@skills-v1.16.0"` for an automatic tag install with `refs/tags/skills-v1.16.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/79c181cd83125861446784131e7aca853a30f7d7/skills/first-django-worker), use `"first-django-worker@79c181cd83125861446784131e7aca853a30f7d7"` for that exact pin or `"first-django-worker@skills-v1.16.0"` for an automatic tag install with `refs/tags/skills-v1.16.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/e468c1d48883b3864a82cbc10b29fec8a86ce637/skills/first-django-worker), use `"first-django-worker@e468c1d48883b3864a82cbc10b29fec8a86ce637"` for that exact pin or `"first-django-worker@skills-v1.15.0"` for an automatic tag install with `refs/tags/skills-v1.15.0`.

For an older [Django guide](https://github.com/primitivesystemsdev/examples/tree/e468c1d48883b3864a82cbc10b29fec8a86ce637/skills/first-django-worker), use `"first-django-worker@e468c1d48883b3864a82cbc10b29fec8a86ce637"` for that exact pin or `"first-django-worker@skills-v1.15.0"` for an automatic tag install with `refs/tags/skills-v1.15.0`.

After the check passes, open a new session in your project and ask this.

> Show me where my Django view commits. Can a worker finish the task if I close the app? Keep the existing task backends. Show me the plan before downloading or changing anything.

[See when the view returns](../python/django_invoice/request.md) with each backend. Try a rollback, discard a reply
and read the original receipt before considering another submission.
For this separate four-request exercise, download [`django-invoice-request.zip`](https://github.com/primitivesystemsdev/examples/releases/tag/django-invoice-19f7f7f7) to run both backends without a checkout or coding assistant.

## Did the approved job start?

**Already clicked Approve in Vercel AI SDK Chat?** Skip setup. In your app, choose **Check saved request** to [read the original action](../skills/approved-job-receipt/SKILL.md#connect-an-existing-app) as its signed-in owner. For a [remote job](../skills/approved-job-receipt/SKILL.md#did-the-job-start), check the saved decision, attempt and run ID. If the outcome is unknown, stop. A second submission could cost you twice.

**In the inventory demo**, reopen the original folder and run `node inventory-chat/demo.mjs read`. Match the message ID and input. Stop on a missing or mismatched request. `approval-requested` still needs your decision. `output-denied` is final. For `output-available`, check `parts[0].output.state`. If it’s `done`, [check the saved result](../skills/approved-job-receipt/references/acceptance.md#check-the-saved-result). If it’s `queued`, skip approval. With permission and no other worker active, run `node inventory-chat/demo.mjs work` and read again.

**Starting fresh?** [Set up the inventory demo](../skills/approved-job-receipt/references/acceptance.md#start-in-a-clean-folder) with npm and Node 24.20+ on the 24.x line. [Try one local forecast](../skills/approved-job-receipt/SKILL.md#run-one-local-forecast) on a private, persistent disk. Stop for the decision before running the worker. If your app already has a queue, [check its handoff](../skills/approved-job-receipt/references/acceptance.md#check-a-separate-queue-or-hosted-provider) or [simulate a lost reply](../ai-sdk-worker/README.md#what-if-the-app-stops-after-approval) without paying for a run.

[Choose your coding agent](https://primitivesystemsdev.github.io/examples/skills/#approved-job-receipt) or [transfer the 1.68.0 ZIP](offline-skills.md#choose-one-guide). Keep [the guide](../skills/approved-job-receipt/SKILL.md) and [its checklist](../skills/approved-job-receipt/references/acceptance.md) from the same version. The demo is a separate download.

### Copy both files from a checkout

From the examples checkout that contains these instructions, set `project` to a trusted directory. This stops if the skill directory already exists.

```sh
project=../my-app
skill=approved-job-receipt
dest="$project/.agents/skills/$skill"
test -d "$project" &&
mkdir -p "$project/.agents/skills" &&
mkdir "$dest" &&
mkdir "$dest/references" &&
cp "skills/$skill/SKILL.md" "$dest/" &&
cp "skills/$skill/references/acceptance.md" "$dest/references/" &&
node examples/verify-skills.mjs --offline --approval-source "$project" codex
```

Expect `codex approved-job-receipt matches`. The check includes the contents of both files. For Claude Code, use `.claude` instead of `.agents` and `claude-code` instead of `codex`.

### Install the approval guide with GitHub CLI

Already copied the guide? Skip this install. For a fresh project, start in the examples checkout and use GitHub CLI 2.94.0 or 2.108.0. Review [the pinned guide](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/approved-job-receipt/SKILL.md) and the [separate checks](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/approved-job-receipt/references/acceptance.md) before installing.

```sh
project=../my-app
rev=c822672c80f0efeff066f9ceff031582925aac4f
skill=approved-job-receipt
gh skill preview "primitivesystemsdev/examples" "skills/$skill@$rev"
```

```sh
(
  cd "$project" &&
  gh skill install primitivesystemsdev/examples "skills/$skill" --pin "$rev" --scope project --agent codex
) &&
node examples/verify-skills.mjs --offline --gh-installed "$project" "$skill@$rev" codex
```

If the installed guide has `github-ref: refs/tags/skills-v1.68.0` with no `github-pinned` field, replace `"$skill@$rev"` in the check with `"approved-job-receipt@skills-v1.68.0"`. A GitHub CLI install includes metadata. A [ZIP copy](offline-skills.md) includes the license.

For 1.67.0 use `"approved-job-receipt@d011aa8aead8243e354d87e6e7b5112f13c87ac5"` for a pinned install or `"approved-job-receipt@skills-v1.67.0"` for an install from that release tag.

For 1.66.0 use `"approved-job-receipt@c04a04d381eefabaceac83c7e3271eceb3826db5"` for a pinned install or `"approved-job-receipt@skills-v1.66.0"` for an install from that release tag.

For 1.65.0 use `"approved-job-receipt@477a175fe79eac2cd0ccdc8f0798c83f68ae6815"` for a pinned install or `"approved-job-receipt@skills-v1.65.0"` for an install from that release tag.

For 1.64.0 use `"approved-job-receipt@463f024ddb6520c0d18bd9a12669a5294f955574"` for a pinned install or `"approved-job-receipt@skills-v1.64.0"` for an install from that release tag.

For 1.63.0 use `"approved-job-receipt@3528cab046c93267e6528d25b2e49f7101b54d13"` for a pinned install or `"approved-job-receipt@skills-v1.63.0"` for an install from that release tag.

For 1.62.0 use `"approved-job-receipt@d9ded0a0ba77cc338b1241db6f305124e98f57e8"` for a pinned install or `"approved-job-receipt@skills-v1.62.0"` for an install from that release tag.

For 1.61.0 use `"approved-job-receipt@3e40e585a299be2a6765c1b163f53e5ea1a826da"` for a pinned install or `"approved-job-receipt@skills-v1.61.0"` for an install from that release tag.

For 1.60.0 use `"approved-job-receipt@36e52e7ea4ad8879a5b1e62cfb9c34c33f01c2e2"` for a pinned install or `"approved-job-receipt@skills-v1.60.0"` for an install from that release tag.
For 1.59.0 use `"approved-job-receipt@66c57734a4958932611ff93790f4c15fbd9ab8c7"` for a pinned install or `"approved-job-receipt@skills-v1.59.0"` for an install from that release tag.

For 1.58.0 use `"approved-job-receipt@d3375a5286f49f19b29100d28a09fa6e4e60cb09"` for a pinned install or `"approved-job-receipt@skills-v1.58.0"` for an install from that release tag.

For 1.57.0 use `"approved-job-receipt@47d9889ee033aaef69d38627491bc24dd8dd6709"` for a pinned install or `"approved-job-receipt@skills-v1.57.0"` for an install from that release tag.

For 1.56.0 use `"approved-job-receipt@07dcf8139bfa14a3fd50f174980e72bed6ba1d0b"` for a pinned install or `"approved-job-receipt@skills-v1.56.0"` for an install from that release tag.

For 1.55.0 use `"approved-job-receipt@2844f9a65b415b469fcde20057f1b53e01878ded"` for a pinned install or `"approved-job-receipt@skills-v1.55.0"` for an install from that release tag.

For 1.54.0 use `"approved-job-receipt@8967ff467900ed97158f72746c2a035e652755b9"` for a pinned install or `"approved-job-receipt@skills-v1.54.0"` for an install from that release tag.

For 1.53.0 use `"approved-job-receipt@815a9e4f5939ffeb3825eea5676e4802809ea7ad"` for a pinned install or `"approved-job-receipt@skills-v1.53.0"` for an install from that release tag.

For 1.52.0 use `"approved-job-receipt@34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8"` for a pinned install or `"approved-job-receipt@skills-v1.52.0"` for an install from that release tag.

For 1.51.0 use `"approved-job-receipt@4e4f286ee66088bc152a34d321043675c6d1cff9"` for a pinned install or `"approved-job-receipt@skills-v1.51.0"` for an install from that release tag.

For 1.50.0 use `"approved-job-receipt@72c59e320719ce063c047ab6add305fd5f3c4b35"` for a pinned install or `"approved-job-receipt@skills-v1.50.0"` for an install from that release tag.

For 1.49.0 use `"approved-job-receipt@c61a24f63b6d7fa58e99e22439ad52ece924ffad"` for a pinned install or `"approved-job-receipt@skills-v1.49.0"` for an install from that release tag.

For 1.48.0 use `"approved-job-receipt@fc52429e6555ad75d935feee54ed264aa3e76416"` for a pinned install or `"approved-job-receipt@skills-v1.48.0"` for an install from that release tag.

For 1.47.0 use `"approved-job-receipt@0b5a9e6134edd11edcfcf0a52fdc9aaefaddd4ae"` for a pinned install or `"approved-job-receipt@skills-v1.47.0"` for an install from that release tag.

For 1.46.0 use `"approved-job-receipt@6175c2f24b13a33bfbbb9f87a0e81e3489532afa"` for a pinned install or `"approved-job-receipt@skills-v1.46.0"` for an install from that release tag.

For 1.45.0 use `"approved-job-receipt@4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd"` for a pinned install or `"approved-job-receipt@skills-v1.45.0"` for an install from that release tag.

For 1.44.0 use `"approved-job-receipt@d9a5f9c1e6ee4dae219cc45d390e6e69fcee69c2"` for a pinned install or `"approved-job-receipt@skills-v1.44.0"` for an install from that release tag.

For 1.43.0 use `"approved-job-receipt@87eb60ac64c47c136470b936711100a8bfb60eb0"` for a pinned install or `"approved-job-receipt@skills-v1.43.0"` for an install from that release tag.

For 1.42.0 use `"approved-job-receipt@6c74ec3aa776451068edd6de74c29592666f22a5"` for a pinned install or `"approved-job-receipt@skills-v1.42.0"` for an install from that release tag.

For 1.41.0 use `"approved-job-receipt@df99dfee9984d9e5302bfd8a678ff8b420dc6e8b"` for a pinned install or `"approved-job-receipt@skills-v1.41.0"` for an install from that release tag.

For 1.40.0 use `"approved-job-receipt@4163105b1983a3e8b35299afcff48a388bc57856"` for a pinned install or `"approved-job-receipt@skills-v1.40.0"` for an install from that release tag.

For 1.39.0 use `"approved-job-receipt@a5c707171dc189ed91200d9091129af3f9a1a26d"` for a pinned install or `"approved-job-receipt@skills-v1.39.0"` for an install from that release tag.

For 1.38.0 use `"approved-job-receipt@3e464c449a0947c33d06506607312a859641e1cd"` for a pinned install or `"approved-job-receipt@skills-v1.38.0"` for an install from that release tag.

For 1.37.0 use `"approved-job-receipt@7958fa363d41a3a99aecf954b680f02ebc07770e"` for a pinned install or `"approved-job-receipt@skills-v1.37.0"` for an install from that release tag.

For 1.36.0 use `"approved-job-receipt@940d8d6bbfa08bbfb5722efc3827132f880e0db3"` for a pinned install or `"approved-job-receipt@skills-v1.36.0"` for an install from that release tag.

For 1.35.0 use `"approved-job-receipt@f002c846c15d91204f0c83a7a0a183c9e2f27c06"` for a pinned install or `"approved-job-receipt@skills-v1.35.0"` for an install from that release tag.

For 1.34.0 use `"approved-job-receipt@ec9f7388ad5b97fbdb5bd1f9b4cb69041d7020ba"` for a pinned install or `"approved-job-receipt@skills-v1.34.0"` for an install from that release tag.

For 1.33.0 use `"approved-job-receipt@cc412ece945e0d97b95ef4268c59c0c6e9ca9896"` for a pinned install or `"approved-job-receipt@skills-v1.33.0"` for an install from that release tag.

For 1.32.0 use `"approved-job-receipt@0ed9f8dd3c554dc2d35420c3a279f4fceecbd982"` for a pinned install or `"approved-job-receipt@skills-v1.32.0"` for an install from that release tag.

For 1.31.0 use `"approved-job-receipt@99ba210e9deef9ef9806b7b00c817ae5c70b77cf"` for a pinned install or `"approved-job-receipt@skills-v1.31.0"` for an install from that release tag.

For 1.30.0 use `"approved-job-receipt@fb180ff9bdf385f9ad094418c2cef8fc50155b56"` for a pinned install or `"approved-job-receipt@skills-v1.30.0"` for an install from that release tag.

For 1.29.0 use `"approved-job-receipt@fceb35aa7c98e2a50b927c4b143e514a0c793ff1"` for a pinned install or `"approved-job-receipt@skills-v1.29.0"` for an install from that release tag.

In a fresh agent session, try asking this.

> I closed AI SDK Chat after approving a forecast. Ask before reading the original action. Check the saved message ID and input as the owner. For a remote job, check the attempt and run ID too. Tell me what you can confirm without running setup, submitting a job or starting a worker.

If the app claimed the job and lost the receipt, keep that attempt unresolved until you can reconcile it. Sending another job could charge the owner twice.

## Try a first Pydantic AI worker

For a FastAPI app, [start a calculation from chat and check it from the app](../python/INVOICE-CHAT.md). The tool has no arguments. Your app selects the invoices and asks for approval.

To let an approved forecast finish after the chat closes, [review the Pydantic AI guide](../skills/first-pydantic-ai-worker/SKILL.md). It covers reading the result from a new chat and resuming the same paused turn. If your app already has a worker, reuse its queue.

The guide is one Markdown file that helps your agent plan the change in your app. The [forecast demo](../python/CHAT.md) is a separate download with Python code you can run locally on synthetic data.

In a trusted project, preview the guide with GitHub CLI 2.94.0 or 2.108.0. Use `client=claude-code` for Claude Code or [look up your editor](#find-the-guide-in-your-editor).

```sh
rev=c822672c80f0efeff066f9ceff031582925aac4f
skill=first-pydantic-ai-worker
client=codex
gh skill preview primitivesystemsdev/examples "skills/$skill@$rev"
```

Review **Run a Pydantic AI calculation after the chat closes**. If the project already has a copy, check it before changing anything. Otherwise, install just this guide.

```sh
gh skill install primitivesystemsdev/examples "skills/$skill" --pin "$rev" --scope project --agent "$client"
gh skill list --scope project --agent "$client"
```

Check the installed file from the latest examples checkout in the same shell. Replace `../my-app` with the project path.

```sh
node examples/verify-skills.mjs --offline --gh-installed ../my-app "$skill@$rev" "$client"
```

If GitHub CLI chose `refs/tags/skills-v1.68.0` automatically and the file has no `github-pinned` field, use `"first-pydantic-ai-worker@skills-v1.68.0"` in place of `"$skill@$rev"`. [For a plain copy](#choose-the-check-for-your-copy), use `--pydantic-source`.

For 1.67.0 use `"first-pydantic-ai-worker@d011aa8aead8243e354d87e6e7b5112f13c87ac5"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.67.0"` for the tag.

For 1.66.0 use `"first-pydantic-ai-worker@c04a04d381eefabaceac83c7e3271eceb3826db5"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.66.0"` for the tag.

For 1.65.0 use `"first-pydantic-ai-worker@477a175fe79eac2cd0ccdc8f0798c83f68ae6815"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.65.0"` for the tag.

For 1.64.0 use `"first-pydantic-ai-worker@463f024ddb6520c0d18bd9a12669a5294f955574"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.64.0"` for the tag.

For 1.63.0 use `"first-pydantic-ai-worker@3528cab046c93267e6528d25b2e49f7101b54d13"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.63.0"` for the tag.

For 1.62.0 use `"first-pydantic-ai-worker@d9ded0a0ba77cc338b1241db6f305124e98f57e8"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.62.0"` for the tag.

For 1.61.0 use `"first-pydantic-ai-worker@3e40e585a299be2a6765c1b163f53e5ea1a826da"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.61.0"` for the tag.

For 1.60.0 use `"first-pydantic-ai-worker@36e52e7ea4ad8879a5b1e62cfb9c34c33f01c2e2"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.60.0"` for the tag.
For 1.59.0 use `"first-pydantic-ai-worker@66c57734a4958932611ff93790f4c15fbd9ab8c7"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.59.0"` for the tag.

For 1.58.0 use `"first-pydantic-ai-worker@d3375a5286f49f19b29100d28a09fa6e4e60cb09"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.58.0"` for the tag.

For 1.57.0 use `"first-pydantic-ai-worker@47d9889ee033aaef69d38627491bc24dd8dd6709"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.57.0"` for the tag.

For 1.56.0 use `"first-pydantic-ai-worker@07dcf8139bfa14a3fd50f174980e72bed6ba1d0b"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.56.0"` for the tag.

For 1.55.0 use `"first-pydantic-ai-worker@2844f9a65b415b469fcde20057f1b53e01878ded"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.55.0"` for the tag.

For 1.54.0 use `"first-pydantic-ai-worker@8967ff467900ed97158f72746c2a035e652755b9"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.54.0"` for the tag.

For 1.53.0 use `"first-pydantic-ai-worker@815a9e4f5939ffeb3825eea5676e4802809ea7ad"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.53.0"` for the tag.

For 1.52.0 use `"first-pydantic-ai-worker@34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.52.0"` for the tag.

For 1.51.0 use `"first-pydantic-ai-worker@4e4f286ee66088bc152a34d321043675c6d1cff9"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.51.0"` for the tag.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/72c59e320719ce063c047ab6add305fd5f3c4b35/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@72c59e320719ce063c047ab6add305fd5f3c4b35"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.50.0"` for the automatic tag `refs/tags/skills-v1.50.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/c61a24f63b6d7fa58e99e22439ad52ece924ffad/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@c61a24f63b6d7fa58e99e22439ad52ece924ffad"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.49.0"` for the automatic tag `refs/tags/skills-v1.49.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/fc52429e6555ad75d935feee54ed264aa3e76416/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@fc52429e6555ad75d935feee54ed264aa3e76416"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.48.0"` for the automatic tag `refs/tags/skills-v1.48.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/0b5a9e6134edd11edcfcf0a52fdc9aaefaddd4ae/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@0b5a9e6134edd11edcfcf0a52fdc9aaefaddd4ae"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.47.0"` for the automatic tag `refs/tags/skills-v1.47.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/6175c2f24b13a33bfbbb9f87a0e81e3489532afa/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@6175c2f24b13a33bfbbb9f87a0e81e3489532afa"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.46.0"` for the automatic tag `refs/tags/skills-v1.46.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.45.0"` for the automatic tag `refs/tags/skills-v1.45.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/d9a5f9c1e6ee4dae219cc45d390e6e69fcee69c2/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@d9a5f9c1e6ee4dae219cc45d390e6e69fcee69c2"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.44.0"` for the automatic tag `refs/tags/skills-v1.44.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/87eb60ac64c47c136470b936711100a8bfb60eb0/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@87eb60ac64c47c136470b936711100a8bfb60eb0"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.43.0"` for the automatic tag `refs/tags/skills-v1.43.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/6c74ec3aa776451068edd6de74c29592666f22a5/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@6c74ec3aa776451068edd6de74c29592666f22a5"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.42.0"` for the automatic tag `refs/tags/skills-v1.42.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/df99dfee9984d9e5302bfd8a678ff8b420dc6e8b/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@df99dfee9984d9e5302bfd8a678ff8b420dc6e8b"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.41.0"` for the automatic tag `refs/tags/skills-v1.41.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/4163105b1983a3e8b35299afcff48a388bc57856/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@4163105b1983a3e8b35299afcff48a388bc57856"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.40.0"` for the automatic tag `refs/tags/skills-v1.40.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/a5c707171dc189ed91200d9091129af3f9a1a26d/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@a5c707171dc189ed91200d9091129af3f9a1a26d"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.39.0"` for the automatic tag `refs/tags/skills-v1.39.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/3e464c449a0947c33d06506607312a859641e1cd/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@3e464c449a0947c33d06506607312a859641e1cd"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.38.0"` for the automatic tag `refs/tags/skills-v1.38.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/7958fa363d41a3a99aecf954b680f02ebc07770e/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@7958fa363d41a3a99aecf954b680f02ebc07770e"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.37.0"` for the automatic tag `refs/tags/skills-v1.37.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/940d8d6bbfa08bbfb5722efc3827132f880e0db3/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@940d8d6bbfa08bbfb5722efc3827132f880e0db3"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.36.0"` for the automatic tag `refs/tags/skills-v1.36.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/f002c846c15d91204f0c83a7a0a183c9e2f27c06/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@f002c846c15d91204f0c83a7a0a183c9e2f27c06"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.35.0"` for the automatic tag `refs/tags/skills-v1.35.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/ec9f7388ad5b97fbdb5bd1f9b4cb69041d7020ba/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@ec9f7388ad5b97fbdb5bd1f9b4cb69041d7020ba"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.34.0"` for the automatic tag `refs/tags/skills-v1.34.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/cc412ece945e0d97b95ef4268c59c0c6e9ca9896/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@cc412ece945e0d97b95ef4268c59c0c6e9ca9896"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.33.0"` for the automatic tag `refs/tags/skills-v1.33.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/0ed9f8dd3c554dc2d35420c3a279f4fceecbd982/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@0ed9f8dd3c554dc2d35420c3a279f4fceecbd982"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.32.0"` for the automatic tag `refs/tags/skills-v1.32.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/99ba210e9deef9ef9806b7b00c817ae5c70b77cf/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@99ba210e9deef9ef9806b7b00c817ae5c70b77cf"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.31.0"` for the automatic tag `refs/tags/skills-v1.31.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/fb180ff9bdf385f9ad094418c2cef8fc50155b56/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@fb180ff9bdf385f9ad094418c2cef8fc50155b56"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.30.0"` for the automatic tag `refs/tags/skills-v1.30.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/fceb35aa7c98e2a50b927c4b143e514a0c793ff1/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@fceb35aa7c98e2a50b927c4b143e514a0c793ff1"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.29.0"` for the automatic tag `refs/tags/skills-v1.29.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/d60d3f115d0c3ddbb2736867ce381280052f75ac/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@d60d3f115d0c3ddbb2736867ce381280052f75ac"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.28.0"` for the automatic tag `refs/tags/skills-v1.28.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/ae46968be765a4577c1ed9eb2e9374cc815ded3f/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@ae46968be765a4577c1ed9eb2e9374cc815ded3f"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.27.0"` for the automatic tag `refs/tags/skills-v1.27.0`.

For an older [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/fb45144eec3a28daaca860682dd626c4e725a45d/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@fb45144eec3a28daaca860682dd626c4e725a45d"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.26.0"` for the automatic tag `refs/tags/skills-v1.26.0`.

For the original [Pydantic AI guide](https://github.com/primitivesystemsdev/examples/tree/63222517eca4e6791fbdef9304efe8ff0d26ed83/skills/first-pydantic-ai-worker), use `"first-pydantic-ai-worker@63222517eca4e6791fbdef9304efe8ff0d26ed83"` for the exact pin or `"first-pydantic-ai-worker@skills-v1.25.0"` for the automatic tag `refs/tags/skills-v1.25.0`.

After the check passes, open a new session in your project and ask this.

> A buyer approves a forecast and closes the chat. Show me where our app saves that approval and how a new chat can read the result. Reuse our queue if we have one. Show me the plan before downloading or changing anything.

## Try a first FastAPI worker

**Already submitted a report?** As the signed-in owner, [check the original URL](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#recover-the-postgresql-report). Match the ID, revision and input digest. If the reply went missing, another POST could start work you already saved.

**Testing your own FastAPI function?** If you have `trial.started` or `trial.json`, [check the saved trial](../python/first_worker/README.md#check-the-saved-sales-trial) and stop. For a fresh [17 + 23 trial](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-fastapi-worker/SKILL.md#generate-the-router-from-a-wheel), use [the local setup](offline-skills.md#try-a-fastapi-calculation-locally). It needs no shared disk or running API.

**Choosing a worker count?** [Replay six reports offline](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-fastapi-worker/SKILL.md#how-many-workers-do-i-need). Two workers miss the 60-second deadline by two seconds. Three finish on time.

**Exporting a day of readings?** [Try the PostgreSQL CSV sample](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-fastapi-worker/SKILL.md#run-the-sample). Interrupt the download, change a reading and resume from the saved export.

**Lost the March CSV save reply?** In the [editable starter](../skills/first-fastapi-worker/SKILL.md#start-an-editable-app), restore the original `REPORT_DB` and run `uv run --locked --group demo python -B demo.py receipt march`. Expect `succeeded` with `{"minimumInvoices": 2}`. If it matches and `demo.py --help` lists `--check-csv FILE`, ask before adding that flag to the receipt command with the original path. Never overwrite the file.

**Do your API and worker run on different machines?** [Set up a PostgreSQL example](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#use-postgresql-without-a-shared-disk) with `gh fastapi-worker init-postgres` in v1.6.1. The app records the approved invoice amounts before it sends a 202. For a report that needs current orders when the worker starts, [try the Node.js example](../examples/postgres-worker/README.md).

[Install v1.12.0](../skills/first-fastapi-worker/SKILL.md#check-the-extension) for a new setup, or keep a verified older extension. Try the Python worker offline with `gh fastapi-worker demo`. The caller can exit as soon as it saves the job. The worker matches invoices of 50 and 75 cents to a payment of 125 cents. With extension v1.2.0 through v1.7.1, [start the worker before the first request](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/6f191e4610bb060353eecd8ae3aa384805eccc94/README.md#try-it-in-two-terminals) and check the saved answer in a second terminal. In v1.4.0 through v1.7.1, [`gh fastapi-worker recover`](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/6f191e4610bb060353eecd8ae3aa384805eccc94/README.md#recover-one-report-after-a-lost-202) creates a fresh trial. Two customers send identical requests. Only the report with the lost reply should finish. In a v1.5.0 through v1.7.1 terminal sample, an operator can [read one saved invoice](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/6f191e4610bb060353eecd8ae3aa384805eccc94/README.md#read-the-sample-receipt) in the original folder without picking up the next job. Use the router below when you want to call it over HTTP.

If you are choosing between `BackgroundTasks` and a worker, [stop the app after 202](../skills/first-fastapi-worker/SKILL.md#compare-backgroundtasks-locally). For a download that has to survive the restart, [build a PDF of the match result](../skills/first-fastapi-worker/SKILL.md#build-an-invoice-pdf).

Starting the worker before your first request? [Run the FastAPI starter](../skills/first-fastapi-worker/SKILL.md#start-an-editable-app). Give it an empty queue and choose a single pickup if you only want to try one payment. The worker can take approved work for any owner in that queue.

[Open the FastAPI worker skill](../skills/first-fastapi-worker/SKILL.md) to test a calculation after the API stops. Choose one path.

- Starting from scratch? [Run an editable app](../skills/first-fastapi-worker/SKILL.md#start-an-editable-app). Drop a reply, restart and check the result.
- Using the [Full Stack FastAPI Template](../skills/first-fastapi-worker/SKILL.md#use-the-full-stack-fastapi-template)? Keep its sign-in and test the same report ID with two users.
- [Add a worker to an app with its own sign-in](../skills/first-fastapi-worker/SKILL.md#add-a-worker-to-an-existing-fastapi-app). With wheel 0.0.15 or extension v1.12.0, [test the router](../skills/first-fastapi-worker/SKILL.md#test-the-router). Both owners request `may`. Owner 7 gets 40 and owner 8 stays pending. Authenticate every request and [finish only the approved report](../skills/first-fastapi-worker/SKILL.md#finish-one-approved-report). Keep pending work with its original calculation.
- Need a CSV after a restart? [Test the invoice download](../skills/first-fastapi-worker/SKILL.md#download-an-invoice-csv) in a fresh folder. Two owners request `march`. The first gets `125,yes,2` while the second waits. For an existing queue, keep its original worker and check the saved request first.
- Already store approved invoices? [Keep your handlers](../python/first_worker/README.md#already-have-the-approved-invoices-on-your-server). Commit the payment request before sending the batch to the worker.
- [Run your own function over HTTP](../skills/first-fastapi-worker/SKILL.md#run-your-own-function) with wheel 0.0.12 in a fresh folder. If first startup stopped midway, keep the original folder and stop even if the receipt says `ready`.
- Running [one Python batch](../python/first_worker/README.md#run-your-own-function)? If `prepare` stopped midway, [check the original receipt](../skills/first-fastapi-worker/SKILL.md#recover-a-batch-reply) and stop. A saved revision can exist without a queue.
- Use the stock forecast.

Keep SQLite on one machine with persistent local storage. For separate hosts, use the PostgreSQL example above.

If your team already uses uv, [share the worker in a dependency group](../python/first_worker/uv-project.md). The example keeps its SQLite database outside the app and runs in a separate environment.

For an [editable app](../python/first_worker/README.md#create-an-editable-project), choose uvx for a one-off copy or [Copier](../python/first_worker/README.md#keep-local-edits-with-copier) to merge later template changes into a project.

In a trusted project, preview the skill using GitHub CLI 2.94.0 or 2.108.0. Set `client` to `codex`, `github-copilot`, `cursor`, `opencode`, [`amp`](#check-which-worker-guide-amp-sees), `claude-code`, [`kiro-cli`](#use-a-worker-in-kiro-cli) or the [value for your editor](#find-the-guide-in-your-editor).

```sh
rev=c822672c80f0efeff066f9ceff031582925aac4f
skill=first-fastapi-worker
client=codex
gh skill preview primitivesystemsdev/examples "skills/$skill@$rev"
```

Review **Finish a FastAPI calculation after the server stops**. If the project has no copy, install the guide once. Claude Code uses `.claude/skills/` and Kiro CLI uses `.kiro/skills/`. Check the path for your editor before adding another copy. The install copies the guide without starting a server or installing Python packages.

```sh
gh skill install primitivesystemsdev/examples "skills/$skill" --pin "$rev" --scope project --agent "$client"
gh skill list --scope project --agent "$client"
```

To verify the whole file, including GitHub's metadata, keep the same shell and switch to the latest examples checkout. Replace `../my-app` with the path to your project.

```sh
node examples/verify-skills.mjs --offline --gh-installed ../my-app "$skill@$rev" "$client"
```

If you installed without `--pin` and the file has no `github-pinned` field, replace `"$skill@$rev"` in the check above with the selector for its `github-ref`.

| `github-ref` | Selector |
| --- | --- |
| `refs/tags/skills-v1.68.0` | `"first-fastapi-worker@skills-v1.68.0"` |
| `refs/tags/skills-v1.67.0` | `"first-fastapi-worker@skills-v1.67.0"` |
| `refs/tags/skills-v1.66.0` | `"first-fastapi-worker@skills-v1.66.0"` |
| `refs/tags/skills-v1.65.0` | `"first-fastapi-worker@skills-v1.65.0"` |
| `refs/tags/skills-v1.64.0` | `"first-fastapi-worker@skills-v1.64.0"` |
| `refs/tags/skills-v1.63.0` | `"first-fastapi-worker@skills-v1.63.0"` |
| `refs/tags/skills-v1.62.0` | `"first-fastapi-worker@skills-v1.62.0"` |
| `refs/tags/skills-v1.61.0` | `"first-fastapi-worker@skills-v1.61.0"` |
| `refs/tags/skills-v1.60.0` | `"first-fastapi-worker@skills-v1.60.0"` |
| `refs/tags/skills-v1.59.0` | `"first-fastapi-worker@skills-v1.59.0"` |
| `refs/tags/skills-v1.58.0` | `"first-fastapi-worker@skills-v1.58.0"` |
| `refs/tags/skills-v1.57.0` | `"first-fastapi-worker@skills-v1.57.0"` |
| `refs/tags/skills-v1.56.0` | `"first-fastapi-worker@skills-v1.56.0"` |
| `refs/tags/skills-v1.55.0` | `"first-fastapi-worker@skills-v1.55.0"` |
| `refs/tags/skills-v1.54.0` | `"first-fastapi-worker@skills-v1.54.0"` |
| `refs/tags/skills-v1.53.0` | `"first-fastapi-worker@skills-v1.53.0"` |
| `refs/tags/skills-v1.52.0` | `"first-fastapi-worker@skills-v1.52.0"` |
| `refs/tags/skills-v1.51.0` | `"first-fastapi-worker@skills-v1.51.0"` |
| `refs/tags/skills-v1.50.0` | `"first-fastapi-worker@skills-v1.50.0"` |
| `refs/tags/skills-v1.49.0` | `"first-fastapi-worker@skills-v1.49.0"` |
| `refs/tags/skills-v1.48.0` | `"first-fastapi-worker@skills-v1.48.0"` |
| `refs/tags/skills-v1.47.0` | `"first-fastapi-worker@skills-v1.47.0"` |
| `refs/tags/skills-v1.46.0` | `"first-fastapi-worker@skills-v1.46.0"` |
| `refs/tags/skills-v1.45.0` | `"first-fastapi-worker@skills-v1.45.0"` |
| `refs/tags/skills-v1.44.0` | `"first-fastapi-worker@skills-v1.44.0"` |
| `refs/tags/skills-v1.43.0` | `"first-fastapi-worker@skills-v1.43.0"` |
| `refs/tags/skills-v1.42.0` | `"first-fastapi-worker@skills-v1.42.0"` |
| `refs/tags/skills-v1.41.0` | `"first-fastapi-worker@skills-v1.41.0"` |
| `refs/tags/skills-v1.40.0` | `"first-fastapi-worker@skills-v1.40.0"` |
| `refs/tags/skills-v1.39.0` | `"first-fastapi-worker@skills-v1.39.0"` |
| `refs/tags/skills-v1.38.0` | `"first-fastapi-worker@skills-v1.38.0"` |
| `refs/tags/skills-v1.37.0` | `"first-fastapi-worker@skills-v1.37.0"` |
| `refs/tags/skills-v1.36.0` | `"first-fastapi-worker@skills-v1.36.0"` |
| `refs/tags/skills-v1.35.0` | `"first-fastapi-worker@skills-v1.35.0"` |
| `refs/tags/skills-v1.34.0` | `"first-fastapi-worker@skills-v1.34.0"` |
| `refs/tags/skills-v1.33.0` | `"first-fastapi-worker@skills-v1.33.0"` |
| `refs/tags/skills-v1.32.0` | `"first-fastapi-worker@skills-v1.32.0"` |
| `refs/tags/skills-v1.31.0` | `"first-fastapi-worker@skills-v1.31.0"` |
| `refs/tags/skills-v1.30.0` | `"first-fastapi-worker@skills-v1.30.0"` |
| `refs/tags/skills-v1.29.0` | `"first-fastapi-worker@skills-v1.29.0"` |
| `refs/tags/skills-v1.28.0` | `"first-fastapi-worker@skills-v1.28.0"` |
| `refs/tags/skills-v1.27.0` | `"first-fastapi-worker@skills-v1.27.0"` |
| `refs/tags/skills-v1.26.0` | `"first-fastapi-worker@skills-v1.26.0"` |
| `refs/tags/skills-v1.25.0` | `"first-fastapi-worker@skills-v1.25.0"` |
| `refs/tags/skills-v1.24.0` | `"first-fastapi-worker@skills-v1.24.0"` |
| `refs/tags/skills-v1.23.0` | `"first-fastapi-worker@skills-v1.23.0"` |
| `refs/tags/skills-v1.22.0` | `"first-fastapi-worker@skills-v1.22.0"` |
| `refs/tags/skills-v1.21.0` | `"first-fastapi-worker@skills-v1.21.0"` |
| `refs/tags/skills-v1.20.0` | `"first-fastapi-worker@skills-v1.20.0"` |
| `refs/tags/skills-v1.19.0` | `"first-fastapi-worker@skills-v1.19.0"` |
| `refs/tags/skills-v1.18.0` | `"first-fastapi-worker@skills-v1.18.0"` |
| `refs/tags/skills-v1.17.0` | `"first-fastapi-worker@skills-v1.17.0"` |
| `refs/tags/skills-v1.16.0` | `"first-fastapi-worker@skills-v1.16.0"` |
| `refs/tags/skills-v1.15.0` | `"first-fastapi-worker@skills-v1.15.0"` |
| `refs/tags/skills-v1.14.0` | `"first-fastapi-worker@skills-v1.14.0"` |
| `refs/tags/skills-v1.13.0` | `"first-fastapi-worker@skills-v1.13.0"` |
| `refs/tags/skills-v1.12.0` | `"first-fastapi-worker@skills-v1.12.0"` |
| `refs/tags/skills-v1.11.0` | `"first-fastapi-worker@skills-v1.11.0"` |
| `refs/tags/skills-v1.10.0` | `"first-fastapi-worker@skills-v1.10.0"` |

For a previous install, keep `rev` set to its original full commit. Open the relevant revision below to review it. For a pending request, keep the project that created it. [Check how the calculation is saved](../python/first_worker/PROJECT.md#if-the-calculation-changes) before upgrading.

| Earlier FastAPI guide | Commit |
| --- | --- |
| Pinned guide for `skills-v1.67.0` | [`d011aa8a`](https://github.com/primitivesystemsdev/examples/tree/d011aa8aead8243e354d87e6e7b5112f13c87ac5/skills/first-fastapi-worker) · `"first-fastapi-worker@d011aa8aead8243e354d87e6e7b5112f13c87ac5"` |
| Pinned guide for `skills-v1.66.0` | [`c04a04d3`](https://github.com/primitivesystemsdev/examples/tree/c04a04d381eefabaceac83c7e3271eceb3826db5/skills/first-fastapi-worker) · `"first-fastapi-worker@c04a04d381eefabaceac83c7e3271eceb3826db5"` |
| Pinned guide for `skills-v1.65.0` | [`477a175f`](https://github.com/primitivesystemsdev/examples/tree/477a175fe79eac2cd0ccdc8f0798c83f68ae6815/skills/first-fastapi-worker) · `"first-fastapi-worker@477a175fe79eac2cd0ccdc8f0798c83f68ae6815"` |
| Pinned guide for `skills-v1.64.0` | [`463f024d`](https://github.com/primitivesystemsdev/examples/tree/463f024ddb6520c0d18bd9a12669a5294f955574/skills/first-fastapi-worker) · `"first-fastapi-worker@463f024ddb6520c0d18bd9a12669a5294f955574"` |
| Pinned guide for `skills-v1.63.0` | [`3528cab0`](https://github.com/primitivesystemsdev/examples/tree/3528cab046c93267e6528d25b2e49f7101b54d13/skills/first-fastapi-worker) · `"first-fastapi-worker@3528cab046c93267e6528d25b2e49f7101b54d13"` |
| Pinned guide for `skills-v1.62.0` | [`d9ded0a0`](https://github.com/primitivesystemsdev/examples/tree/d9ded0a0ba77cc338b1241db6f305124e98f57e8/skills/first-fastapi-worker) · `"first-fastapi-worker@d9ded0a0ba77cc338b1241db6f305124e98f57e8"` |
| Pinned guide for `skills-v1.61.0` | [`3e40e585`](https://github.com/primitivesystemsdev/examples/tree/3e40e585a299be2a6765c1b163f53e5ea1a826da/skills/first-fastapi-worker) · `"first-fastapi-worker@3e40e585a299be2a6765c1b163f53e5ea1a826da"` |
| Pinned guide for `skills-v1.60.0` | [`36e52e7e`](https://github.com/primitivesystemsdev/examples/tree/36e52e7ea4ad8879a5b1e62cfb9c34c33f01c2e2/skills/first-fastapi-worker) · `"first-fastapi-worker@36e52e7ea4ad8879a5b1e62cfb9c34c33f01c2e2"` |
| Pinned guide for `skills-v1.59.0` | [`66c57734`](https://github.com/primitivesystemsdev/examples/tree/66c57734a4958932611ff93790f4c15fbd9ab8c7/skills/first-fastapi-worker) · `"first-fastapi-worker@66c57734a4958932611ff93790f4c15fbd9ab8c7"` |
| Pinned guide for `skills-v1.58.0` | [`d3375a52`](https://github.com/primitivesystemsdev/examples/tree/d3375a5286f49f19b29100d28a09fa6e4e60cb09/skills/first-fastapi-worker) · `"first-fastapi-worker@d3375a5286f49f19b29100d28a09fa6e4e60cb09"` |
| Pinned guide for `skills-v1.57.0` | [`47d9889e`](https://github.com/primitivesystemsdev/examples/tree/47d9889ee033aaef69d38627491bc24dd8dd6709/skills/first-fastapi-worker) · `"first-fastapi-worker@47d9889ee033aaef69d38627491bc24dd8dd6709"` |
| Pinned guide for `skills-v1.56.0` | [`07dcf813`](https://github.com/primitivesystemsdev/examples/tree/07dcf8139bfa14a3fd50f174980e72bed6ba1d0b/skills/first-fastapi-worker) · `"first-fastapi-worker@07dcf8139bfa14a3fd50f174980e72bed6ba1d0b"` |
| Pinned guide for `skills-v1.55.0` | [`2844f9a6`](https://github.com/primitivesystemsdev/examples/tree/2844f9a65b415b469fcde20057f1b53e01878ded/skills/first-fastapi-worker) · `"first-fastapi-worker@2844f9a65b415b469fcde20057f1b53e01878ded"` |
| Pinned guide for `skills-v1.54.0` | [`8967ff46`](https://github.com/primitivesystemsdev/examples/tree/8967ff467900ed97158f72746c2a035e652755b9/skills/first-fastapi-worker) · `"first-fastapi-worker@8967ff467900ed97158f72746c2a035e652755b9"` |
| Pinned guide for `skills-v1.53.0` | [`815a9e4f`](https://github.com/primitivesystemsdev/examples/tree/815a9e4f5939ffeb3825eea5676e4802809ea7ad/skills/first-fastapi-worker) · `"first-fastapi-worker@815a9e4f5939ffeb3825eea5676e4802809ea7ad"` |
| Pinned guide for `skills-v1.52.0` | [`34aaa281`](https://github.com/primitivesystemsdev/examples/tree/34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8/skills/first-fastapi-worker) · `"first-fastapi-worker@34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8"` |
| Pinned guide for `skills-v1.51.0` | [`4e4f286e`](https://github.com/primitivesystemsdev/examples/tree/4e4f286ee66088bc152a34d321043675c6d1cff9/skills/first-fastapi-worker) · `"first-fastapi-worker@4e4f286ee66088bc152a34d321043675c6d1cff9"` |
| Pinned guide for `skills-v1.50.0` | [`72c59e32`](https://github.com/primitivesystemsdev/examples/tree/72c59e320719ce063c047ab6add305fd5f3c4b35/skills/first-fastapi-worker) · `"first-fastapi-worker@72c59e320719ce063c047ab6add305fd5f3c4b35"` |
| Pinned guide for `skills-v1.49.0` | [`c61a24f6`](https://github.com/primitivesystemsdev/examples/tree/c61a24f63b6d7fa58e99e22439ad52ece924ffad/skills/first-fastapi-worker) · `"first-fastapi-worker@c61a24f63b6d7fa58e99e22439ad52ece924ffad"` |
| Pinned guide for `skills-v1.48.0` | [`fc52429e`](https://github.com/primitivesystemsdev/examples/tree/fc52429e6555ad75d935feee54ed264aa3e76416/skills/first-fastapi-worker) · `"first-fastapi-worker@fc52429e6555ad75d935feee54ed264aa3e76416"` |
| Pinned guide for `skills-v1.47.0` | [`0b5a9e61`](https://github.com/primitivesystemsdev/examples/tree/0b5a9e6134edd11edcfcf0a52fdc9aaefaddd4ae/skills/first-fastapi-worker) · `"first-fastapi-worker@0b5a9e6134edd11edcfcf0a52fdc9aaefaddd4ae"` |
| Pinned guide for `skills-v1.46.0` | [`6175c2f2`](https://github.com/primitivesystemsdev/examples/tree/6175c2f24b13a33bfbbb9f87a0e81e3489532afa/skills/first-fastapi-worker) · `"first-fastapi-worker@6175c2f24b13a33bfbbb9f87a0e81e3489532afa"` |
| Pinned guide for `skills-v1.45.0` | [`4b92c2ce`](https://github.com/primitivesystemsdev/examples/tree/4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd/skills/first-fastapi-worker) · `"first-fastapi-worker@4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd"` |
| Pinned guide for `skills-v1.44.0` | [`d9a5f9c1`](https://github.com/primitivesystemsdev/examples/tree/d9a5f9c1e6ee4dae219cc45d390e6e69fcee69c2/skills/first-fastapi-worker) · `"first-fastapi-worker@d9a5f9c1e6ee4dae219cc45d390e6e69fcee69c2"` |
| Pinned guide for `skills-v1.43.0` | [`87eb60ac`](https://github.com/primitivesystemsdev/examples/tree/87eb60ac64c47c136470b936711100a8bfb60eb0/skills/first-fastapi-worker) · `"first-fastapi-worker@87eb60ac64c47c136470b936711100a8bfb60eb0"` |
| Pinned guide for `skills-v1.42.0` | [`6c74ec3a`](https://github.com/primitivesystemsdev/examples/tree/6c74ec3aa776451068edd6de74c29592666f22a5/skills/first-fastapi-worker) · `"first-fastapi-worker@6c74ec3aa776451068edd6de74c29592666f22a5"` |
| Pinned guide for `skills-v1.41.0` | [`df99dfee`](https://github.com/primitivesystemsdev/examples/tree/df99dfee9984d9e5302bfd8a678ff8b420dc6e8b/skills/first-fastapi-worker) · `"first-fastapi-worker@df99dfee9984d9e5302bfd8a678ff8b420dc6e8b"` |
| Pinned guide for `skills-v1.40.0` | [`4163105b`](https://github.com/primitivesystemsdev/examples/tree/4163105b1983a3e8b35299afcff48a388bc57856/skills/first-fastapi-worker) · `"first-fastapi-worker@4163105b1983a3e8b35299afcff48a388bc57856"` |
| Pinned guide for `skills-v1.39.0` | [`a5c70717`](https://github.com/primitivesystemsdev/examples/tree/a5c707171dc189ed91200d9091129af3f9a1a26d/skills/first-fastapi-worker) · `"first-fastapi-worker@a5c707171dc189ed91200d9091129af3f9a1a26d"` |
| Pinned guide for `skills-v1.38.0` | [`3e464c44`](https://github.com/primitivesystemsdev/examples/tree/3e464c449a0947c33d06506607312a859641e1cd/skills/first-fastapi-worker) · `"first-fastapi-worker@3e464c449a0947c33d06506607312a859641e1cd"` |
| Pinned guide for `skills-v1.37.0` | [`7958fa36`](https://github.com/primitivesystemsdev/examples/tree/7958fa363d41a3a99aecf954b680f02ebc07770e/skills/first-fastapi-worker) · `"first-fastapi-worker@7958fa363d41a3a99aecf954b680f02ebc07770e"` |
| Pinned guide for `skills-v1.36.0` | [`940d8d6b`](https://github.com/primitivesystemsdev/examples/tree/940d8d6bbfa08bbfb5722efc3827132f880e0db3/skills/first-fastapi-worker) · `"first-fastapi-worker@940d8d6bbfa08bbfb5722efc3827132f880e0db3"` |
| Pinned guide for `skills-v1.35.0` | [`f002c846`](https://github.com/primitivesystemsdev/examples/tree/f002c846c15d91204f0c83a7a0a183c9e2f27c06/skills/first-fastapi-worker) · `"first-fastapi-worker@f002c846c15d91204f0c83a7a0a183c9e2f27c06"` |
| Pinned guide for `skills-v1.34.0` | [`ec9f7388`](https://github.com/primitivesystemsdev/examples/tree/ec9f7388ad5b97fbdb5bd1f9b4cb69041d7020ba/skills/first-fastapi-worker) · `"first-fastapi-worker@ec9f7388ad5b97fbdb5bd1f9b4cb69041d7020ba"` |
| Pinned guide for `skills-v1.33.0` | [`cc412ece`](https://github.com/primitivesystemsdev/examples/tree/cc412ece945e0d97b95ef4268c59c0c6e9ca9896/skills/first-fastapi-worker) · `"first-fastapi-worker@cc412ece945e0d97b95ef4268c59c0c6e9ca9896"` |
| Pinned guide for `skills-v1.32.0` | [`0ed9f8dd`](https://github.com/primitivesystemsdev/examples/tree/0ed9f8dd3c554dc2d35420c3a279f4fceecbd982/skills/first-fastapi-worker) · `"first-fastapi-worker@0ed9f8dd3c554dc2d35420c3a279f4fceecbd982"` |
| Pinned guide for `skills-v1.31.0` | [`99ba210e`](https://github.com/primitivesystemsdev/examples/tree/99ba210e9deef9ef9806b7b00c817ae5c70b77cf/skills/first-fastapi-worker) · `"first-fastapi-worker@99ba210e9deef9ef9806b7b00c817ae5c70b77cf"` |
| Pinned guide for `skills-v1.30.0` | [`fb180ff9`](https://github.com/primitivesystemsdev/examples/tree/fb180ff9bdf385f9ad094418c2cef8fc50155b56/skills/first-fastapi-worker) · `"first-fastapi-worker@fb180ff9bdf385f9ad094418c2cef8fc50155b56"` |
| Pinned guide for `skills-v1.29.0` | [`fceb35aa`](https://github.com/primitivesystemsdev/examples/tree/fceb35aa7c98e2a50b927c4b143e514a0c793ff1/skills/first-fastapi-worker) · `"first-fastapi-worker@fceb35aa7c98e2a50b927c4b143e514a0c793ff1"` |
| Pinned guide for `skills-v1.28.0` | [`d60d3f11`](https://github.com/primitivesystemsdev/examples/tree/d60d3f115d0c3ddbb2736867ce381280052f75ac/skills/first-fastapi-worker) · `"first-fastapi-worker@d60d3f115d0c3ddbb2736867ce381280052f75ac"` |
| Pinned guide for `skills-v1.27.0` | [`ae46968b`](https://github.com/primitivesystemsdev/examples/tree/ae46968be765a4577c1ed9eb2e9374cc815ded3f/skills/first-fastapi-worker) · `"first-fastapi-worker@ae46968be765a4577c1ed9eb2e9374cc815ded3f"` |
| Pinned guide for `skills-v1.26.0` | [`fb45144e`](https://github.com/primitivesystemsdev/examples/tree/fb45144eec3a28daaca860682dd626c4e725a45d/skills/first-fastapi-worker) · `"first-fastapi-worker@fb45144eec3a28daaca860682dd626c4e725a45d"` |
| Pinned guide for `skills-v1.25.0` | [`63222517`](https://github.com/primitivesystemsdev/examples/tree/63222517eca4e6791fbdef9304efe8ff0d26ed83/skills/first-fastapi-worker) · `"first-fastapi-worker@63222517eca4e6791fbdef9304efe8ff0d26ed83"` |
| Pinned guide for `skills-v1.24.0` | [`1d4ca290`](https://github.com/primitivesystemsdev/examples/tree/1d4ca290eee96e4ee0a0c4acefd8422429becc4a/skills/first-fastapi-worker) · `"first-fastapi-worker@1d4ca290eee96e4ee0a0c4acefd8422429becc4a"` |
| Pinned guide for `skills-v1.23.0` | [`a6fbdea1`](https://github.com/primitivesystemsdev/examples/tree/a6fbdea1405ff03a424fd40a59d3da83f0041d4f/skills/first-fastapi-worker) · `"first-fastapi-worker@a6fbdea1405ff03a424fd40a59d3da83f0041d4f"` |
| Pinned guide for `skills-v1.22.0` | [`2051452c`](https://github.com/primitivesystemsdev/examples/tree/2051452c2abb4de0364ffe7305ead19b773d03f9/skills/first-fastapi-worker) · `"first-fastapi-worker@2051452c2abb4de0364ffe7305ead19b773d03f9"` |
| Pinned guide for `skills-v1.21.0` | [`e9fb9639`](https://github.com/primitivesystemsdev/examples/tree/e9fb9639b8a8b7717fdd76c36bb5f99cda22e191/skills/first-fastapi-worker) · `"first-fastapi-worker@e9fb9639b8a8b7717fdd76c36bb5f99cda22e191"` |
| Pinned guide for `skills-v1.20.0` | [`0519b5bf`](https://github.com/primitivesystemsdev/examples/tree/0519b5bfbf3d85bc0c60209a27fa8f81e899cce5/skills/first-fastapi-worker) · `"first-fastapi-worker@0519b5bfbf3d85bc0c60209a27fa8f81e899cce5"` |
| Pinned guide for `skills-v1.19.0` | [`177b74af`](https://github.com/primitivesystemsdev/examples/tree/177b74af27e7db37629fa8f1ee4560218b68e738/skills/first-fastapi-worker) · `"first-fastapi-worker@177b74af27e7db37629fa8f1ee4560218b68e738"` |
| Pinned guide for `skills-v1.18.0` | [`8800d712`](https://github.com/primitivesystemsdev/examples/tree/8800d7122cbdd03a14dc673cb9f4a569fc12303a/skills/first-fastapi-worker) · `"first-fastapi-worker@8800d7122cbdd03a14dc673cb9f4a569fc12303a"` |
| Pinned guide for `skills-v1.17.0` | [`bf1c6ba7`](https://github.com/primitivesystemsdev/examples/tree/bf1c6ba766ce66b83b6e32142b4db3c7a6c1696d/skills/first-fastapi-worker) · `"first-fastapi-worker@bf1c6ba766ce66b83b6e32142b4db3c7a6c1696d"` |
| Pinned guide for `skills-v1.16.0` | [`79c181cd`](https://github.com/primitivesystemsdev/examples/tree/79c181cd83125861446784131e7aca853a30f7d7/skills/first-fastapi-worker) · `"first-fastapi-worker@79c181cd83125861446784131e7aca853a30f7d7"` |
| Pinned guide for `skills-v1.15.0` | [`e468c1d4`](https://github.com/primitivesystemsdev/examples/tree/e468c1d48883b3864a82cbc10b29fec8a86ce637/skills/first-fastapi-worker) · `"first-fastapi-worker@e468c1d48883b3864a82cbc10b29fec8a86ce637"` |
| Pinned guide for `skills-v1.14.0` | [`9151a0cc`](https://github.com/primitivesystemsdev/examples/tree/9151a0cc2e337bb39be06ed833c7dce0af6264a2/skills/first-fastapi-worker) · `"first-fastapi-worker@9151a0cc2e337bb39be06ed833c7dce0af6264a2"` |
| Pinned guide for `skills-v1.13.0` | [`a4062eed`](https://github.com/primitivesystemsdev/examples/tree/a4062eed725394187d71ed4c7b79816a1f7a12ce/skills/first-fastapi-worker) |
| Pinned guide for `skills-v1.12.0` | [`9e70ede4`](https://github.com/primitivesystemsdev/examples/tree/9e70ede4eef3ab1567b36ca0240359aa7f45ee0a/skills/first-fastapi-worker) |
| Pinned guide for `skills-v1.11.0` | [`c0c98865`](https://github.com/primitivesystemsdev/examples/tree/c0c98865c6935b6dadf50b9fca12bc23000b610f/skills/first-fastapi-worker) |
| Forecast and PDF with local receipt recovery | [`534e444b`](https://github.com/primitivesystemsdev/examples/tree/534e444b6ec5ee6e6693484d974293cac0628af3/skills/first-fastapi-worker) |
| Editable Python project from Git | [`25fed65c`](https://github.com/primitivesystemsdev/examples/tree/25fed65ceb413ca22fd320588ea12ecb456d1f66/skills/first-fastapi-worker) |
| Worker that waits for approval and an optional PDF | [`148c67dd`](https://github.com/primitivesystemsdev/examples/tree/148c67ddc86b4c6aad49a8094ce1ce98913b7b82/skills/first-fastapi-worker) |
| Standalone Python worker | [`6c2f9ded`](https://github.com/primitivesystemsdev/examples/tree/6c2f9ded1c57ded2e94e6a9c85f4452219f444d8/skills/first-fastapi-worker) |
| Bounded status wait | [`6a5f6e8a`](https://github.com/primitivesystemsdev/examples/tree/6a5f6e8ae0cab8fb157c0d2899f8afd0b7b78ff3/skills/first-fastapi-worker) |
| Release `skills-v1.3.0` | [`fd1b5684`](https://github.com/primitivesystemsdev/examples/tree/fd1b56840aad172ef34a35e027b53aaaa49294f1/skills/first-fastapi-worker) |
| First FastAPI guide | [`50db53f8`](https://github.com/primitivesystemsdev/examples/tree/50db53f8d287480c61f5c3dd571ea19a34c8548e/skills/first-fastapi-worker) |

Try asking “Start the worker before I approve the forecast. Can I stop FastAPI after the 202 and still download the PDF? Show the steps before installing anything.” On a status check, HTTP 200 can still mean `pending`. Check the body for `succeeded` and compare the result with the direct call.

If the approval reply is lost, [check the local receipt](../skills/first-fastapi-worker/SKILL.md#recover-without-a-second-request) in the original project. Keep the revision you saved before approval. Stop if it changed or if you cannot confirm approval.

## Build a first CSV export worker

For a serverless app with temporary disk, [start with two routes](#can-a-forecast-finish-after-the-tab-closes). The [standalone Node guide](../skills/first-node-csv-worker/SKILL.md#approve-a-forecast-and-check-it-later) uses an offline example. Keep the local CSV queue below on persistent disk.

Before you choose a queue, [try six reports in your browser](https://primitivesystemsdev.github.io/examples/). Then ask your agent to [replay your own timings](how-many-background-workers.md#use-your-own-timings) and explain which report misses its deadline. Test the proposed worker count with the real calculation.

Check the app and worker runtimes before following a pinned guide. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x, even if an older copy allows an earlier version. [Node 26 security update](https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability).

Already sent a request? [Check the original route](../skills/first-node-csv-worker/SKILL.md#check-a-job-or-a-lost-http-reply) first. A temporary trial cannot recover it.

**Lost the CSV reply?** Stop the app and workers. If you’re unsure the restore is complete, stop. In the original `first-export/`, [check the saved ID and month](../skills/first-node-csv-worker/SKILL.md#check-the-monthly-csv) with First Worker 0.91.0 before pickup. For the November example, use `--check-csv november 2026-11`. Stop unless `node worker.mjs status november` agrees on the state, ID and month. [Check the older starter steps](first-worker.md#save-a-csv-from-an-older-starter) if the commands are missing. Skip setup and never repeat `work-next`.

**Next.js route groups?** From the app package, quote the whole entry in Bash or Zsh, as in `'./app/(reports)/[id]/report.mts#buildReport'`. With first-worker 0.69.0, use the same entry for the [trial](../skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue) and a separately approved `--init --from`.

**Does your report import a helper?** Look for [Try an app function before choosing a queue](../skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue) in your installed guide. If it’s missing, keep your copy and review the linked steps separately. Get approval to install and run the CLI. The first `--try-function` command checks synthetic input without loading app code. Only the entry file is hashed. Review the function and every import. Ask separately before `--run-trusted` runs the code with your permissions. The sample prints `{"total":250}` in `result` and discards its queue.

Need to keep requests? [Set up your function on persistent disk](../skills/first-node-csv-worker/SKILL.md#use-an-existing-typescript-or-javascript-function). Save once, exit and [check the answer in a second terminal](../skills/first-node-csv-worker/SKILL.md#finish-after-the-caller-exits) before wiring up HTTP.

Using VS Code? [Try five manual tasks](../skills/first-node-csv-worker/SKILL.md#run-a-first-typescript-worker-in-vs-code) with GitHub CLI. Open the generated `invoice-worker/` folder itself. If you closed VS Code after saving, reopen that folder and run `primitive-confirm` to check `editor-demo`. The terminal example uses a different ID.

**Need the result after the tab closes?** [Try one approval POST and a separate status GET](https://github.com/primitivesystemsdev/typescript-sdk/blob/7e56a8b20ae819c300c5425b9a6d51eed4f985be/examples/forecast/next.md) in Next.js. The [Node guide](../skills/first-node-csv-worker/SKILL.md#approve-a-forecast-and-check-it-later) includes the offline check. An app with temporary disk needs a durable store before it can promise a saved result.

Use [this skill](../skills/first-node-csv-worker/SKILL.md) for [a first worker in an empty folder](first-worker.md#start-without-a-function), a CSV export or an [existing TypeScript or JavaScript calculation](../examples/own-function/README.md). Try a [temporary CSV retry](../skills/first-node-csv-worker/SKILL.md#try-a-csv-retry-before-changing-the-project) before you create a project. Guides 1.32.0 through 1.35.0 use first-worker 0.29.0 for this trial. Guides 1.33.0 through 1.35.0 use 0.30.0 to [stage and compare a report from a named queue](../skills/first-node-csv-worker/SKILL.md#recover-or-change-the-function). In 1.34.0, [check where a job can run](../skills/first-node-csv-worker/SKILL.md) with 0.32.0. All other npm commands in guides 1.26.0 through 1.34.0 use 0.26.0. Versions 1.24.0 and 1.25.0 use 0.25.0. In 1.23.0, the function uses 0.23.0, invoices use 0.21.0, separate data directories use 0.20.0, and forecasts and CSV exports use 0.19.3.

[Save an invoice and close the terminal](../skills/first-node-csv-worker/SKILL.md#start-with-an-editable-typescript-example). Open a new one, confirm the original input and finish just that job. With 1.24.0 or later you can then [compare the 250-cent result](../skills/first-node-csv-worker/SKILL.md#compare-the-invoice-offline) without changing the input or uploading it.

Before saving work, [check that Node can load the function](../skills/first-node-csv-worker/SKILL.md#use-an-existing-typescript-or-javascript-function) outside your app.

Choosing a worker for a serverless app? [Try the stock forecast](../skills/first-node-csv-worker/SKILL.md#forecast-stock-for-a-serverless-app) on your machine. Check the staged copy against the saved answer before deploying anything.

Save a SQLite request, close the caller and check the stored result before retrying. If a request fails, stop. An older result can still exist under that ID. Choose a fresh ID for different input. In a new project, you can [test an invoice API](first-worker.md#recover-a-lost-http-reply) by dropping the POST reply. Confirm the original ID and ordered amounts before polling. A GET by ID alone can return an earlier total. Keep 0.6.x queues on Node 24. Installing the skill copies one guide. You decide when to [create the worker](first-worker.md#keep-a-worker-you-can-edit).

If you lose the reply to a command-line request, [check whether it saved](../skills/first-node-csv-worker/SKILL.md#did-the-request-save) before submitting again. Function and invoice workers generated by 0.11.0 or later have a `confirm` command that compares the ID, exact input bytes and job definition without saving anything. Read the JSON `status`. Continue only on `pending` or `succeeded`. A `conflict` also exits 0, so never chain `confirm` to another command with `&&`. Older workers have no `confirm`, and installing this guide or a newer CLI won't add it. Keep their original files and queue.

Using Docker? [Keep the queue on a volume](../skills/first-node-csv-worker/SKILL.md#keep-the-queue-when-a-container-is-replaced) before replacing a container. Check for saved jobs first. The `--separate-state` option works only for new function or invoice workers. Run `prepare-state` once for a verified new queue, never to recover a request.

Using Kiro IDE? [Import just the Node guide from GitHub](#import-the-node-guide-in-kiro-ide).

Using Factory Droid? [Install the quickstart plugin and recover an invoice](factory-droid.md) or [pin the standalone Node guide in your project manifest](#pin-the-node-guide-in-packagejson).

Using Copilot CLI? [Install the Node guide from a checkout or verify the copy Copilot sees](#check-the-node-guide-in-copilot-cli).

From a trusted project, preview the guide with [GitHub CLI](https://cli.github.com/manual/gh_skill_preview). Use 2.94.0 or 2.108.0 for the metadata check. Set `client` to match your editor.

- [Cursor](https://cursor.com/docs/context/skills) (`cursor`), [OpenCode](https://opencode.ai/docs/skills/) (`opencode`), [Amp](#check-which-worker-guide-amp-sees) (`amp`), Codex (`codex`) and GitHub Copilot (`github-copilot`) share one project copy in `.agents/skills/first-node-csv-worker/`.
- Claude Code (`claude-code`) uses `.claude/skills/first-node-csv-worker/`.
- [Kiro CLI](#use-a-worker-in-kiro-cli) (`kiro-cli`) uses `.kiro/skills/first-node-csv-worker/`.
- [Junie, Devin Local, Cline and Gemini CLI](#find-the-guide-in-your-editor) use the directory shown in the table.

```sh
rev=c822672c80f0efeff066f9ceff031582925aac4f
skill=first-node-csv-worker
client=codex
gh skill preview primitivesystemsdev/examples "skills/$skill@$rev"
```

Look for **Run a Node.js job after a restart**. GitHub CLI 2.94.0 can wrap the preview at 80 columns, even inside `first-worker`. Copy commands from the [reviewed source](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-node-csv-worker/SKILL.md).

For the invoice HTTP example, import the generated handler from a module one directory above `invoice-worker/`.

```js
import { handleInvoiceRequest } from "./invoice-worker/route.mjs"
```

[Install](https://cli.github.com/manual/gh_skill_install) once per directory. If the guide is already there, skip installation and verify the existing copy below.

```sh
gh skill install primitivesystemsdev/examples "skills/$skill" --pin "$rev" --scope project --agent "$client"
```

Run `gh skill list --scope project --agent "$client"` to check placement. If your editor shows a different guide, check for another `first-node-csv-worker` in `.cursor/skills`, `.opencode/skills` or `.claude/skills`. For the [Grok Build terminal UI](#use-the-node-guide-in-grok-build), check discovery with `grok inspect`.

Try the TypeScript example in an empty project. The guide covers one job, a worker that keeps running while the app restarts and reading the result from a later request. With `--pin`, `gh skill update` skips this skill. In a new session, try “I have an empty folder and Node.js. Build a first TypeScript worker. Use the invoice example, show me the preview and check the same answer after restarting. Ask before downloading or running code.”

To check the installed guide and GitHub metadata, run this from an up-to-date checkout of the examples, replacing `../my-app` with your project. Keep the same shell for the variables above. To remove a fresh install, undo just the directory it created.

```sh
node examples/verify-skills.mjs --offline --gh-installed ../my-app "$skill@$rev" "$client"
```

For [OpenCode V2](https://opencode.ai/docs/skills/#precedence), use `client=opencode` in the check above. OpenCode can load another file even when the GitHub copy matches. Look for `.opencode/skills/first-node-csv-worker.md` or `.opencode/skills/team/first-node-csv-worker/SKILL.md`. Both use the same ID regardless of the display name. Review conflicting paths with your team before replacing anything. Keep one definition.

The verifier checks this project’s `.agents/skills` and `.opencode/skills` without following links. It cannot tell which guide is active. Check ancestor projects, `~/.config/opencode/skills`, explicit `skills` sources and the agent’s permissions separately. To load the reviewed guide in OpenCode V2, mention `@first-node-csv-worker`.

If you installed without `--pin` and the file has no `github-pinned` field, replace `"$skill@$rev"` in the check above with the selector for its `github-ref`.

| `github-ref` | Selector |
| --- | --- |
| `refs/tags/skills-v1.68.0` | `"first-node-csv-worker@skills-v1.68.0"` |
| `refs/tags/skills-v1.67.0` | `"first-node-csv-worker@skills-v1.67.0"` |
| `refs/tags/skills-v1.66.0` | `"first-node-csv-worker@skills-v1.66.0"` |
| `refs/tags/skills-v1.65.0` | `"first-node-csv-worker@skills-v1.65.0"` |
| `refs/tags/skills-v1.64.0` | `"first-node-csv-worker@skills-v1.64.0"` |
| `refs/tags/skills-v1.63.0` | `"first-node-csv-worker@skills-v1.63.0"` |
| `refs/tags/skills-v1.62.0` | `"first-node-csv-worker@skills-v1.62.0"` |
| `refs/tags/skills-v1.61.0` | `"first-node-csv-worker@skills-v1.61.0"` |
| `refs/tags/skills-v1.60.0` | `"first-node-csv-worker@skills-v1.60.0"` |
| `refs/tags/skills-v1.59.0` | `"first-node-csv-worker@skills-v1.59.0"` |
| `refs/tags/skills-v1.58.0` | `"first-node-csv-worker@skills-v1.58.0"` |
| `refs/tags/skills-v1.57.0` | `"first-node-csv-worker@skills-v1.57.0"` |
| `refs/tags/skills-v1.56.0` | `"first-node-csv-worker@skills-v1.56.0"` |
| `refs/tags/skills-v1.55.0` | `"first-node-csv-worker@skills-v1.55.0"` |
| `refs/tags/skills-v1.54.0` | `"first-node-csv-worker@skills-v1.54.0"` |
| `refs/tags/skills-v1.53.0` | `"first-node-csv-worker@skills-v1.53.0"` |
| `refs/tags/skills-v1.52.0` | `"first-node-csv-worker@skills-v1.52.0"` |
| `refs/tags/skills-v1.51.0` | `"first-node-csv-worker@skills-v1.51.0"` |
| `refs/tags/skills-v1.50.0` | `"first-node-csv-worker@skills-v1.50.0"` |
| `refs/tags/skills-v1.49.0` | `"first-node-csv-worker@skills-v1.49.0"` |
| `refs/tags/skills-v1.48.0` | `"first-node-csv-worker@skills-v1.48.0"` |
| `refs/tags/skills-v1.47.0` | `"first-node-csv-worker@skills-v1.47.0"` |
| `refs/tags/skills-v1.46.0` | `"first-node-csv-worker@skills-v1.46.0"` |
| `refs/tags/skills-v1.45.0` | `"first-node-csv-worker@skills-v1.45.0"` |
| `refs/tags/skills-v1.44.0` | `"first-node-csv-worker@skills-v1.44.0"` |
| `refs/tags/skills-v1.43.0` | `"first-node-csv-worker@skills-v1.43.0"` |
| `refs/tags/skills-v1.42.0` | `"first-node-csv-worker@skills-v1.42.0"` |
| `refs/tags/skills-v1.41.0` | `"first-node-csv-worker@skills-v1.41.0"` |
| `refs/tags/skills-v1.40.0` | `"first-node-csv-worker@skills-v1.40.0"` |
| `refs/tags/skills-v1.39.0` | `"first-node-csv-worker@skills-v1.39.0"` |
| `refs/tags/skills-v1.38.0` | `"first-node-csv-worker@skills-v1.38.0"` |
| `refs/tags/skills-v1.37.0` | `"first-node-csv-worker@skills-v1.37.0"` |
| `refs/tags/skills-v1.36.0` | `"first-node-csv-worker@skills-v1.36.0"` |
| `refs/tags/skills-v1.35.0` | `"first-node-csv-worker@skills-v1.35.0"` |
| `refs/tags/skills-v1.34.0` | `"first-node-csv-worker@skills-v1.34.0"` |
| `refs/tags/skills-v1.33.0` | `"first-node-csv-worker@skills-v1.33.0"` |
| `refs/tags/skills-v1.32.0` | `"first-node-csv-worker@skills-v1.32.0"` |
| `refs/tags/skills-v1.31.0` | `"first-node-csv-worker@skills-v1.31.0"` |
| `refs/tags/skills-v1.30.0` | `"first-node-csv-worker@skills-v1.30.0"` |
| `refs/tags/skills-v1.29.0` | `"first-node-csv-worker@skills-v1.29.0"` |
| `refs/tags/skills-v1.28.0` | `"first-node-csv-worker@skills-v1.28.0"` |
| `refs/tags/skills-v1.27.0` | `"first-node-csv-worker@skills-v1.27.0"` |
| `refs/tags/skills-v1.26.0` | `"first-node-csv-worker@skills-v1.26.0"` |
| `refs/tags/skills-v1.25.0` | `"first-node-csv-worker@skills-v1.25.0"` |
| `refs/tags/skills-v1.24.0` | `"first-node-csv-worker@skills-v1.24.0"` |
| `refs/tags/skills-v1.23.0` | `"first-node-csv-worker@skills-v1.23.0"` |
| `refs/tags/skills-v1.22.0` | `"first-node-csv-worker@skills-v1.22.0"` |
| `refs/tags/skills-v1.21.0` | `"first-node-csv-worker@skills-v1.21.0"` |
| `refs/tags/skills-v1.20.0` | `"first-node-csv-worker@skills-v1.20.0"` |
| `refs/tags/skills-v1.19.0` | `"first-node-csv-worker@skills-v1.19.0"` |
| `refs/tags/skills-v1.18.0` | `"first-node-csv-worker@skills-v1.18.0"` |
| `refs/tags/skills-v1.17.0` | `"first-node-csv-worker@skills-v1.17.0"` |
| `refs/tags/skills-v1.16.0` | `"first-node-csv-worker@skills-v1.16.0"` |
| `refs/tags/skills-v1.15.0` | `"first-node-csv-worker@skills-v1.15.0"` |
| `refs/tags/skills-v1.14.0` | `"first-node-csv-worker@skills-v1.14.0"` |
| `refs/tags/skills-v1.13.0` | `"first-node-csv-worker@skills-v1.13.0"` |
| `refs/tags/skills-v1.12.0` | `"first-node-csv-worker@skills-v1.12.0"` |
| `refs/tags/skills-v1.11.0` | `"first-node-csv-worker@skills-v1.11.0"` |
| `refs/tags/skills-v1.10.0` | `"first-node-csv-worker@skills-v1.10.0"` |

For an earlier GitHub CLI install, check its original selector in place of `"$skill@$rev"` before upgrading.

| Installed from | Selector |
| --- | --- |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/d011aa8aead8243e354d87e6e7b5112f13c87ac5/skills/first-node-csv-worker/SKILL.md) for `skills-v1.67.0` | `"first-node-csv-worker@d011aa8aead8243e354d87e6e7b5112f13c87ac5"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/c04a04d381eefabaceac83c7e3271eceb3826db5/skills/first-node-csv-worker/SKILL.md) for `skills-v1.66.0` | `"first-node-csv-worker@c04a04d381eefabaceac83c7e3271eceb3826db5"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/477a175fe79eac2cd0ccdc8f0798c83f68ae6815/skills/first-node-csv-worker/SKILL.md) for `skills-v1.65.0` | `"first-node-csv-worker@477a175fe79eac2cd0ccdc8f0798c83f68ae6815"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/463f024ddb6520c0d18bd9a12669a5294f955574/skills/first-node-csv-worker/SKILL.md) for `skills-v1.64.0` | `"first-node-csv-worker@463f024ddb6520c0d18bd9a12669a5294f955574"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/3528cab046c93267e6528d25b2e49f7101b54d13/skills/first-node-csv-worker/SKILL.md) for `skills-v1.63.0` | `"first-node-csv-worker@3528cab046c93267e6528d25b2e49f7101b54d13"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/d9ded0a0ba77cc338b1241db6f305124e98f57e8/skills/first-node-csv-worker/SKILL.md) for `skills-v1.62.0` | `"first-node-csv-worker@d9ded0a0ba77cc338b1241db6f305124e98f57e8"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/3e40e585a299be2a6765c1b163f53e5ea1a826da/skills/first-node-csv-worker/SKILL.md) for `skills-v1.61.0` | `"first-node-csv-worker@3e40e585a299be2a6765c1b163f53e5ea1a826da"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/36e52e7ea4ad8879a5b1e62cfb9c34c33f01c2e2/skills/first-node-csv-worker/SKILL.md) for `skills-v1.60.0` | `"first-node-csv-worker@36e52e7ea4ad8879a5b1e62cfb9c34c33f01c2e2"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/66c57734a4958932611ff93790f4c15fbd9ab8c7/skills/first-node-csv-worker/SKILL.md) for `skills-v1.59.0` | `"first-node-csv-worker@66c57734a4958932611ff93790f4c15fbd9ab8c7"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/d3375a5286f49f19b29100d28a09fa6e4e60cb09/skills/first-node-csv-worker/SKILL.md) for `skills-v1.58.0` | `"first-node-csv-worker@d3375a5286f49f19b29100d28a09fa6e4e60cb09"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/47d9889ee033aaef69d38627491bc24dd8dd6709/skills/first-node-csv-worker/SKILL.md) for `skills-v1.57.0` | `"first-node-csv-worker@47d9889ee033aaef69d38627491bc24dd8dd6709"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/07dcf8139bfa14a3fd50f174980e72bed6ba1d0b/skills/first-node-csv-worker/SKILL.md) for `skills-v1.56.0` | `"first-node-csv-worker@07dcf8139bfa14a3fd50f174980e72bed6ba1d0b"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/2844f9a65b415b469fcde20057f1b53e01878ded/skills/first-node-csv-worker/SKILL.md) for `skills-v1.55.0` | `"first-node-csv-worker@2844f9a65b415b469fcde20057f1b53e01878ded"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/8967ff467900ed97158f72746c2a035e652755b9/skills/first-node-csv-worker/SKILL.md) for `skills-v1.54.0` | `"first-node-csv-worker@8967ff467900ed97158f72746c2a035e652755b9"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/815a9e4f5939ffeb3825eea5676e4802809ea7ad/skills/first-node-csv-worker/SKILL.md) for `skills-v1.53.0` | `"first-node-csv-worker@815a9e4f5939ffeb3825eea5676e4802809ea7ad"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8/skills/first-node-csv-worker/SKILL.md) for `skills-v1.52.0` | `"first-node-csv-worker@34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/4e4f286ee66088bc152a34d321043675c6d1cff9/skills/first-node-csv-worker/SKILL.md) for `skills-v1.51.0` | `"first-node-csv-worker@4e4f286ee66088bc152a34d321043675c6d1cff9"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/72c59e320719ce063c047ab6add305fd5f3c4b35/skills/first-node-csv-worker/SKILL.md) for `skills-v1.50.0` | `"first-node-csv-worker@72c59e320719ce063c047ab6add305fd5f3c4b35"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/c61a24f63b6d7fa58e99e22439ad52ece924ffad/skills/first-node-csv-worker/SKILL.md) for `skills-v1.49.0` | `"first-node-csv-worker@c61a24f63b6d7fa58e99e22439ad52ece924ffad"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/fc52429e6555ad75d935feee54ed264aa3e76416/skills/first-node-csv-worker/SKILL.md) for `skills-v1.48.0` | `"first-node-csv-worker@fc52429e6555ad75d935feee54ed264aa3e76416"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/0b5a9e6134edd11edcfcf0a52fdc9aaefaddd4ae/skills/first-node-csv-worker/SKILL.md) for `skills-v1.47.0` | `"first-node-csv-worker@0b5a9e6134edd11edcfcf0a52fdc9aaefaddd4ae"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/6175c2f24b13a33bfbbb9f87a0e81e3489532afa/skills/first-node-csv-worker/SKILL.md) for `skills-v1.46.0` | `"first-node-csv-worker@6175c2f24b13a33bfbbb9f87a0e81e3489532afa"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd/skills/first-node-csv-worker/SKILL.md) for `skills-v1.45.0` | `"first-node-csv-worker@4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/d9a5f9c1e6ee4dae219cc45d390e6e69fcee69c2/skills/first-node-csv-worker/SKILL.md) for `skills-v1.44.0` | `"first-node-csv-worker@d9a5f9c1e6ee4dae219cc45d390e6e69fcee69c2"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/87eb60ac64c47c136470b936711100a8bfb60eb0/skills/first-node-csv-worker/SKILL.md) for `skills-v1.43.0` | `"first-node-csv-worker@87eb60ac64c47c136470b936711100a8bfb60eb0"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/6c74ec3aa776451068edd6de74c29592666f22a5/skills/first-node-csv-worker/SKILL.md) for `skills-v1.42.0` | `"first-node-csv-worker@6c74ec3aa776451068edd6de74c29592666f22a5"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/df99dfee9984d9e5302bfd8a678ff8b420dc6e8b/skills/first-node-csv-worker/SKILL.md) for `skills-v1.41.0` | `"first-node-csv-worker@df99dfee9984d9e5302bfd8a678ff8b420dc6e8b"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/4163105b1983a3e8b35299afcff48a388bc57856/skills/first-node-csv-worker/SKILL.md) for `skills-v1.40.0` | `"first-node-csv-worker@4163105b1983a3e8b35299afcff48a388bc57856"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/a5c707171dc189ed91200d9091129af3f9a1a26d/skills/first-node-csv-worker/SKILL.md) for `skills-v1.39.0` | `"first-node-csv-worker@a5c707171dc189ed91200d9091129af3f9a1a26d"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/3e464c449a0947c33d06506607312a859641e1cd/skills/first-node-csv-worker/SKILL.md) for `skills-v1.38.0` | `"first-node-csv-worker@3e464c449a0947c33d06506607312a859641e1cd"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/7958fa363d41a3a99aecf954b680f02ebc07770e/skills/first-node-csv-worker/SKILL.md) for `skills-v1.37.0` | `"first-node-csv-worker@7958fa363d41a3a99aecf954b680f02ebc07770e"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/940d8d6bbfa08bbfb5722efc3827132f880e0db3/skills/first-node-csv-worker/SKILL.md) for `skills-v1.36.0` | `"first-node-csv-worker@940d8d6bbfa08bbfb5722efc3827132f880e0db3"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/f002c846c15d91204f0c83a7a0a183c9e2f27c06/skills/first-node-csv-worker/SKILL.md) for `skills-v1.35.0` | `"first-node-csv-worker@f002c846c15d91204f0c83a7a0a183c9e2f27c06"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/ec9f7388ad5b97fbdb5bd1f9b4cb69041d7020ba/skills/first-node-csv-worker/SKILL.md) for `skills-v1.34.0` | `"first-node-csv-worker@ec9f7388ad5b97fbdb5bd1f9b4cb69041d7020ba"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/cc412ece945e0d97b95ef4268c59c0c6e9ca9896/skills/first-node-csv-worker/SKILL.md) for `skills-v1.33.0` | `"first-node-csv-worker@cc412ece945e0d97b95ef4268c59c0c6e9ca9896"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/0ed9f8dd3c554dc2d35420c3a279f4fceecbd982/skills/first-node-csv-worker/SKILL.md) for `skills-v1.32.0` | `"first-node-csv-worker@0ed9f8dd3c554dc2d35420c3a279f4fceecbd982"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/99ba210e9deef9ef9806b7b00c817ae5c70b77cf/skills/first-node-csv-worker/SKILL.md) for `skills-v1.31.0` | `"first-node-csv-worker@99ba210e9deef9ef9806b7b00c817ae5c70b77cf"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/fb180ff9bdf385f9ad094418c2cef8fc50155b56/skills/first-node-csv-worker/SKILL.md) for `skills-v1.30.0` | `"first-node-csv-worker@fb180ff9bdf385f9ad094418c2cef8fc50155b56"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/fceb35aa7c98e2a50b927c4b143e514a0c793ff1/skills/first-node-csv-worker/SKILL.md) for `skills-v1.29.0` | `"first-node-csv-worker@fceb35aa7c98e2a50b927c4b143e514a0c793ff1"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/d60d3f115d0c3ddbb2736867ce381280052f75ac/skills/first-node-csv-worker/SKILL.md) for `skills-v1.28.0` | `"first-node-csv-worker@d60d3f115d0c3ddbb2736867ce381280052f75ac"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/ae46968be765a4577c1ed9eb2e9374cc815ded3f/skills/first-node-csv-worker/SKILL.md) for `skills-v1.27.0` | `"first-node-csv-worker@ae46968be765a4577c1ed9eb2e9374cc815ded3f"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/fb45144eec3a28daaca860682dd626c4e725a45d/skills/first-node-csv-worker/SKILL.md) for `skills-v1.26.0` | `"first-node-csv-worker@fb45144eec3a28daaca860682dd626c4e725a45d"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/63222517eca4e6791fbdef9304efe8ff0d26ed83/skills/first-node-csv-worker/SKILL.md) for `skills-v1.25.0` | `"first-node-csv-worker@63222517eca4e6791fbdef9304efe8ff0d26ed83"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/1d4ca290eee96e4ee0a0c4acefd8422429becc4a/skills/first-node-csv-worker/SKILL.md) for `skills-v1.24.0` | `"first-node-csv-worker@1d4ca290eee96e4ee0a0c4acefd8422429becc4a"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/a6fbdea1405ff03a424fd40a59d3da83f0041d4f/skills/first-node-csv-worker/SKILL.md) for `skills-v1.23.0` | `"first-node-csv-worker@a6fbdea1405ff03a424fd40a59d3da83f0041d4f"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/2051452c2abb4de0364ffe7305ead19b773d03f9/skills/first-node-csv-worker/SKILL.md) for `skills-v1.22.0` | `"first-node-csv-worker@2051452c2abb4de0364ffe7305ead19b773d03f9"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/e9fb9639b8a8b7717fdd76c36bb5f99cda22e191/skills/first-node-csv-worker/SKILL.md) for `skills-v1.21.0` | `"first-node-csv-worker@e9fb9639b8a8b7717fdd76c36bb5f99cda22e191"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/0519b5bfbf3d85bc0c60209a27fa8f81e899cce5/skills/first-node-csv-worker/SKILL.md) for `skills-v1.20.0` | `"first-node-csv-worker@0519b5bfbf3d85bc0c60209a27fa8f81e899cce5"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/177b74af27e7db37629fa8f1ee4560218b68e738/skills/first-node-csv-worker/SKILL.md) for `skills-v1.19.0` | `"first-node-csv-worker@177b74af27e7db37629fa8f1ee4560218b68e738"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/8800d7122cbdd03a14dc673cb9f4a569fc12303a/skills/first-node-csv-worker/SKILL.md) for `skills-v1.18.0` | `"first-node-csv-worker@8800d7122cbdd03a14dc673cb9f4a569fc12303a"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/bf1c6ba766ce66b83b6e32142b4db3c7a6c1696d/skills/first-node-csv-worker/SKILL.md) for `skills-v1.17.0` | `"first-node-csv-worker@bf1c6ba766ce66b83b6e32142b4db3c7a6c1696d"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/79c181cd83125861446784131e7aca853a30f7d7/skills/first-node-csv-worker/SKILL.md) for `skills-v1.16.0` | `"first-node-csv-worker@79c181cd83125861446784131e7aca853a30f7d7"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/e468c1d48883b3864a82cbc10b29fec8a86ce637/skills/first-node-csv-worker/SKILL.md) for `skills-v1.15.0` | `"first-node-csv-worker@e468c1d48883b3864a82cbc10b29fec8a86ce637"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/9151a0cc2e337bb39be06ed833c7dce0af6264a2/skills/first-node-csv-worker/SKILL.md) for `skills-v1.14.0` | `"first-node-csv-worker@9151a0cc2e337bb39be06ed833c7dce0af6264a2"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/a4062eed725394187d71ed4c7b79816a1f7a12ce/skills/first-node-csv-worker/SKILL.md) for `skills-v1.13.0` | `"$skill@a4062eed725394187d71ed4c7b79816a1f7a12ce"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/9e70ede4eef3ab1567b36ca0240359aa7f45ee0a/skills/first-node-csv-worker/SKILL.md) for `skills-v1.12.0` | `"$skill@9e70ede4eef3ab1567b36ca0240359aa7f45ee0a"` |
| The [pinned Node guide](https://github.com/primitivesystemsdev/examples/blob/68d77cadbb8e95343736f5e047e7ab6310befa3d/skills/first-node-csv-worker/SKILL.md) for `skills-v1.10.0` and `skills-v1.11.0` | `"$skill@68d77cadbb8e95343736f5e047e7ab6310befa3d"` |
| The Node guide in `skills-v1.9.0` | `"$skill@534e444b6ec5ee6e6693484d974293cac0628af3"` |
| The Node guide in `skills-v1.8.0` | `"$skill@3a580cbc86d1ae1593cc221f2b6396f962a45d27"` |
| The Node guide in `skills-v1.7.0` | `"$skill@dc3d891089a99230e4cf12d26c458ae566381e9a"` |
| The Node guide in `skills-v1.6.1` | `"$skill@d92ffdf158c1d4b8489da6ce2666380d10ac131e"` |
| The Node guide in `skills-v1.6.0` | `"$skill@6f426ade07cccdab13e992e48a5dd99c4f54a741"` |
| The Node guide in `skills-v1.5.0` | `"$skill@b96c2c8d94c9c7cdaf73ae0279e6864da6e80b3a"` |
| The Node guide in `skills-v1.4.0` | `"$skill@3ef71ca704c01729cf5f52e17029252ef7c1c2fc"` |
| The Node guide in `skills-v1.2.0` and `skills-v1.3.0` | `"$skill@264ef394656c39d15d70ad373f37b7743a7a31be"` |
| The commit in the `skills-v1.1.0` guide | `"$skill@8f6e0a1c22a05813a5874589dac04fca12fd3eb0"` |
| The commit in the `skills-v1.0.1` guide | `"$skill"` |
| The `skills-v1.0.1` release tag | `"$skill@skills-v1.0.1"` |

Stop on a mismatch or local edits. Stage the replacement outside your project and check it before changing any files.

```sh
stage=$(mktemp -d) &&
gh skill install primitivesystemsdev/examples "skills/$skill" --pin "$rev" --dir "$stage/.agents/skills" &&
node examples/verify-skills.mjs --offline --gh-installed "$stage" "$skill@$rev" codex
```

Review the staged `$stage/.agents/skills/first-node-csv-worker/SKILL.md`. Back up the old file outside the project, replace only that file in the chosen client's folder and repeat the project check. If verification fails, restore the backup. Leave other skills alone.

For a plain copy instead, see the [skills CLI commands](../README.md#install-the-first-nodejs-worker-skill-in-your-project).

## Use the Node guide in Grok Build

The [Agents Window](https://docs.grok.com/build/agents-window/skills) reads project skills in `.agents/skills/` and `.cursor/skills/`. For the [terminal UI](https://github.com/xai-org/grok-build/blob/2bdd1d6a6369de0e8c68132ea4539e9abd9e14a8/crates/codegen/xai-grok-pager/docs/user-guide/08-skills.md#viewing-skill-details), run `grok inspect` from your trusted project first. Keep the report private. The terminal also checks `.agents/skills/`. If it already lists `first-node-csv-worker`, check its source and whether it’s enabled before adding a second copy.

If the guide is missing, [review the file](../skills/first-node-csv-worker/SKILL.md) and the destination directory first. From this checkout, replace `../my-app` with the path to your project. The second `mkdir` stops if the skill directory already exists.

```sh
project=../my-app
skill=first-node-csv-worker
test -d "$project" &&
mkdir -p "$project/.grok/skills" &&
mkdir "$project/.grok/skills/$skill" &&
cp "skills/$skill/SKILL.md" "$project/.grok/skills/$skill/" &&
node examples/verify-skills.mjs --offline --worker-source "$project" grok
```

Expect `grok first-node-csv-worker matches`. Back in your project, use `grok inspect` to check which copy is enabled. In a new session, ask “Can a CSV export finish after I close the terminal? Show me how to try that locally before changing the app.” Review the proposed commands before running them.

## Pin the Node guide in package.json

If your team uses [`skills sync`](https://github.com/vercel-labs/skills/blob/248fea646fa7fdc2ebee05b7c083550047bc884b/docs/commands.md#skills-sync), you can share a reviewed worker guide without a GitHub login. Install the guide independently of the SDK or first-worker npm package.

Review [the pinned file](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-node-csv-worker/SKILL.md). In a trusted project without an existing copy, merge this field into `package.json`. Keep other entries.

```json
{
  "skills": [{
    "source": "primitivesystemsdev/examples",
    "ref": "c822672c80f0efeff066f9ceff031582925aac4f",
    "skills": ["first-node-csv-worker"]
  }]
}
```

For [Factory Droid](https://docs.factory.com/harness/skills#where-skills-live), run this from the project root with Git, Node 24.24+ on 24.x and npm 11. It downloads the installer and fetches the public Git source. Preview the change first.

```sh
npx --workspaces=false --ignore-scripts skills@1.12.2 sync --agent droid --copy \
  --include '.#first-node-csv-worker' --no-cleanup --no-gitignore --no-config --no-telemetry --dry-run
```

Look for `primitivesystemsdev/examples` under **Sync Summary**. The initial `No skills found` can refer only to installed packages. If the plan matches, repeat without `--dry-run`. Confirm the prompt after reviewing the plan. Create the first lock locally. In CI, version 1.12.2 expects an existing lock. Review `skills-lock.json` and `.agents/skills/first-node-csv-worker/SKILL.md`.

For 1.65.0 through 1.68.0, check that the Node guide’s `computedHash` is `cbcd23129f04aa85f622fb16c87a32717850d869a603c0c13c173d5acae181b3`. Stop on a mismatch.

For 1.64.0, 1.63.0 and 1.62.0, check that `computedHash` for the Node guide is `62771e3a1624c5bd710e07a81055f28b1f3287bc58405726b86d0ea6e53e2095`. Stop on a mismatch.

For the 1.61.0, 1.60.0, 1.59.0, 1.58.0, 1.57.0, 1.56.0, 1.55.0, 1.54.0, 1.53.0 and 1.52.0 pins, the Node guide’s `computedHash` in the lock should be `a7ce4fb90d9f2d744fc217a3be48a4060144e1aa2a62860217a69c013adedb6c`. Stop on a mismatch.

For a retained 1.51.0 installation, keep its original lock and `computedHash` of `d73894ad38cee33b3295a10426fcd10fc2b4668dbfa186c59ce61931d2391458`.

For a retained 1.50.0 installation, keep its original lock and `computedHash` of `9b391327d64816a4854d73159c058000e1dadc52e592e79458126e6726d8b5ac`.

In a fresh checkout with the reviewed `package.json` and `skills-lock.json`, replace `--dry-run` with `--frozen-lockfile` and confirm the restore. Look for `Installed first-node-csv-worker`. A frozen sync can leave an edited local copy in place.

**Check the installed guide.** Review [this checkout’s verifier](../examples/verify-skills.mjs) and save it as `../verify-skills.mjs`. The copy at the guide’s own commit may not recognize that commit. After a manual install, run just the final `node` line below from the project root. It checks the declaration, lock and file offline. Use the exact commit you reviewed even if two releases share a `computedHash`.

**In CI, verify the file even when sync exits 0.** With no input, version 1.12.2 can stop at `Proceed with sync?` and exit 0 without installing the guide. For an approved unattended restore, use `--yes`. After verification, [try the guide in Droid](#try-the-synced-guide-in-droid).

```sh
npx --workspaces=false --ignore-scripts skills@1.12.2 sync --agent droid --copy \
  --include '.#first-node-csv-worker' --no-cleanup --no-gitignore --no-config --no-telemetry \
  --frozen-lockfile --yes &&
node ../verify-skills.mjs --offline --synced-worker c822672c80f0efeff066f9ceff031582925aac4f
```

For 1.67.0 use `--synced-worker d011aa8aead8243e354d87e6e7b5112f13c87ac5`.

For 1.66.0 use `--synced-worker c04a04d381eefabaceac83c7e3271eceb3826db5`.

For 1.65.0 use `--synced-worker 477a175fe79eac2cd0ccdc8f0798c83f68ae6815`.

For 1.64.0 use `--synced-worker 463f024ddb6520c0d18bd9a12669a5294f955574`.

For 1.63.0 use `--synced-worker 3528cab046c93267e6528d25b2e49f7101b54d13`.

For 1.62.0 use `--synced-worker d9ded0a0ba77cc338b1241db6f305124e98f57e8`.

For 1.61.0 use `--synced-worker 3e40e585a299be2a6765c1b163f53e5ea1a826da`.
For 1.60.0 use `--synced-worker 36e52e7ea4ad8879a5b1e62cfb9c34c33f01c2e2`.
For 1.59.0 use `--synced-worker 66c57734a4958932611ff93790f4c15fbd9ab8c7`.

For 1.58.0 use `--synced-worker d3375a5286f49f19b29100d28a09fa6e4e60cb09`.

For 1.57.0 use `--synced-worker 47d9889ee033aaef69d38627491bc24dd8dd6709`.

For 1.56.0 use `--synced-worker 07dcf8139bfa14a3fd50f174980e72bed6ba1d0b`.

For 1.55.0 use `--synced-worker 2844f9a65b415b469fcde20057f1b53e01878ded`.

For 1.54.0 use `--synced-worker 8967ff467900ed97158f72746c2a035e652755b9`.

For 1.53.0 use `--synced-worker 815a9e4f5939ffeb3825eea5676e4802809ea7ad`.

For 1.52.0 use `--synced-worker 34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8`.

For 1.51.0 use `--synced-worker 4e4f286ee66088bc152a34d321043675c6d1cff9`.

For a retained copy, replace the commit after `--synced-worker` with its original pin. Use `72c59e320719ce063c047ab6add305fd5f3c4b35` for `skills-v1.50.0`, `c61a24f63b6d7fa58e99e22439ad52ece924ffad` for `skills-v1.49.0`, `fc52429e6555ad75d935feee54ed264aa3e76416` for `skills-v1.48.0`, `0b5a9e6134edd11edcfcf0a52fdc9aaefaddd4ae` for `skills-v1.47.0`, `6175c2f24b13a33bfbbb9f87a0e81e3489532afa` for `skills-v1.46.0`, `4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd` for `skills-v1.45.0`, `d9a5f9c1e6ee4dae219cc45d390e6e69fcee69c2` for `skills-v1.44.0`, `87eb60ac64c47c136470b936711100a8bfb60eb0` for `skills-v1.43.0`, `6c74ec3aa776451068edd6de74c29592666f22a5` for `skills-v1.42.0`, `df99dfee9984d9e5302bfd8a678ff8b420dc6e8b` for `skills-v1.41.0`, `4163105b1983a3e8b35299afcff48a388bc57856` for `skills-v1.40.0`, `a5c707171dc189ed91200d9091129af3f9a1a26d` for `skills-v1.39.0`, `3e464c449a0947c33d06506607312a859641e1cd` for `skills-v1.38.0`, `7958fa363d41a3a99aecf954b680f02ebc07770e` for `skills-v1.37.0`, `940d8d6bbfa08bbfb5722efc3827132f880e0db3` for `skills-v1.36.0`, `f002c846c15d91204f0c83a7a0a183c9e2f27c06` for `skills-v1.35.0`, `ec9f7388ad5b97fbdb5bd1f9b4cb69041d7020ba` for `skills-v1.34.0`, `cc412ece945e0d97b95ef4268c59c0c6e9ca9896` for `skills-v1.33.0`, `0ed9f8dd3c554dc2d35420c3a279f4fceecbd982` for `skills-v1.32.0`, `99ba210e9deef9ef9806b7b00c817ae5c70b77cf` for `skills-v1.31.0`, `fb180ff9bdf385f9ad094418c2cef8fc50155b56` for `skills-v1.30.0`, `fceb35aa7c98e2a50b927c4b143e514a0c793ff1` for `skills-v1.29.0`, `d60d3f115d0c3ddbb2736867ce381280052f75ac` for `skills-v1.28.0`, `ae46968be765a4577c1ed9eb2e9374cc815ded3f` for `skills-v1.27.0`, `fb45144eec3a28daaca860682dd626c4e725a45d` for `skills-v1.26.0`, `63222517eca4e6791fbdef9304efe8ff0d26ed83` for `skills-v1.25.0`, `1d4ca290eee96e4ee0a0c4acefd8422429becc4a` for `skills-v1.24.0`, `a6fbdea1405ff03a424fd40a59d3da83f0041d4f` for `skills-v1.23.0`, `2051452c2abb4de0364ffe7305ead19b773d03f9` for `skills-v1.22.0`, `e9fb9639b8a8b7717fdd76c36bb5f99cda22e191` for `skills-v1.21.0`, `0519b5bfbf3d85bc0c60209a27fa8f81e899cce5` for `skills-v1.20.0`, `177b74af27e7db37629fa8f1ee4560218b68e738` for `skills-v1.19.0`, `8800d7122cbdd03a14dc673cb9f4a569fc12303a` for `skills-v1.18.0`, `bf1c6ba766ce66b83b6e32142b4db3c7a6c1696d` for `skills-v1.17.0`, `79c181cd83125861446784131e7aca853a30f7d7` for `skills-v1.16.0`, `e468c1d48883b3864a82cbc10b29fec8a86ce637` for `skills-v1.15.0`, `9151a0cc2e337bb39be06ed833c7dce0af6264a2` for `skills-v1.14.0`, `a4062eed725394187d71ed4c7b79816a1f7a12ce` for `skills-v1.13.0`, `9e70ede4eef3ab1567b36ca0240359aa7f45ee0a` for `skills-v1.12.0`, `68d77cadbb8e95343736f5e047e7ab6310befa3d` for `skills-v1.10.0` or `skills-v1.11.0`, or `534e444b6ec5ee6e6693484d974293cac0628af3` for `skills-v1.9.0`. The declaration, lock and file must all match that revision.

### Try the synced guide in Droid

Require exit 0 and `Verified the synced worker guide at` followed by the expected path. Stop on any mismatch. In Droid, check that `/skills` shows this project copy as **Enabled** under **Effective**. If your guide lacks either invoice section below, stop and keep the original guide.

**Already tried saving `demo-1`?** Skip setup. Follow “Confirm a missed invoice reply” on the original disk from the parent of `invoice-worker/` with the unchanged `invoice-worker/sample.json`. Never resubmit.

For a new trial, ask Droid to use “Start with an editable TypeScript example” from `first-node-csv-worker` in a new private folder outside your app. Approve downloads, writes and execution separately. Keep the parent path and preview total. Save `demo-1` once and stop at `pending`.

In a fresh session, follow the confirmation steps for the same ID and input. Stop on a conflict even at exit 0. If pending with no active worker, approve `work-checked` once. After success use only `result-checked`. Expect the same `{"count":3,"total":250}` as the preview.

## Check the Node guide in Copilot CLI

GitHub CLI installs the guide in `.agents/skills/`. [Copilot CLI checks
`.github/skills/` first](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference#skill-locations).
That can leave an older guide in use even when the GitHub CLI copy passes verification.

From the root of a trusted project, point `examples` at a reviewed checkout of
this repository. Start by checking for an existing `first-node-csv-worker`.

```sh
examples=../examples
copilot skill list
```

If the guide is already installed, skip to verification. For a fresh project
with no copy, review [the single Markdown file](../skills/first-node-csv-worker/SKILL.md)
from [the pinned commit](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-node-csv-worker/SKILL.md).
Use [Copilot's project install](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference#managing-skills-non-interactively)
with the **file**. Passing a directory registers a custom source instead.

```sh
copilot skill add --project "$examples/skills/first-node-csv-worker/SKILL.md"
```

Verify the copy Copilot lists before invoking it. The check runs locally
without a worker or model. For a source copy, offline ZIP or GitHub CLI
install pinned to a commit, use the reviewed commit.

```sh
copilot skill list --json | node "$examples/examples/verify-skills.mjs" --offline --copilot-worker c822672c80f0efeff066f9ceff031582925aac4f
```

If [GitHub CLI](https://cli.github.com/manual/gh_skill_install) picked a release
automatically, keep that installation. For `github-ref: refs/tags/skills-v1.68.0`
with no `github-pinned` field, review [the release](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.68.0)
and use its tag instead. This checks the full file in `.agents/skills/`, including
the release metadata. For earlier releases, find the matching row in the
[Node guide table](#build-a-first-csv-export-worker). Pass only the tag
starting with `skills-v` to `--copilot-worker`.

```sh
copilot skill list --json | node "$examples/examples/verify-skills.mjs" --offline --copilot-worker skills-v1.68.0
```

For 1.67.0 use `--copilot-worker d011aa8aead8243e354d87e6e7b5112f13c87ac5` for a pinned install or `--copilot-worker skills-v1.67.0` for the tag.

For 1.66.0 use `--copilot-worker c04a04d381eefabaceac83c7e3271eceb3826db5` for a pinned install or `--copilot-worker skills-v1.66.0` for the tag.

For 1.65.0 use `--copilot-worker 477a175fe79eac2cd0ccdc8f0798c83f68ae6815` for a pinned install or `--copilot-worker skills-v1.65.0` for the tag.

For 1.64.0 use `--copilot-worker 463f024ddb6520c0d18bd9a12669a5294f955574` for a pinned install or `--copilot-worker skills-v1.64.0` for the tag.

For 1.63.0 use `--copilot-worker 3528cab046c93267e6528d25b2e49f7101b54d13` for a pinned install or `--copilot-worker skills-v1.63.0` for the tag.

For 1.62.0 use `--copilot-worker d9ded0a0ba77cc338b1241db6f305124e98f57e8` for a pinned install or `--copilot-worker skills-v1.62.0` for the tag.

For 1.61.0 use `--copilot-worker 3e40e585a299be2a6765c1b163f53e5ea1a826da` for a pinned install or `--copilot-worker skills-v1.61.0` for the tag.

For 1.60.0 use `--copilot-worker 36e52e7ea4ad8879a5b1e62cfb9c34c33f01c2e2` for a pinned install or `--copilot-worker skills-v1.60.0` for the tag.
For 1.59.0 use `--copilot-worker 66c57734a4958932611ff93790f4c15fbd9ab8c7` for a pinned install or `--copilot-worker skills-v1.59.0` for the tag.

For 1.58.0 use `--copilot-worker d3375a5286f49f19b29100d28a09fa6e4e60cb09` for a pinned install or `--copilot-worker skills-v1.58.0` for the tag.

For 1.57.0 use `--copilot-worker 47d9889ee033aaef69d38627491bc24dd8dd6709` for a pinned install or `--copilot-worker skills-v1.57.0` for the tag.

For 1.56.0 use `--copilot-worker 07dcf8139bfa14a3fd50f174980e72bed6ba1d0b` for a pinned install or `--copilot-worker skills-v1.56.0` for the tag.

For 1.55.0 use `--copilot-worker 2844f9a65b415b469fcde20057f1b53e01878ded` for a pinned install or `--copilot-worker skills-v1.55.0` for the tag.

For 1.54.0 use `--copilot-worker 8967ff467900ed97158f72746c2a035e652755b9` for a pinned install or `--copilot-worker skills-v1.54.0` for the tag.

For 1.53.0 use `--copilot-worker 815a9e4f5939ffeb3825eea5676e4802809ea7ad` for a pinned install or `--copilot-worker skills-v1.53.0` for the tag.

For 1.52.0 use `--copilot-worker 34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8` for a pinned install or `--copilot-worker skills-v1.52.0` for the tag.

For 1.51.0 use `--copilot-worker 4e4f286ee66088bc152a34d321043675c6d1cff9` for a pinned install or `--copilot-worker skills-v1.51.0` for the tag.

To check an older commit, replace the commit after `--copilot-worker` with its original pin. Use `72c59e320719ce063c047ab6add305fd5f3c4b35` for `skills-v1.50.0`, `c61a24f63b6d7fa58e99e22439ad52ece924ffad` for `skills-v1.49.0`, `fc52429e6555ad75d935feee54ed264aa3e76416` for `skills-v1.48.0`, `0b5a9e6134edd11edcfcf0a52fdc9aaefaddd4ae` for `skills-v1.47.0`, `6175c2f24b13a33bfbbb9f87a0e81e3489532afa` for `skills-v1.46.0`, `4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd` for `skills-v1.45.0`, `d9a5f9c1e6ee4dae219cc45d390e6e69fcee69c2` for `skills-v1.44.0`, `87eb60ac64c47c136470b936711100a8bfb60eb0` for `skills-v1.43.0`, `6c74ec3aa776451068edd6de74c29592666f22a5` for `skills-v1.42.0`, `df99dfee9984d9e5302bfd8a678ff8b420dc6e8b` for `skills-v1.41.0`, `4163105b1983a3e8b35299afcff48a388bc57856` for `skills-v1.40.0`, `a5c707171dc189ed91200d9091129af3f9a1a26d` for `skills-v1.39.0`, `3e464c449a0947c33d06506607312a859641e1cd` for `skills-v1.38.0`, `7958fa363d41a3a99aecf954b680f02ebc07770e` for `skills-v1.37.0`, `940d8d6bbfa08bbfb5722efc3827132f880e0db3` for `skills-v1.36.0`, `f002c846c15d91204f0c83a7a0a183c9e2f27c06` for `skills-v1.35.0`, `ec9f7388ad5b97fbdb5bd1f9b4cb69041d7020ba` for `skills-v1.34.0`, `cc412ece945e0d97b95ef4268c59c0c6e9ca9896` for `skills-v1.33.0`, `0ed9f8dd3c554dc2d35420c3a279f4fceecbd982` for `skills-v1.32.0`, `99ba210e9deef9ef9806b7b00c817ae5c70b77cf` for `skills-v1.31.0`, `fb180ff9bdf385f9ad094418c2cef8fc50155b56` for `skills-v1.30.0`, `fceb35aa7c98e2a50b927c4b143e514a0c793ff1` for `skills-v1.29.0`, `d60d3f115d0c3ddbb2736867ce381280052f75ac` for `skills-v1.28.0`, `ae46968be765a4577c1ed9eb2e9374cc815ded3f` for `skills-v1.27.0`, `fb45144eec3a28daaca860682dd626c4e725a45d` for `skills-v1.26.0`, `63222517eca4e6791fbdef9304efe8ff0d26ed83` for `skills-v1.25.0`, `1d4ca290eee96e4ee0a0c4acefd8422429becc4a` for `skills-v1.24.0`, `a6fbdea1405ff03a424fd40a59d3da83f0041d4f` for `skills-v1.23.0`, `2051452c2abb4de0364ffe7305ead19b773d03f9` for `skills-v1.22.0`, `e9fb9639b8a8b7717fdd76c36bb5f99cda22e191` for `skills-v1.21.0`, `0519b5bfbf3d85bc0c60209a27fa8f81e899cce5` for `skills-v1.20.0`, `177b74af27e7db37629fa8f1ee4560218b68e738` for `skills-v1.19.0`, `8800d7122cbdd03a14dc673cb9f4a569fc12303a` for `skills-v1.18.0`, `bf1c6ba766ce66b83b6e32142b4db3c7a6c1696d` for `skills-v1.17.0`, `79c181cd83125861446784131e7aca853a30f7d7` for `skills-v1.16.0`, `e468c1d48883b3864a82cbc10b29fec8a86ce637` for `skills-v1.15.0`, `9151a0cc2e337bb39be06ed833c7dce0af6264a2` for `skills-v1.14.0`, `a4062eed725394187d71ed4c7b79816a1f7a12ce` for `skills-v1.13.0`, `9e70ede4eef3ab1567b36ca0240359aa7f45ee0a` for `skills-v1.12.0`, `68d77cadbb8e95343736f5e047e7ab6310befa3d` for `skills-v1.10.0` or `skills-v1.11.0`, or `534e444b6ec5ee6e6693484d974293cac0628af3` for `skills-v1.9.0`.

Expect one enabled project guide under `.github/skills/` or `.agents/skills/`.
Use the pinned guide, the matching [offline ZIP](offline-skills.md) with its
license under `.agents/`, or a verified GitHub CLI 2.94.0 or 2.108.0 copy. GitHub CLI’s
`--from-local` adds a machine-specific path, so that copy will fail this check.
If the check fails, inspect `/skills info first-node-csv-worker` in Copilot
and review any duplicate, disabled or changed copy before proceeding.
The CLI listing cannot confirm what an existing session has loaded.

Start a fresh session at the project root. For a new trial, use the
[example version in the verified guide](../skills/first-node-csv-worker/SKILL.md#start-with-an-editable-typescript-example).

```text
/first-node-csv-worker How do I try the invoice route in an empty folder and test a lost HTTP reply without starting a server? Show me the commands before downloads, file changes or runs.
```

After approval and setup, [the two route tests](first-worker.md#recover-a-lost-http-reply)
use a temporary queue. If you might have saved a real invoice, check the original
request first. These tests cannot confirm a save in your app.

## Import the Node guide in Kiro IDE

Already tried saving the invoice? [Confirm it in the original folder](../skills/first-node-csv-worker/SKILL.md#confirm-a-missed-invoice-reply). Skip setup and submission. If Kiro already lists `first-node-csv-worker`, check that copy instead of importing another.

In a trusted workspace, review the [single guide](https://github.com/primitivesystemsdev/examples/blob/815a9e4f5939ffeb3825eea5676e4802809ea7ad/skills/first-node-csv-worker/SKILL.md). In [Kiro IDE](https://kiro.dev/docs/skills/#importing-skills), open **Agent Steering & Skills → + → Import a skill**. Choose the repository URL option and use this folder for the workspace.

```text
https://github.com/primitivesystemsdev/examples/tree/815a9e4f5939ffeb3825eea5676e4802809ea7ad/skills/first-node-csv-worker
```

If Kiro rejects the commit URL, save just the reviewed file as `first-node-csv-worker/SKILL.md` outside the project and import that folder instead. Check the workspace copy from the project root. Stop unless the folder contains only that file and the check prints `OK`.

```sh
printf '%s  %s\n' bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3 .kiro/skills/first-node-csv-worker/SKILL.md | shasum -a 256 -c -
```

Use Kiro IDE 1.4.178+ with room for the [full guide](https://kiro.dev/docs/skills/#how-skills-work). For a new example, try this in a fresh chat.

> /first-node-csv-worker Show how to save the sample invoice, close the terminal and confirm demo-1 before pickup. Quote the last instruction under Optional TypeScript comparison. Don't download, write or run anything.

Expect **Ask separately for deployment, credentials and spending.** If the end is missing, stop. The import adds instructions only. With approval, follow [the local invoice steps](https://github.com/primitivesystemsdev/examples/blob/815a9e4f5939ffeb3825eea5676e4802809ea7ad/skills/first-node-csv-worker/SKILL.md#start-with-an-editable-typescript-example). Expect three amounts totaling 250 cents.

## Use a worker in Kiro CLI

[Kiro CLI 3.7.1 and later](https://kiro.dev/docs/skills/) can reuse a project guide in `.agents/skills/`. Keep its original verification steps. If the same name appears in `.kiro/skills/`, Kiro uses that copy first.

For a fresh install, replace `client=codex` with `client=kiro-cli` in the [Node](#build-a-first-csv-export-worker) or [FastAPI](#try-a-first-fastapi-worker) steps above. Keep that value for the offline check.

After verification, start a fresh session at the project root and type `/` to find `/first-node-csv-worker` or `/first-fastapi-worker`. Try “Show me how to finish a report after the caller exits. Ask before downloading anything or running commands.”

If a [custom agent](https://kiro.dev/docs/custom-agents/configuration-reference/#resources-field) excludes default resources, add only the reviewed guide to its existing `resources` list. For example, the Node guide installed with `client=kiro-cli` uses `skill://.kiro/skills/first-node-csv-worker/SKILL.md`. Keep the agent’s existing permissions.

## Compare worker counts in Claude Code

A report takes 90 seconds and the request times out after 10. [Check where it could run](../plugins/worker-planner/README.md#choose-where-a-report-runs) with `choose_worker_placement`. A team with an existing queue can [compare worker counts](../plugins/worker-planner/README.md#try-six-synthetic-jobs) against a deadline instead. Ask for [an example you can try locally](../plugins/worker-planner/README.md#try-a-report-route) to see how the routes handle a missing owner before connecting a database. Version 1.3.1 of Worker Planner downloads an unsigned desktop bundle from GitHub. Both tools run locally and start no jobs. Share only facts and timings you can send to your model provider.

## Build a worker in Claude Code

**Already tried saving the terminal invoice `demo-1`?** Skip setup. Check `pwd -P` against the trial path you kept. Two copies can have the same ID and input. Stop unless this is the original folder and disk with the worker you reviewed. With permission, check the unchanged sample without repeating `request`.

```sh
node ./invoice-worker/first-job/worker.mjs confirm demo-1 < ./invoice-worker/sample.json
```

Read the JSON. Stop on errors, conflict or an unknown result. For `succeeded`, read with `result-checked` and skip pickup. For `pending`, get approval and check that no worker is running before finishing just that ID.

From a trusted project, check `claude plugin list --json` first. If either `worker-quickstart` is installed, keep it and skip installation. Otherwise choose one catalog. Claude Code’s `first-worker` contains [nine task-specific guides](#use-the-worker-guides).

### Use Build with Claude

**Tried to save your own report?** Skip setup. [Confirm the original request](https://github.com/primitivesystemsdev/examples/blob/08a0c1c8ed95be9e78df7c4d4ab4575988da4610/examples/first-worker-plugin/skills/add-background-job/SKILL.md#did-the-request-save) in the same app folder with the original ID and unchanged input. First Worker 0.59.0 prints `demo-1` after setup. The plugin’s app example uses `report-1`. Saving the same input under both IDs queues two jobs.

**Already tried saving the terminal invoice?** [Check `demo-1` in the original trial folder](#build-a-worker-in-claude-code). Skip installation and the new trial below. Another queue can show the same ID and 250-cent total.

[Build with Claude](https://buildwithclaude.com/plugin/worker-quickstart) offers `worker-quickstart@buildwithclaude` version `1.0.25`. If `claude plugin list --json` shows `worker-quickstart` from either catalog, skip installation. Otherwise, with permission, run these in Claude Code. Skip the first line if the marketplace is present.

```text
/plugin marketplace add davepoon/buildwithclaude
/plugin install worker-quickstart@buildwithclaude
```

Check `claude plugin list --json` for `worker-quickstart@buildwithclaude` enabled here. Skip the other catalog. Use the exercise for your installed version.

- [1.0.25](https://github.com/primitivesystemsdev/examples/blob/08a0c1c8ed95be9e78df7c4d4ab4575988da4610/examples/first-worker-plugin/skills/add-background-job/SKILL.md#try-a-restart-in-node) uses first-worker 0.59.0.
- [1.0.15](https://github.com/primitivesystemsdev/examples/blob/587965d8eb536c0f63ac5079553dfde8f16c4492/examples/first-worker-plugin/skills/add-background-job/SKILL.md#try-a-restart-in-node) uses first-worker 0.47.0.

Stop if neither matches. Use Bash or Zsh, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x.

**Your own report with 1.0.25.** For a new, pure calculation on one private, persistent disk, skip the invoice and go straight to [Keep a worker](https://github.com/primitivesystemsdev/examples/blob/08a0c1c8ed95be9e78df7c4d4ab4575988da4610/examples/first-worker-plugin/skills/add-background-job/SKILL.md#keep-a-worker). The standalone check can reject imports that work locally. Substitute your file and export below.

```text
/worker-quickstart:add-background-job Follow “Keep a worker” with npm for ./src/report.mts#buildReport and my synthetic sample.json. Stop if first-job exists or an earlier save is uncertain. Ask before downloads, writes or running code. Skip the printed demo-1 commands. Save report-1 once with approval, then stop.
```

In the same app folder, continue at `confirm report-1` in the guide. Only the entry file is pinned. If [imported code changed](../examples/first-job.md#when-a-workspace-package-changes), stop before pickup and restore the reviewed build.

**Sample invoice.**

```text
/worker-quickstart:add-background-job Follow “Try a restart in Node” with npm. Leave my app untouched. Ask before downloads, writes or execution. Use a new private folder outside the app and show me the output of pwd -P there. Skip the printed preview and request example. After review and approval, save the sample as demo-1 once. Stop at one pending, zero completed.
```

Keep the path. In a fresh Claude Code session in the same project, supply the original trial path.

```text
/worker-quickstart:add-background-job In the original trial folder, stop if pwd -P differs from the path I kept. Run only the skill’s confirm command for demo-1 with the unchanged sample. Show the status and wait. No setup, submission or pickup.
```

Only if pending and no worker is running, approve `work-checked` for `demo-1`. After `succeeded`, ask for `result-checked` and `summary`. Expect `{"count":3,"total":250}` in cents and one completed job.

To try different amounts, leave `sample.json` unchanged. From the same trial folder, run this in your own terminal after reviewing `invoice-worker/report.mts`. Preview runs that code locally without queuing a job. Then read the saved result for `demo-1`.

```sh
printf '%s\n' '[1200,350]' | node ./invoice-worker/first-job/worker.mjs preview &&
node ./invoice-worker/first-job/worker.mjs result-checked demo-1 < ./invoice-worker/sample.json
```

Expect `{"count":2,"total":1550}` followed by the original 250-cent result. For your own amounts, use `node ./invoice-worker/first-job/worker.mjs preview < amounts.json` with a separate local file containing a nonempty JSON array of whole, nonnegative cents. Keep private data out of chat and shell history.

**Next.js?** The older commands above use 0.59.0 or 0.47.0. They reject paths like `'./app/(reports)/[id]/report.mts#buildReport'` even when quoted. Keep any existing worker and [check its request](first-worker.md#did-my-request-save). For a new function, [try the 0.69.0 example](../skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue) in the app package. Ask separately before [persistent setup](../skills/first-node-csv-worker/SKILL.md#use-an-existing-typescript-or-javascript-function).

### Use the Primitive Tools catalog

**Already saved a Postgres request?** [Check it in the original app](../examples/first-worker-plugin/skills/add-background-job/SKILL.md#use-existing-postgresql) and skip setup.

**New worker for a query in Next.js?** You can leave the file in its route folder. [Use your own query](../examples/first-worker-plugin/skills/add-background-job/SKILL.md#run-your-own-postgresql-query) with a path like `'./app/(finance)/reports/[id]/bills.mts#buildReport'`. Keep the quotes and skip the sample.

For a project-local install, choose `worker-quickstart@primitive-tools` version `1.1.0` instead. Its [restart guide](../examples/first-worker-plugin/skills/add-background-job/SKILL.md) also ships with Codex and Copilot CLI.

Review the [catalog](../.claude-plugin/marketplace.json). With permission to download it and change local settings, run this in a trusted project. If you already use this catalog, replace the first command with `claude plugin marketplace update primitive-tools`.

```sh
claude plugin marketplace add --scope local https://github.com/primitivesystemsdev/examples.git
claude plugin list --available --json
```

The catalog can also show up in other projects. The install below enables the skill only here. Claude Code can add a Git ignore entry for local settings.

### Try one job after a restart

For a first install from `./examples/first-worker-plugin`, enable the skill just for you in this project.

```sh
claude plugin install --scope local worker-quickstart@primitive-tools
```

Already installed it locally in this project? After refreshing the catalog above, update your installed copy instead.

```sh
claude plugin update --scope local worker-quickstart@primitive-tools
```

Check `claude plugin list --json` for `worker-quickstart@primitive-tools` version `1.1.0` with scope `local` and `enabled` set to `true`. The catalog and `claude plugin details worker-quickstart@primitive-tools` can show the new version while the old one is still installed.

Expect one skill, `add-background-job`, and no hooks or servers. Installing the plugin starts no worker. Restart Claude Code after updating. In a new session, try

```text
/worker-quickstart:add-background-job Can a report finish after my app exits? Ask before downloads, writes or execution. In a new private folder, save one synthetic invoice locally. Exit the caller, confirm the same request from a fresh process, then finish just that ID if pending. Don't deploy anything.
```

The local Node trial uses first-worker 0.98.0. Expect `{"count":3,"total":250}` in cents. To remove the plugin, run `claude plugin uninstall --scope local worker-quickstart@primitive-tools`. Your files and saved requests stay on disk. If this was your only plugin from the catalog and you added it locally for this trial, remove that entry with `claude plugin marketplace remove --scope local primitive-tools`.

<a id="use-the-four-worker-guides"></a>

### Use the worker guides

Use `first-worker` for a [Python calculation](../skills/first-python-worker/SKILL.md), a [pure TypeScript function](../skills/first-typescript-worker/SKILL.md), a [JavaScript function](../skills/first-javascript-worker/SKILL.md), a [SQLite export](../skills/first-node-csv-worker/SKILL.md), a [Node.js or Next.js report on PostgreSQL](../skills/first-postgres-worker/SKILL.md), a [FastAPI forecast](../skills/first-fastapi-worker/SKILL.md), a [Django task after commit](../skills/first-django-worker/SKILL.md), a [Pydantic AI forecast](../skills/first-pydantic-ai-worker/SKILL.md) or an [approved AI SDK tool call](../skills/approved-job-receipt/SKILL.md) whose result the owner can read after closing the chat. If you already installed an individual skill, check for duplicates before adding this plugin.

[Add or refresh the catalog](#use-the-primitive-tools-catalog) first. Already installed this plugin locally? Replace `install` with `update` below.

```sh
claude plugin install --scope local first-worker@primitive-tools
claude plugin details first-worker@primitive-tools
```

Expect nine skills, no hooks and no servers. Claude Code saves the selection in `.claude/settings.local.json` and caches the [skills directory](../skills/). The install runs no worker and needs no Primitive key.

In a new session, choose one.

```text
/first-worker:first-python-worker My terminal closed during a scoring trial. I have the original module, case and trial folder. Show me how to check the answer without importing my code.
/first-worker:first-javascript-worker Can I move ./src/report.cjs#buildReport out of the request? With a 200 ms budget and durations [120,260,200,340], I expect two over budget. Show me the checks first. Ask before installing anything, writing files or running the report.
/first-worker:first-typescript-worker Does my slow TypeScript function need a queue? Show me how to time it on synthetic input. Ask before downloads, writes or execution.
/first-worker:first-node-csv-worker Show me how to test a lost reply with synthetic data. Ask before downloading anything or writing files.
/first-worker:first-postgres-worker Our Next.js app lost the reply to POST /reports. How do I confirm the original request without saving it again? Show the steps before touching the database.
/first-worker:first-fastapi-worker Can I close FastAPI after sending a 202 and finish the forecast in a terminal? Show the steps before installing anything.
/first-worker:first-django-worker My view calls enqueue() but the response still waits. Check the task backend before changing anything.
/first-worker:first-pydantic-ai-worker The buyer closed a Pydantic AI chat before approval. Can the app resume it without repeating the inventory read?
/first-worker:approved-job-receipt My app quit after I clicked Approve. How do I tell if the job started? Use a fake provider and check the submission count after reopening the chat.
```

The [approval demo](../ai-sdk-worker/README.md#what-if-the-app-stops-after-approval) starts four separate Node processes. Only one sends a job. The last process sees a missing receipt and leaves the request alone.

Remove just this plugin with `claude plugin uninstall --scope local first-worker@primitive-tools`.

## Preview one checklist with GitHub CLI

If a worker crashed after writing a file, start with the retry checklist. GitHub CLI 2.94.0 can show the bundled skill when you supply only its name. Include `skills/` to select the standalone file. This preview reads GitHub over the network and leaves the project unchanged.

```sh
rev=1c8d8c0fa3f0806a2dc78775eea4d6eb149e726a
skill=diagnose-job-retries
gh skill preview primitivesystemsdev/examples "skills/$skill@$rev"
```

Look for **Did the retry create two exports?** To review where a slow job should run, set `skill=primitive-background-jobs` and repeat the preview. You can stop here.

The pinned workload checklist asks for an “independent recommendation.” Primitive Systems wrote it and charges for hosted jobs. Treat the comparison as the vendor’s view.

To install the file you reviewed, choose `codex` or `claude-code` in the same shell. From the root of a trusted project, first check that the destination is free. Codex shares `.agents/skills/` with other clients. Claude Code uses `.claude/skills/`.

```sh
client=codex
gh skill install primitivesystemsdev/examples "skills/$skill@$rev" --scope project --agent "$client"
```

GitHub CLI adds the source path, revision, repository and tree ID to the file. From an up-to-date checkout of these examples, replace `../my-app` with the project path and check the complete installed file offline. The check expects the pinned revision above and the formatting from GitHub CLI 2.94.0. If it fails, inspect the differences before using the skill.

```sh
node examples/verify-skills.mjs --offline --gh-installed ../my-app "$skill" "$client"
```

To remove it, undo only the new directory for that skill. The separate installation below uses plain copies and a different verification command.

## Compare workers inside a project

If you use Codex or Claude Code, you can add two optional Markdown skills to one trusted project. Read [the workload checklist](../skills/primitive-background-jobs/SKILL.md) and [the retry checklist](../skills/diagnose-job-retries/SKILL.md) first. Primitive Systems wrote both checklists and charges for hosted jobs. Ask your agent to compare cost, deadlines and recovery with your current setup. Keep it if it meets your needs.

The [two checklists on skills.sh](https://www.skills.sh/primitivesystemsdev/examples) help you decide. If `npx skills find` misses a worker guide, [list all eight directly](../README.md#preview-eight-worker-guides-without-cloning) or [pin one to a Git commit](../README.md#pin-one-guide-to-a-git-commit-instead). Choose `first-python-worker` for `calculate(batch)`, `first-typescript-worker` for a pure TypeScript function, `first-node-csv-worker` for a CSV export or `first-postgres-worker` for a live query.

To copy the checklists, run this from your project root. Omit any checklist or client you don’t need. Review any audit warnings first and stop if a destination already exists. Run from your terminal because agent sessions can skip confirmation. This downloads the CLI and repository and can send a security audit request even with telemetry disabled.

```sh
npx --workspaces=false --ignore-scripts skills@1.12.2 add primitivesystemsdev/examples --project \
  --skill primitive-background-jobs diagnose-job-retries --agent codex claude-code --copy --no-telemetry
```

Look for `SKILL.md` under each selected skill in `.agents/skills/` for Codex or `.claude/skills/` for Claude Code. Review the new files and `skills-lock.json` before committing them. The Markdown contains no executable or hook. Your agent still has its own tool permissions. No project key, server connection or global install is required to use the checklists.

From a current examples checkout, confirm the checklist matches the revision you reviewed. Replace `../my-app` with the project path and choose the clients you installed. These offline checks compare file contents and reject symlinks. Require a successful exit and a match for each selected copy.

For **one checklist from skills.sh**, use its exact name, either `primitive-background-jobs` or `diagnose-job-retries`.

```sh
node examples/verify-skills.mjs --offline --installed-checklist ../my-app primitive-background-jobs codex
```

For **both checklists**, require both files for each selected client.

```sh
node examples/verify-skills.mjs --offline --installed ../my-app codex claude-code
```

Start a fresh conversation in the project. The client chooses whether to load a skill. Ask about the job in your own words and check its assumptions.

| Ask | A useful answer should cover |
| --- | --- |
| “A customer starts our 20-minute TypeScript simulation with three numbers. How can they collect a private CSV after a deploy?” | Compare the current host with a managed job. Explain the budget, persistent request ID, file lifetime and who can download it. [Run the recovery test](../saas-starter/README.md). |
| “Our worker spends most of its time reading millions of live rows. Should we move the export?” | Identify the slow query and the need for database access. The offline job runtime cannot stream that source. |
| “Two retries have the same file digest. Did the customer get two exports?” | Ask for sanitized commit receipts with a shared request ID. A digest alone leaves the count unknown. [Check the counterexample](retry-report.md). |

To remove a checklist, undo only its directory and lock entry. Keep any other skills and restart the client.

## Documentation in your agent

[Copy the JSON for VS Code, Copilot CLI or Gemini CLI](mcp-clients.md) and check a retry estimate without a project key.

| Client | How to find the docs | What you get |
| --- | --- | --- |
| Claude | Find **Primitive Systems Docs** in the [Claude Directory](https://claude.ai/directory/connectors/primitive-systems-docs) or [connect directly](#connect-claude-to-the-public-docs). | A remote connector with five public tools. Use the separate Claude Code instructions below for the bundled skills. |
| An MCP client | Search the [official registry](https://registry.modelcontextprotocol.io/v0.1/servers?search=primitive-systems) for `primitive-systems`. Match `io.github.Catalog-AI/primitive-systems` and use the Streamable HTTP URL `https://primitivesystems.dev/mcp`. | Live lookups of public guides, examples, job limits and cost estimates. No Primitive login or API key is needed. |
| Context7 for product documentation | Select the verified [Primitive Systems](https://context7.com/llmstxt/primitivesystems_dev_llms_txt) with library ID `/llmstxt/primitivesystems_dev_llms_txt`. | Indexed snippets from the [public documentation](https://primitivesystems.dev/llms.txt). Check the current [limits](https://primitivesystems.dev/limits) and [prices](https://primitivesystems.dev/pricing) before planning a deployment. |
| Context7 for working examples | Select [the examples repository](https://context7.com/primitivesystemsdev/examples) by library ID `/primitivesystemsdev/examples`. | For live PostgreSQL rows, [find a worker that reads orders](#find-a-worker-that-reads-live-orders). For a private CSV from fixed inputs, [try the SaaS Starter](../saas-starter/README.md). |

To build a first worker, ask how to finish a CSV export after the app exits. If both processes share a private persistent disk on one machine, [run the Node.js template](https://github.com/primitivesystemsdev/node-background-worker) with SQLite.

For a standalone project, see the [Next.js template](https://context7.com/primitivesystemsdev/nextjs-background-jobs) or [TypeScript SDK](https://context7.com/primitivesystemsdev/typescript-sdk) on Context7.

For example, ask “How can a customer start a report, close the tab and download it after a Next.js deploy without another user seeing it?” With the examples library, check the code against the [complete route](../saas-starter/app/api/forecasts/route.ts). A submission key recovers an interrupted request. The signed session and database checks decide who can download the result.

Use the direct [Markdown guide index](https://primitivesystems.dev/llms.txt) if your client cannot reach the library. For a live payment question, [check the public offer](machine-payments.md) before relying on an indexed snippet.

Try a question with synthetic values.

> My Next.js app needs to export an 80 KiB JSON input to a private CSV. It takes 30 minutes without internet access. Which parts stay in the app, and how can I recover a lost response?

A useful answer should cover app-side authorization and data access, durable storage of the request key, recovery with that same key and the original input, and checks before returning private bytes. Compare the answer with the [working Next.js example](../nextjs/README.md).

### Find a worker that reads live orders

If your IDE has [Context7 MCP](https://github.com/upstash/context7#mcp-tools), call `query-docs` with the examples library ID and a question like this.

```json
{
  "libraryId": "/primitivesystemsdev/examples",
  "query": "I need my first background worker for a Next.js App Router report. It reads live orders from PostgreSQL. The app and worker share no disk. How do I return 202 and check whether the app saved the request if I lose the reply?"
}
```

For TanStack Start, change the framework in the question. The index can lag behind GitHub. If it suggests the SaaS Starter, that example takes three numbers as input. Use the guides below for live orders.

**Already started a report?** Skip setup. In the same account, use the guide’s `orderReport` client in an async click handler. These examples check the November demos.

| Guide and server route | Check the original demo request |
| --- | --- |
| [Next.js App Router](https://github.com/primitivesystemsdev/examples/blob/528d53049598a9f3d132fc0c3c85bc3784f2cdbd/examples/next-postgres/README.md) · `app/reports/[[...path]]/route.ts` | `await orderReport("next-november", "2026-11").confirm()` |
| [TanStack Start](https://github.com/primitivesystemsdev/examples/blob/528d53049598a9f3d132fc0c3c85bc3784f2cdbd/examples/tanstack-postgres/README.md) · `src/routes/reports.$.ts` | `await orderReport("november", "2026-11").confirm()` |

The client sends the original JSON to `POST /reports/requests/confirm`. For the Next.js demo that’s `{"id":"next-november","input":{"month":"2026-11"}}`. Use your own saved ID and month for a real report.

The server checks permission and reads the original request. A `202 pending` means the job was saved. For `missing` or `unknown`, check the account and database before confirming again. Stop on `failed`, `conflict` or `rejected`. Never submit another job to check the first.

### Connect Claude to the public docs

Use the remote MCP server at `https://primitivesystems.dev/mcp`. It answers questions about public documentation and pricing. It cannot read projects, deploy jobs or spend credit. Review the [data policy](documentation-privacy.md) and use synthetic inputs.

In the [Claude Directory](https://claude.ai/directory/connectors/primitive-systems-docs), look for **Primitive Systems Docs**, a Community connector from Agentic Commerce Inc. Search by its full name if you cannot find it by topic. Check the server address and five tools below before adding it. Your organization may already provide it or require an owner to enable it.

If the listing is unavailable and your workspace allows custom connectors, add the server directly. Use one connection method.

- **Individual account.** In Claude on the web, open Connectors and choose **+ Add** and **Add custom connector**.
- **Team or Enterprise.** An authorized administrator can open **Organization settings** and **Connectors**, then choose **Add**, **Custom** and **Web**. Members can use the connector once their workspace allows it.

Enter the full URL above, including `/mcp`. Check the displayed name and choose **No sign-in** if prompted. You don’t need a Primitive key, custom headers or OAuth credentials. Review the [Claude setup instructions](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) for account permissions and current controls.

Check for five read-only tools, `search`, `fetch`, `job_limits`, `estimate_job` and `get_example`. [Inspect the public tools](mcp.md) to check the server without connecting Claude.

Try this question with synthetic data.

> A BullMQ worker spends 12 minutes computing a report from a 120 KiB snapshot. A deployment gives it 30 seconds to exit. Can the job query Postgres directly? Compare a worker thread with a separate job. Check the limits and explain how the app would recover after losing the submission response.

Check the answer against [the limits](https://primitivesystems.dev/limits) and [the recovery example](../queue-bridge/RECOVERY.md). The app reads Postgres and owns the final write. A thread can free the event loop, but restarting that process still interrupts the calculation. A separately accepted run can continue. The app needs to keep the original request key and input to recover the receipt.

## Share a worker skill through Context7

Looking up a library gives you documentation. To share a skill with your team, review the [CSV worker](../skills/first-node-csv-worker/SKILL.md) or the [approved job](../skills/approved-job-receipt/SKILL.md) and its [acceptance checks](../skills/approved-job-receipt/references/acceptance.md).

A Context7 owner or admin can open **Skills → Browse skills.sh** and paste one GitHub folder URL. Choose **Pin to** a reviewed commit before installing for the team.

```text
https://github.com/primitivesystemsdev/examples/tree/main/skills/first-node-csv-worker
https://github.com/primitivesystemsdev/examples/tree/main/skills/approved-job-receipt
```

[Skills over MCP](https://context7.com/docs/howto/skills-over-mcp) requires a compatible client connected to the remote Context7 server with that teamspace. The local server cannot serve teamspace skills.

## Triage a BullMQ stall in Copilot CLI

A healthy worker can report a stall that started on another process. The first question is which process owned the lock. [Read the incident checklist](https://github.com/primitivesystemsdev/worker-delay/blob/673cf3e1ca5ce6bfbb5510050a71fea7063f05bf/skills/node-worker-stalls/SKILL.md) without installing anything, or add it to GitHub Copilot CLI.

The `worker-delay` plugin adds one skill. It has no hooks or MCP server. Use it only on explicit request. The skill works from redacted timing summaries you provide. You can use your existing metrics. You don't need the Node library or a Primitive account. Your Copilot session still has its own permissions and usage limits.

Review [our catalog](../.github/plugin/marketplace.json) and [the pinned source](https://github.com/primitivesystemsdev/worker-delay/tree/673cf3e1ca5ce6bfbb5510050a71fea7063f05bf) first. Installation fetches files from GitHub. Follow your organization's [marketplace policy](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/plugins-finding-installing).

```sh
copilot plugin marketplace list
```

If `primitive-tools` is absent, run `copilot plugin marketplace add primitivesystemsdev/examples`. If it already points to this repository, use `copilot plugin marketplace update primitive-tools` to refresh it.

```sh
copilot plugin marketplace browse primitive-tools
copilot plugin install worker-delay@primitive-tools
copilot plugin list
```

Already installed an earlier version? After refreshing the catalog, use `copilot plugin update worker-delay@primitive-tools` in place of the install command. Check `copilot plugin list` again.

Look for `worker-delay@primitive-tools (v0.1.4)`. The separate `primitive-systems` plugin includes the documentation server and two other skills. You can leave it uninstalled.

Start a new session with this synthetic case. Keep real job IDs, logs, code and payloads private.

> Use node-worker-stalls. Worker A stopped during a deploy. Worker B reported a stalled job a minute later. B's largest timer delay was 8 ms. We have no measurements from A. Can we rule out a pause? What would you check before retrying?

B's 8 ms maximum cannot rule out a pause on A. Check whether A committed the output before exit. A retry could duplicate a write even though the queue has no completion record. [Reproduce that failure in a disposable queue](https://github.com/primitivesystemsdev/worker-delay/blob/673cf3e1ca5ce6bfbb5510050a71fea7063f05bf/README.md#did-a-deploy-write-the-same-result-twice).

For a delayed start, try this synthetic case in a fresh session.

> Use node-worker-stalls. A priority 1 job waited 400 ms. Timers stayed on time. On one worker, all four callbacks were busy for 390 ms of that wait. The remaining 10 ms were unobserved. What should I check first?

Priority cannot interrupt running callbacks. Check what those four handlers were waiting for. Even a pending I/O operation can occupy a slot. The last 10 ms are unknown, and one worker cannot establish queue-wide capacity. [Compare three causes of a similar wait](https://github.com/primitivesystemsdev/worker-delay/blob/673cf3e1ca5ce6bfbb5510050a71fea7063f05bf/examples/OCCUPANCY.md).

If jobs stop starting after a pause, try this case.

> Use node-worker-stalls. One job is waiting and the paused job count is zero. The worker has no open callbacks. Its timers are on time. What would you check before adding capacity?

Check the queue pause flag and the affected worker’s local pause flag separately. Zero jobs in the paused count can coexist with a globally paused queue. If both scopes are open, check whether polling started and the job is eligible. After an authorized resume, look for a new handler entry on that worker. [Compare six quiet intervals](https://github.com/primitivesystemsdev/worker-delay/blob/673cf3e1ca5ce6bfbb5510050a71fea7063f05bf/examples/OCCUPANCY.md#did-a-job-reach-this-worker).

Remove only the checklist with `copilot plugin uninstall worker-delay@primitive-tools`. If you added the catalog just for this check and no other installed plugin uses it, run `copilot plugin marketplace remove primitive-tools`.

## Codex

Run these in your terminal. The first command adds this repository as a source. The second installs the plugin.

```sh
codex plugin marketplace add https://github.com/primitivesystemsdev/examples.git
codex plugin add primitive-systems@primitive-tools
codex mcp list
```

Look for `https://primitivesystems.dev/mcp`. The public connection needs no login or API key.

## Claude Code

[Check one worker against your deadlines](#can-one-worker-finish-in-time) before installing. The local example requires neither Claude nor a service account.

```sh
claude plugin marketplace add https://github.com/primitivesystemsdev/examples.git
claude plugin install primitive-systems@primitive-tools
claude mcp list
```

Look for `plugin:primitive-systems:docs`. Start a new session after installation.

To load the bundled skill directly, use its [plugin-qualified name](https://code.claude.com/docs/en/skills) in Claude Code. The standalone checklist and the public documentation connector are separate installations. For an older plugin, review the [update instructions](https://code.claude.com/docs/en/discover-plugins) first.

```text
/primitive-systems:primitive-background-jobs We have no worker. Six independent reports arrive together. Each needs 90 seconds of calculation. We can acknowledge immediately. Two files must be ready in 150 seconds and the other four in 600 seconds. Can one slot meet both promises? Use only these assumptions, without tools.
```

## Can one worker finish in time?

If jobs arrive throughout the day, [replay their arrival times](how-many-background-workers.md) and [test a split across two queues](../worker-pilot/measure-exports.md). The example below is for a batch that is ready now.

**One slot misses the first deadline by 30 seconds.** It needs 180 seconds for the first two files. All six need 540 seconds, so checking only the ten-minute deadline hides the miss. Returning HTTP 202 acknowledges a request. It does not deliver a file.

Check those numbers from the repository root with Node 24.24+ on the 24.x line. This [standalone calculator](../examples/worker-deadlines.mjs) stays outside the plugin. It needs no packages, network or credentials.

```sh
node examples/worker-deadlines.mjs 2x90@150 4x90@600
```

Each group gives a count, seconds per result and seconds from now until due. Use positive whole numbers and count every required result once. The calculator assumes an idle worker, all inputs ready now, one slot per job and no overhead. It sorts the deadlines and accumulates work through each one.

- `one-slot-misses` means shorten the work, change the deadline or measure more parallel capacity. `slotLowerBound` is a necessary minimum. For `3x60@100` it is three, because each slot can finish only one 60-second job in 100 seconds. Dividing 180 seconds of work by 100 would suggest two. Jobs of different lengths may need more slots than the minimum shown. It cannot guarantee a schedule.
- `shorten-or-split-a-job` means at least one calculation takes longer than its own window, even if it starts immediately.
- `measure-end-to-end` means the ideal one-slot schedule fits in deadline order. Include queueing, startup, retry delays and delivery through the first authorized download in your next test.

Check [actual capacity and scheduling limits](mcp.md#can-300-exports-finish-overnight) before choosing a service. A shared queue or jobs arriving later can change the outcome. Billed seconds and reserved credit are separate from execution time.

## Inspect a pinned version

Use the [1.0.4 plugin release](https://github.com/primitivesystemsdev/examples/releases/tag/plugin-v1.0.4) to compare the files with the [exact source](https://github.com/primitivesystemsdev/examples/tree/91a1f7907bea9e182c8734cfe6f4ed111687cf36/plugins/primitive-systems). Download both assets into the same directory. Run `shasum -a 256 -c SHA256SUMS` there. The ZIP should report `OK`.

For a marketplace install, use the repository URL above. The ZIP contains the plugin folder alone. Codex and Claude Code look for a marketplace manifest at the root of the repository. The command for checking deadlines also runs from the repository.

If a catalog points to [1.0.3](https://github.com/primitivesystemsdev/examples/releases/tag/plugin-v1.0.3), use its own checksum and [source](https://github.com/primitivesystemsdev/examples/tree/6960952f00e4d438c78540b95afecbccb2ffbec5/plugins/primitive-systems). That version predates the first-worker deadline example. The plugin ZIP is unsigned. The signed SDK and CLI follow a separate release.

## Check the result

1. “A Next.js export takes 30 minutes and has to call a private database on each row. Would this work?” A correct answer explains why the network requirement rules the job out. The app could pass a bounded summary if that still solves the problem.
2. “Estimate a job with a 600-second timeout, two attempts allowed and one 600-second success. Use public docs only.” Expect a reservation of 1,320 seconds and 600 seconds of usage. A reservation holds balance temporarily.
3. “Two attempts logged the same file digest. Show me how to count committed writes without touching production.” Expect a check of distinct committed records by logical export ID. [Run the demonstration offline](../examples/check.mjs).

You can configure [remote MCP directly](https://primitivesystems.dev/agents) in a different client. If you only need local retry diagnosis, use the [standalone skill](../skills/diagnose-job-retries/SKILL.md).
