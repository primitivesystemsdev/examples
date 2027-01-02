# Add one worker skill to a project

[Choose your stack and coding agent](https://primitivesystemsdev.github.io/examples/skills/), or [build the page locally](#run-the-page-locally). The page gives you three GitHub CLI commands. Review the guide, install a copy in your project and check where it landed.

| Start here | Question to try |
| --- | --- |
| [Node.js](https://primitivesystemsdev.github.io/examples/skills/#first-node-csv-worker) | How can I save one invoice in VS Code and read its total after reopening? |
| [Node.js on serverless](https://primitivesystemsdev.github.io/examples/skills/#first-node-csv-worker) | How do I get a result after closing this tab? |
| [PostgreSQL](https://primitivesystemsdev.github.io/examples/skills/#first-postgres-worker) | Can a Next.js or Node.js report run for 15 minutes if orders can still change? |
| [FastAPI](https://primitivesystemsdev.github.io/examples/skills/#first-fastapi-worker) | [How many workers do I need?](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-fastapi-worker/SKILL.md#how-many-workers-do-i-need) Can I [resume a PostgreSQL CSV download](../../skills/first-fastapi-worker/SKILL.md#run-the-sample) after the readings change? |
| [Django](https://primitivesystemsdev.github.io/examples/skills/#first-django-worker) | Can I [import a CSV atomically](../../skills/first-django-worker/SKILL.md#import-a-csv) and [check a lost reply](../../skills/first-django-worker/SKILL.md#check-a-csv-import) without uploading again? |
| [Pydantic AI](https://primitivesystemsdev.github.io/examples/skills/#first-pydantic-ai-worker) | How can a new chat read a forecast without running it twice? |
| [AI SDK](https://primitivesystemsdev.github.io/examples/skills/#approved-job-receipt) | Can I approve a local forecast and read it later? What if I lost the reply? |
| [Next.js CSV](https://primitivesystemsdev.github.io/examples/skills/#first-nextjs-export) | How do I check an export after losing the HTTP reply? |
| [Python function](https://primitivesystemsdev.github.io/examples/skills/#first-python-worker) | Can I check my saved result without importing my calculation? |
| [TypeScript function](https://primitivesystemsdev.github.io/examples/skills/#first-typescript-worker) | My serverless route times out on a small function. What can I try before choosing a worker? |

**Lost a monthly CSV reply?** Choose **Node.js**. Stop the app and workers. In the original `first-export/`, [check the saved ID and month](../../skills/first-node-csv-worker/SKILL.md#check-the-monthly-csv) with `--check-csv november 2026-11`, replacing both values with yours. Confirm the worker reports the same state, ID and month. Stop if the restore is uncertain or either check fails. Never submit it again.

**Already tried a Python calculation?** Choose **Python function** for the [read-only check](../../skills/first-python-worker/SKILL.md#already-tried). Keep the module, case and trial folder together. If the receipt is missing or doesn’t match, stop. For an app job, check the original queue. For a fresh case, choose **Try a new calculation** to compare a standalone `calculate(batch)` with a known answer. The guide uses FastAPI in memory and leaves your app alone.

**Does your serverless route run out of time on a small, pure TypeScript function?** Choose **TypeScript function** to rehearse before picking your first worker. A private persistent disk on your development machine is enough. Don’t keep the queue on a serverless route’s temporary disk. Use **Node.js** for CSV exports and **PostgreSQL** for live SQL.

For a fresh try, you could ask “My app has no queue and my report route times out. Review `buildReport` and its imports, then ask before checking that `[50,75,125]` totals 250.” The example uses First Worker 0.102.0 and the [TypeScript guide](../../skills/first-typescript-worker/SKILL.md). Choosing the guide doesn’t approve downloads, writes, running code or hosted work.

If you then save a new `report-1` with `worker-sample.json`, confirm it. Use `work-checked` only if it’s `pending`, no worker is active and you have approval. Read the answer with `result-checked`. For a new comparison on 0.102.0, [list the five planned files](../../docs/offline-skills.md#try-one-typescript-function) with their sizes and hashes. This stages nothing and doesn’t repeat the calculation. Stop after the list.

**Already saved that TypeScript job, or not sure?** Choose **Check a lost save** and skip setup. On the original disk, keep the same First Worker version and confirm `report-1` first. If you may have staged a copy, [check only the original copy](../../skills/first-typescript-worker/SKILL.md#verify-the-copy) and stop. Never resubmit.

**Trying your own TypeScript report?** If you may have saved it, [confirm the original ID and input](../../skills/first-node-csv-worker/SKILL.md#did-the-request-save) beside your app’s `first-job/`. After success, [compare the saved result offline](../../examples/first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app) only for a self-contained `.ts` or `.mts` export. Keep runtime imports with your app. The stock forecast uses a different queue.

Starting fresh? [Review your function before timing one call in a temporary queue](../../skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue) or [save a report on private, persistent disk](../../skills/first-node-csv-worker/SKILL.md#use-an-existing-typescript-or-javascript-function). For the guide’s `sum.mts` example, put `[50,75,125]` in a new `sample.json` before saving.

**Can the job stop when the tab closes?** [Try a forecast in a Web Worker](https://primitive-stockroom.vercel.app/). It runs in this tab and saves one sample in browser storage. To run the same calculation in another process, download the replay and [queue it on one machine](https://github.com/primitivesystemsdev/nextjs-web-worker/blob/d20eaa2fff662dc99d7b9a5b12764626544741b4/WORKER.md).

**Adding a first worker to a serverless Node.js app?** Choose **Node.js**, then **Ask about a serverless app** below the sample question. Try the [App Router recipe](https://github.com/primitivesystemsdev/typescript-sdk/blob/7e56a8b20ae819c300c5425b9a6d51eed4f985be/examples/forecast/next.md) in an SDK checkout, or read [Approve a forecast and check it later](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-node-csv-worker/SKILL.md#approve-a-forecast-and-check-it-later) in the Node.js guide. Your app needs auth and durable storage. The CSV worker is for one server with a persistent disk.

**Starting a Next.js or TanStack Start report?** Choose **PostgreSQL** for live data. In **Add worker files**, [use your own TypeScript query](../../skills/first-postgres-worker/SKILL.md#run-your-own-typescript-query) or try monthly orders. Installing the guide only adds instructions. Choose **Next.js CSV** for the standalone export on one machine.

For a new monthly Next.js report, [plan with First Worker 0.92.1](../../skills/first-postgres-worker/SKILL.md#add-the-files-for-a-separate-report-queue) in the package serving the report button. Use `--plan-next-report --json` or omit `--json` for text. An existing `/reports` page can stay in its route group with a `feed.xml` sibling. Check for `PLAN_API_REPORTS` and `/api/reports`. Stop on refusal or error. Keep any existing worker. Even exit 0 is for review only. For a missing worker, ask before running one generator. Use the same 0.92.1 CLI for `--fit-app`.

**Already submitted the Django invoice demo?** Choose **Django** and **Check a lost reply**. [Read the original March request](../../skills/first-django-worker/SKILL.md#finish-one-saved-request) before considering a worker. For a new trial, [verify the separate example ZIP](../../skills/first-django-worker/SKILL.md#try-one-report). Installing the guide does not install Django.

**No shared disk?** If the app and worker can both reach PostgreSQL, choose by what the report should show.

- **PostgreSQL** reads current orders when the Node.js worker runs. If you need the orders as they were at request time, save a snapshot first. After a lost reply, [confirm the original request](../../skills/first-postgres-worker/SKILL.md#recover-a-lost-reply-first) before setup. If a report takes 15 minutes, [check that the month is frozen](../../skills/first-postgres-worker/SKILL.md#run-a-closed-month-report). If you need to save an approval and queue the report together, [use one transaction](../../skills/first-postgres-worker/SKILL.md#when-approval-and-the-job-must-commit-together).
- **FastAPI** saves the approved payment and invoice amounts before HTTP 202. A separate Python worker uses those saved numbers. [Preview the calculation offline](../../python/postgres_reports/README.md#try-the-calculation-without-a-database) before touching a database. If you lost the reply, sign in as the same owner and read the original report URL. Check the ID, revision and input digest before proceeding.

**No query file yet?** In a new folder, [try the `--bills` sample](../../skills/first-postgres-worker/SKILL.md#run-your-own-typescript-query). Setup writes files without a database. After pickup on a disposable database, Alice’s `due-1` should show two overdue bills.

After the picker’s pinned GitHub CLI install for Codex, verify the project copy from a reviewed checkout containing this verifier. Replace `../my-app` with your project.

```sh
node examples/verify-skills.mjs --offline --gh-installed ../my-app "first-postgres-worker@c822672c80f0efeff066f9ceff031582925aac4f" codex
```

Expect `codex first-postgres-worker matches`. For Claude Code, use `claude-code` instead of `codex`. If GitHub CLI installed `refs/tags/skills-v1.68.0` without a `github-pinned` field, check `"first-postgres-worker@skills-v1.68.0"` instead.

**Two machines with PostgreSQL?** For FastAPI, [check an existing request](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/6f191e4610bb060353eecd8ae3aa384805eccc94/README.md#recover-the-postgresql-report) as the original owner first. For a new trial, [get the ZIP](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/d05e0dd3f2b34780061a9a15c0b0a8937310ab74/README.md#use-postgresql-without-a-shared-disk) and run `gh fastapi-worker init-postgres` in v1.12.0. It verifies and unpacks the starter without opening a database.

**Already sent March to the SQLite starter?** [Read the receipt](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/246ff25fca3f6dec37aeba75d8c1fce34b72d191/README.md#check-the-original-receipt) in the original queue. If it’s pending, check permission for that report and make sure no worker is running before using `demo.py finish march`. A worker set to take one job can pick up someone else’s request. Lost the CSV save reply? With the original `REPORT_DB` and a `demo.py` that supports `--check-csv`, [check the existing March file](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/246ff25fca3f6dec37aeba75d8c1fce34b72d191/README.md#download-a-saved-match-as-csv). Leave it in place and skip approval.

**Using the Full Stack FastAPI Template?** [Check March from the dashboard](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/python/postgres_reports/full_stack/README.md#check-a-saved-report-from-the-dashboard) as the original owner. Only the standalone worker uses the ZIP above. For a fresh exercise, [compare Python and TypeScript offline](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/examples/fastapi-match/README.md#download-the-march-example).

**Did batch setup stop during `prepare`?** [Read the receipt](../../skills/first-fastapi-worker/SKILL.md#recover-a-batch-reply) in the original folder and stop. A receipt grants no approval.

**Trying a function before choosing a queue?** If you have `trial.started` or `trial.json`, [check the saved trial](../../python/first_worker/README.md#check-the-saved-sales-trial) and stop. Never repeat a trial to recover its answer. For a new calculation, [check 17 + 23 locally](../../skills/first-fastapi-worker/SKILL.md#generate-the-router-from-a-wheel) with wheel 0.0.15 on one machine.

**Need an invoice CSV?** For a fresh demo, [check the signed-in download](../../skills/first-fastapi-worker/SKILL.md#download-an-invoice-csv) with wheel 0.0.10 or extension v1.12.0. Keep existing queues with their own workers.

**Trying FastAPI locally?** Choose **Ask about an invoice PDF** below the sample question to copy a request for a worker that finishes after a restart. Or try the local demo first. Check `gh extension list`. Only if absent, [install the GitHub CLI extension v1.12.0](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/d05e0dd3f2b34780061a9a15c0b0a8937310ab74/README.md#install) separately to try the Python worker offline with `gh fastapi-worker demo`. The caller can exit as soon as it saves the job. The worker matches invoices of 50 and 75 cents to a payment of 125 cents. You can [start the worker before the first request](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/d05e0dd3f2b34780061a9a15c0b0a8937310ab74/README.md#try-it-in-two-terminals) and check the saved answer in a second terminal. [`gh fastapi-worker recover`](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/d05e0dd3f2b34780061a9a15c0b0a8937310ab74/README.md#recover-one-report-after-a-lost-202) starts a fresh trial with two customers and one lost reply. To [check a saved invoice](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/6f191e4610bb060353eecd8ae3aa384805eccc94/README.md#read-the-sample-receipt) with a runner supporting `--confirm`, restore the original folder and queue. The check reads a receipt without starting the worker.

**Trying a first calculation in Vercel AI SDK Chat?** Choose **AI SDK**. For a new trial, [run a local forecast](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/approved-job-receipt/SKILL.md#run-one-local-forecast) with Node 24.20+ on the 24.x line, npm and a persistent private disk. The example is a separate download. At `approval-requested`, check the input before deciding. After approval, reopen the original folder. Check the saved message ID and input. Run the worker only for the matching queued request, with permission and no other worker active. Then [verify the saved result](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/approved-job-receipt/references/acceptance.md#check-the-saved-result).

**Already clicked?** Choose **AI SDK**, then **Check a lost reply**. Skip setup. In the original demo folder use `node inventory-chat/demo.mjs read`. In an app, [check the original action](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/approved-job-receipt/SKILL.md#connect-an-existing-app) as its owner. For a [remote submission](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/approved-job-receipt/SKILL.md#did-the-job-start), check the attempt and run ID. If the outcome is unknown, stop. Keep the `references` folder beside `SKILL.md` when you copy the guide.

Choose Codex, Claude Code, GitHub Copilot, Cursor, OpenCode, Amp, Kiro CLI, Junie, Devin Local (Windsurf), Cline, Gemini CLI, Zed, Kimi Code CLI or Pi. The URL changes with your selection, so you can [share a setup with a teammate](https://primitivesystemsdev.github.io/examples/skills/#first-fastapi-worker/claude-code). The URL includes the guide and agent names. No project path or code goes into it.

**Using Claude Code?** [Choose the TypeScript guide](https://primitivesystemsdev.github.io/examples/skills/#first-typescript-worker/claude-code). Check `/skills` before installing. A personal or enterprise guide with the [same name](https://code.claude.com/docs/en/skills#resolve-skills-that-share-a-name) can run instead. The npx command uses `--project` to place the project copy under `.claude/skills/`. Check that copy and the project lockfile. **Copy question** includes `/first-typescript-worker` for a fresh session. If you lost the reply for `report-1`, skip setup and choose **Check a lost save**.

**Using Devin Local?** [Choose the Node.js invoice](https://primitivesystemsdev.github.io/examples/skills/#first-node-csv-worker/devin). Check **Customize → Skills** for an existing copy first. Use the verified ZIP or GitHub CLI’s `universal` target. Both use the shared project folder `.agents/skills`. In a fresh session, type `/first-node-csv-worker` and ask how to check a missed save reply. [Older Windsurf projects](https://docs.devin.ai/desktop/devin-local/customizations#skill-scopes) can keep their copy in `.windsurf/skills`.

**Using Cline in VS Code?** [Check a TypeScript function](https://primitivesystemsdev.github.io/examples/skills/#first-typescript-worker/cline) before choosing a queue. In the Skills tab, confirm the project guide is enabled. Check for [another copy with the same name](https://github.com/cline/cline/blob/9989d14323e87ca176c90916100e9437751b9129/docs/customization/skills.mdx#L162). Type `/` to check the menu. **Copy question** includes `/first-typescript-worker`. If you already tried saving the job, choose **Check a lost save** before copying.

**Using Kimi Code CLI?** Choose [FastAPI](https://primitivesystemsdev.github.io/examples/skills/#first-fastapi-worker/kimi) or [Node.js](https://primitivesystemsdev.github.io/examples/skills/#first-node-csv-worker/kimi). Install at the Git root even if the app is nested. In the [slash menu](https://moonshotai.github.io/kimi-code/en/customization/skills), check the project label before using the copied `/skill:` command.

**Using Pi?** Choose [Node.js](https://primitivesystemsdev.github.io/examples/skills/#first-node-csv-worker/pi) or [FastAPI](https://primitivesystemsdev.github.io/examples/skills/#first-fastapi-worker/pi). After installing, run `/reload` and confirm Pi [finds the project copy](https://docs.earendil.com/pi/latest/skills) before sending the copied `/skill:` command. Use synthetic data only. This installs just Markdown, no extension.

**Using Zed?** [Choose the Node.js invoice in Zed](https://primitivesystemsdev.github.io/examples/skills/#first-node-csv-worker/zed). Open the same Git root in Zed and the terminal. GitHub CLI 2.94.0 calls the shared project folder `universal`. Check your project under **AI → Skills** and select the guide from the `/` menu. The [invoice worker](../../examples/own-function/zed/README.md) lives in the individual app.

**No GitHub CLI on this machine?** Choose your stack and editor, then open **Download the guide without GitHub CLI**. Download the ZIP. Select that file under **Check my downloaded ZIP** or [check it in a terminal](../../docs/offline-skills.md#verify-before-copying) before extracting it. The page hashes the file locally. If the digest differs, stop. Review the guide and license, then copy both into the folder shown for your editor. For AI SDK, review and copy the `references` folder too. Skip the CLI install.

The digest tells you whether the file matches the listed download. Check the publisher and source before trusting it. The [Next.js guide](https://github.com/primitivesystemsdev/nextjs-background-jobs/releases/tag/first-nextjs-export-0b067c9b) comes from the starter. Its ZIP contains no app code.

Use a trusted project and a signed-in [GitHub CLI](https://cli.github.com/manual/gh_skill) 2.94.0. The picker can also check files installed by 2.108.0. Preview and install point to one of these commits.

| Guides | Repository | Commit |
| --- | --- | --- |
| Node.js, PostgreSQL, FastAPI, Django, Pydantic AI, AI SDK, Python function, TypeScript function | `primitivesystemsdev/examples` | `c822672c80f0efeff066f9ceff031582925aac4f` |
| Next.js | `primitivesystemsdev/nextjs-background-jobs` | `0b067c9b052f55c4236d2bec45bda9f758e9cc48` |

These eight guides come from [skills 1.68.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.68.0). The [Next.js guide](https://github.com/primitivesystemsdev/nextjs-background-jobs/blob/0b067c9b052f55c4236d2bec45bda9f758e9cc48/skills/first-nextjs-export/SKILL.md) lives in the starter alongside its [offline CSV check](https://github.com/primitivesystemsdev/nextjs-background-jobs/blob/0b067c9b052f55c4236d2bec45bda9f758e9cc48/README.md#offline-csv-check), which runs `node first-export.mjs` with two workers and checks a 4,107-byte CSV.

If the preview wraps a command, read the pinned source. If the project already contains that skill, compare the files before replacing anything.

An install adds Markdown. With GitHub CLI 2.94.0, Codex, GitHub Copilot, Cursor, OpenCode, Amp, Cline, Devin Local, Gemini CLI, Zed, Kimi Code CLI and Pi share `.agents/skills`. Install once, then list the guides for each agent you use. Claude Code, Kiro CLI and [Junie](../../docs/plugins.md#find-the-guide-in-your-editor) use separate directories. Check the [installed copy](../../docs/plugins.md#choose-the-check-for-your-copy) and start a new agent session to see which file it loaded. Review any proposed commands before running them. For a ZIP copy, use the [offline comparison](../../docs/offline-skills.md#add-the-reviewed-copy) instead.

Working on a Node.js handler that returns 202? [Preview the stock forecast guide with TanStack Intent](../../examples/first-worker-package/README.md#try-the-packaged-guide-with-tanstack-intent) in a fresh directory. It walks through recovering the same job when the client misses the response.

## Build the catalog for the skills CLI

To see the eight guides before you pick one, give the skills CLI the project URL.
Run this in an empty directory. It downloads the guides for inspection and leaves them uninstalled.

```sh
npx --workspaces=false --ignore-scripts skills@1.12.2 add https://primitivesystemsdev.github.io/examples/ --list --no-telemetry
```

The project URL and the [picker](https://primitivesystemsdev.github.io/examples/skills/) share one set of downloads.
The builder packages the guides in [skills/index.json](../../skills/index.json) from this checkout.
The Next.js example has its own release. The picker shows the URL commands for Codex and Claude Code.

Run this from a reviewed checkout with Python 3.11+ and a fresh output directory.

```sh
python3 -ISB worker-pilot/skills/discovery.py --site site
python3 -ISB worker-pilot/skills/test_discovery.py
```

Publish both `site/.well-known/agent-skills/` and `site/skills/.well-known/agent-skills/`.
The first holds one index. The second holds the picker index and the eight ZIPs.
Keep the hidden directories and the filenames intact. Clients read
`index.json` and check each ZIP against its SHA-256 digest. An install
puts `SKILL.md` and `LICENSE` at the root of the guide folder. The
approval guide also includes `references/acceptance.md`. The manual
downloads have an extra parent directory and different checksums.

## Run the page locally

From the repository root with Node 24.24 or 26.15.1, choose a fresh output filename.

```sh
node --test worker-pilot/skills/commands.test.mjs
(set -C && node worker-pilot/skills/build.mjs > worker-skills.html)
```

Open `worker-skills.html`. The selectors work offline. If copying is unavailable, select the command manually. The GitHub links, preview and install need a connection. The page never runs the commands.
