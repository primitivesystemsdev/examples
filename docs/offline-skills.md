# Transfer one worker skill offline

**Already have a reviewed checkout of this repository on the project machine?** [Copy one guide from it and check the copy](plugins.md). You don't need a ZIP or GitHub login.

When signed in, use the pinned GitHub CLI instructions for [Node](plugins.md#build-a-first-csv-export-worker), [Python](plugins.md#check-a-python-function-before-choosing-a-queue), [FastAPI](plugins.md#try-a-first-fastapi-worker), [Django](plugins.md#try-a-first-django-worker), [Pydantic AI](plugins.md#try-a-first-pydantic-ai-worker) or [Vercel AI SDK](plugins.md#did-the-approved-job-start). To transfer a guide to a new project without a GitHub login, keep these instructions available offline. You need Bash or Zsh, `shasum`, `unzip` and `cmp`.

[OpenClaw](#which-copy-can-my-openclaw-agent-see), [JetBrains Junie and Devin Desktop](#find-the-skill-in-your-editor) can read `.agents/skills/` in a trusted project. To add more than one guide, repeat the steps with each ZIP and its own digest.

## Choose one guide

**Closed AI SDK Chat after clicking Approve?** Skip setup. In the original inventory demo folder, run `node inventory-chat/demo.mjs read`. [Check the saved request](plugins.md#did-the-approved-job-start) before starting a worker or sending anything again.

**Lost a reply from a PostgreSQL report?** Check the saved request before setting anything up. Use the steps for [FastAPI](#try-fastapi-with-postgresql-offline) or [Node](#recover-a-missing-postgresql-reply). Don't send or approve it again.

**Does your Node report take about 15 minutes?** [Choose a PostgreSQL mode](#choose-a-postgresql-mode-before-sql) before you run any SQL.

**Next.js App Router** · Download `first-nextjs-export-0b067c9b.zip` and `SHA256SUMS` from [the Next.js starter release](https://github.com/primitivesystemsdev/nextjs-background-jobs/releases/tag/first-nextjs-export-0b067c9b). Check the ZIP against that list and keep its approved digest separately. The [guide](https://github.com/primitivesystemsdev/nextjs-background-jobs/blob/0b067c9b052f55c4236d2bec45bda9f758e9cc48/skills/first-nextjs-export/SKILL.md) covers a lost POST response and a private CSV download. To run the [offline CSV check](https://github.com/primitivesystemsdev/nextjs-background-jobs/blob/0b067c9b052f55c4236d2bec45bda9f758e9cc48/README.md#offline-csv-check), bring the starter too. [Skip to verification](#verify-before-copying).

For the other guides, check [the skills-v1.68.0 release](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.68.0) against [the reviewed source](https://github.com/primitivesystemsdev/examples/tree/c822672c80f0efeff066f9ceff031582925aac4f). Stop if the tag or selected asset is missing.

| Task | ZIP to transfer | Set `skill` to |
| --- | --- | --- |
| [Check a saved Python trial or compare one known answer](#try-one-python-function) | `first-python-worker-1.68.0.zip` | `first-python-worker` |
| [Rehearse a small TypeScript function that times out in a serverless route](#try-one-typescript-function) | `first-typescript-worker-1.68.0.zip` | `first-typescript-worker` |
| Serve a Node report over HTTP or recover a CSV from the original worker | `first-node-csv-worker-1.68.0.zip` | `first-node-csv-worker` |
| Add a long-running report to a Node, Next.js or TanStack Start app with PostgreSQL | `first-postgres-worker-1.68.0.zip` | `first-postgres-worker` |
| [Test a FastAPI calculation locally](#try-a-fastapi-calculation-locally) or resume a PostgreSQL CSV export | `first-fastapi-worker-1.68.0.zip` | `first-fastapi-worker` |
| Import an invoice CSV in Django with all rows committed together | `first-django-worker-1.68.0.zip` | `first-django-worker` |
| Pick up an approved forecast after a Pydantic AI chat closes | `first-pydantic-ai-worker-1.68.0.zip` | `first-pydantic-ai-worker` |
| Approve a local forecast in Vercel AI SDK Chat and check it after reopening | `approved-job-receipt-1.68.0.zip` | `approved-job-receipt` |

For a new report, the [1.68.0 PostgreSQL guide](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-postgres-worker/SKILL.md#run-your-own-typescript-query) offers two alternatives. Before going offline, prepare First Worker 0.76.0 for the `--bills` sample or 0.57.0 for `--report` with your own TypeScript query. The guide ZIP contains neither CLI. After an interrupted deploy, [check the original worker](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-postgres-worker/SKILL.md#recover-a-lost-reply-first) before running it. Keep the original queue.

| ZIP | SHA-256 |
| --- | --- |
| `first-python-worker-1.68.0.zip` | `823a5821b93f121de6383ef87492043e4e8ae2c126f031c56acd712886446e7c` |
| `first-typescript-worker-1.68.0.zip` | `c7b8d73805b052916afeb5ea894ebbaee00bf5022a612f18a2f4f7230f61f1d4` |
| `first-node-csv-worker-1.68.0.zip` | `9635d5ced10a3ae6a848f49b2d5f9f3f7a7d29243f742deb45211a1a72461c9c` |
| `first-fastapi-worker-1.68.0.zip` | `7350b0a6f1e0cad04ae710b325641698c9b9da0c51ddcc6088351db3aa4d1b48` |
| `first-django-worker-1.68.0.zip` | `f6fad8eea8f58bebc3e103b1690cae6673ccdfb99cd7f476cb00e97248f03ace` |
| `approved-job-receipt-1.68.0.zip` | `313ea78057af65ef66a05bdb2f7ad6fa97650969f6fab1791b851ab3d29ab98d` |
| `first-pydantic-ai-worker-1.68.0.zip` | `74617b8b61446c8b62a2ffd8af1f7131ada36c39670df08f3ab04fb86c54ce9c` |
| `first-postgres-worker-1.68.0.zip` | `9a67208fb8e07cb9449cc9742daa98c67e412aa5844d3b82089471237a588c35` |

**Trying the AI SDK forecast offline?** The ZIP includes `SKILL.md`, `references/acceptance.md` and the license. For a new trial, [prepare the separate demo and npm dependencies](../skills/approved-job-receipt/references/acceptance.md#start-in-a-clean-folder) before disconnecting. Keep the folder on a private, persistent disk. [Run one forecast](../skills/approved-job-receipt/SKILL.md#run-one-local-forecast) on Node 24.20+ within 24.x without an API key.

**Does your app already use PostgreSQL?** Choose a trial by what the worker should read. Each trial is a separate download from its guide.

- **The exact numbers someone approved, in Python** · Bring [`fastapi-postgres-worker.zip`](#try-fastapi-with-postgresql-offline). The API saves the approved invoice amounts with the request. The worker uses that saved copy.
- **The orders in your database now, in Node** · Bring [`postgres-worker.zip`](#test-the-postgresql-routes-offline). The request saves an ID and a month. The worker reads the current orders when it runs, so later edits can change the report.

### Choose a PostgreSQL mode before SQL

This choice is for the Node worker. You can make it without a database. Ask the data owner whether any order, payment or refund for that month can still change, in any account.

| Your report | What to use |
| --- | --- |
| Orders can still change | **Short mode.** The report and its save must finish well within five minutes. If it takes 15, make it shorter or wait until the month is frozen. |
| The month is frozen and the report takes about 15 minutes | **Closed-month mode**, on a new queue used only for frozen months. Each attempt must finish well within 30 minutes, including the save. |
| An approval must be saved with the report request | The separate [pg example](../examples/approve-report/README.md) or [Prisma 8 example](../examples/prisma-report/README.md). Each needs its own queue. Both use short mode and don't show a 15 minute report. |

A past month may not be frozen. A November order can still be refunded in December. Use a separate queue for each mode.

Know what you have before you disconnect.

- **In the PostgreSQL guide ZIP** · You get the guide and license. For `--bills`, save the [deployment checks for the sample query](https://github.com/primitivesystemsdev/examples/blob/19976c40ca19ed0f3ee6639505dc94ee412204ae/examples/postgres-report/README.md#check-a-worker-after-an-interrupted-deploy). For a custom `--report` worker, also save the [interrupted deployment checks](https://github.com/primitivesystemsdev/examples/blob/85e38840bd8394b1715c454681bde6f91a7f6b3e/examples/postgres-report/README.md#check-a-worker-after-an-interrupted-deploy) before disconnecting.
- **In `postgres-worker.zip`** · The Node worker, its web routes and sample orders. It has both short and closed-month modes.
- **Online examples** · The pg and Prisma approval code isn't in either ZIP. Save the pages you need, including the [Next.js setup for closed months](https://github.com/primitivesystemsdev/examples/blob/8ace752c2ad971720db350738067d478d43f908a/examples/next-postgres/README.md#run-a-15-minute-report-from-nextjs) and the [guide to keeping a worker running](https://github.com/primitivesystemsdev/examples/blob/8ace752c2ad971720db350738067d478d43f908a/examples/postgres-service/README.md).

For the full steps, read [Run a closed-month report](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-postgres-worker/SKILL.md#run-a-closed-month-report) in the guide.

### Check the source and bring what you need

Check the repository owner, release and source before trusting the download. Run `shasum -a 256` with the ZIP filename. Compare its digest with its row in `SKILLS-SHA256SUMS`. The separate `SHA256SUMS` covers the plugin. Record the approved digest through a trusted channel independent of the transfer. A digest confirms matching bytes. A checksum traveling with a ZIP cannot establish who published it.

#### Try one Python function

**Already tried it?** Skip setup. For an app job, read the original queue. For a local trial, keep the original module, JSON case and trial folder. With permission to read the files, follow [Already tried?](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-python-worker/SKILL.md#already-tried) with the original reviewed `trial.py` and CPython 3.11+. The check uses the standard library without importing the module. If `trial.json` is missing or doesn’t match, keep the folder and stop.

**New calculation?** [Verify the ZIP](#verify-before-copying) with `skill=first-python-worker`. It contains only the guide and license. Before disconnecting, with permission, prepare these separately.

- Save the [reviewed Python directory](https://github.com/primitivesystemsdev/examples/tree/f5c470743d4fa57eca057924566cf0afdbcbb467/python), including `own_calculation/trial.py`, `own_calculation/ranks.json` and `rank_report/score.py`. Set `src` to its absolute path.
- Use CPython 3.11+ with SQLite, FastAPI, Pydantic 2 and HTTPX. In a fresh private folder outside your app, [verify wheel 0.0.15 and generate the router](https://github.com/primitivesystemsdev/examples/blob/f5c470743d4fa57eca057924566cf0afdbcbb467/python/first_worker/README.md#check-your-own-calculation-from-a-wheel). Keep the unedited `report_jobs/` and the environment that passed all eight tests.

Review the imports and get permission to run the code. From that folder, use [the scoring case](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-python-worker/SKILL.md#run-the-example-once) once. Each query improves by 0.5. Expect `"change": 0.5` and a receipt in `rank-trial/trial.json`. Check the same folder if you lose the reply. For your own standalone `calculate(batch)`, work out one synthetic answer independently.

#### Try one TypeScript function

**Could the job have launched on a host?** Stop and check the original receipt and hosted run. Local files can’t tell you if a launch succeeded. Never submit again to check.

**Already saved the guide’s `report-1`, or not sure?** Skip setup and never resubmit. Return to the original project and disk with the same First Worker version, code and input. Stop if `first-job/requests.sqlite` is missing.

```sh
node first-job/worker.mjs confirm report-1 < worker-sample.json
```

Check the ID and status even on exit 0.

- **You may have staged a copy** · If `report-1` is `succeeded`, use [`--check-stage`](../skills/first-typescript-worker/SKILL.md#verify-the-copy) on the original copy only, with the First Worker version that staged it. Then stop, whatever the result. If `report-1` has any other status, stop.
- **You never staged one** · For `succeeded`, use only `result-checked`. For a matching `pending`, follow step 5 only with approval and no active worker. Otherwise stop.

For 0.94.0, use [the original guide](https://github.com/primitivesystemsdev/examples/blob/d011aa8aead8243e354d87e6e7b5112f13c87ac5/skills/first-typescript-worker/SKILL.md) for a staged copy. It has no `--plan-stage`. For 0.84.0, stop after `result-checked`. Stop if you’re unsure which version you used.

**Starting fresh?** You could ask “My app has no queue and my report route times out. Help me rehearse `buildReport` offline with `[50,75,125]`. Ask before writing files or running code.” A private persistent disk on your development machine is enough.

[Verify the ZIP](#verify-before-copying) with `skill=first-typescript-worker`. It contains only the guide and license. Before disconnecting, get approval for downloads and prepare Node 24.24+ on 24.x or 26.15.1+ on 26.x, npm 11, your app dependencies and `@primitivesystemsdev/first-worker@0.102.0`. If npm already has the package cached, replace `npx` with `npx --offline` in the guide. Stop if npm can’t find it locally.

**Empty npm cache?** Bring the [0.102.0 npm tarball](https://registry.npmjs.org/@primitivesystemsdev/first-worker/-/first-worker-0.102.0.tgz) with the ZIP. From the package that owns your function, set the absolute path and verify the file against this release. Stop on any error.

```sh
artifact="$HOME/Downloads/first-worker-0.102.0.tgz"
printf '%s  %s\n' ba9b999023aeb1a536dc17c7f290448efaea0d93c774480a7ae0484d367cb322 "$artifact" | shasum -a 256 -c -
```

In the same shell, replace the start of each `npx` command in steps 2–4 and the plan below, through `@primitivesystemsdev/first-worker@0.102.0`, with `npx --offline --workspaces=false --ignore-scripts --yes --package="$artifact" -- primitive-first-worker`. Keep the remaining arguments and input redirection. npm uses its local cache without adding a dependency to your app.

Open [Start fresh](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-typescript-worker/SKILL.md#start-fresh) in `SKILL.md`. In step 2, `--try-function` reviews `src/report.mts#buildReport` without importing it. Read the function and every import before approving step 3. It runs with your permissions. Stop if it needs a live database or network access. For `[50,75,125]`, expect `{"count":3,"total":250}`.

The timing trial discards its queue. Measure `calculationMs` with a realistic synthetic input in a separate file. Keep `worker-sample.json` unchanged. If the job must outlive the request, rehearse that with one approved `report-1` in step 4. Confirm the save. If it’s `pending` and no worker is active, get approval to finish it with `work-checked` in step 5. Read the answer with `result-checked`. In production, don’t keep this queue on a serverless route’s temporary disk.

**Planning a new comparison?** Use this only for a finished `report-1` saved with 0.102.0 and never staged. Stay in the original package, keep the same input and get approval to run the cached CLI.

```sh
npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.102.0 --plan-stage report-1 measure --timeout-seconds 120 < worker-sample.json
```

Expect five paths with their sizes and hashes. The command stages nothing and doesn’t repeat the calculation. Stop after the list.

#### Node guide versions

Keep each approved guide with its own tools. The ZIP contains the guide and license only. The [OpenClaw check](#which-copy-can-my-openclaw-agent-see) supports the 1.68.0, 1.67.0, 1.66.0, 1.65.0, 1.64.0, 1.63.0, 1.62.0, 1.61.0 and 1.48.0 Node guides. To run an example offline, prepare only the tools named by that example before disconnecting.

**Already requested a CSV?** Stop the app and workers. Keep the original disk and `first-export/` together. If the restore is uncertain, stop. Missing results can look pending.

With First Worker 0.91.0 already approved and cached, [check the monthly CSV](../skills/first-node-csv-worker/SKILL.md#check-the-monthly-csv) offline. Use the original ID and month in place of `november` and `2026-11`.

```sh
npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.91.0 --check-csv november 2026-11
```

Expect exit 0 and `pending` or `succeeded`. Then run `node worker.mjs status november` with your original ID. Stop on any error or mismatch in state, ID or month. Skip setup and never submit the request again. For an older starter, [bring the helper and its SHA-256](first-worker.md#save-a-csv-from-an-older-starter) before disconnecting.

- [1.68.0](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-node-csv-worker/SKILL.md#check-the-monthly-csv) through [1.65.0](https://github.com/primitivesystemsdev/examples/blob/477a175fe79eac2cd0ccdc8f0798c83f68ae6815/skills/first-node-csv-worker/SKILL.md#check-the-monthly-csv) use First Worker 0.91.0 for the monthly CSV. Keep 0.69.0 for your app function and 0.51.0 for the invoice and staging examples.
- [1.64.0](https://github.com/primitivesystemsdev/examples/blob/463f024ddb6520c0d18bd9a12669a5294f955574/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue), [1.63.0](https://github.com/primitivesystemsdev/examples/blob/3528cab046c93267e6528d25b2e49f7101b54d13/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue), [1.62.0](https://github.com/primitivesystemsdev/examples/blob/d9ded0a0ba77cc338b1241db6f305124e98f57e8/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue), [1.61.0](https://github.com/primitivesystemsdev/examples/blob/3e40e585a299be2a6765c1b163f53e5ea1a826da/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue), [1.60.0](https://github.com/primitivesystemsdev/examples/blob/36e52e7ea4ad8879a5b1e62cfb9c34c33f01c2e2/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue), [1.59.0](https://github.com/primitivesystemsdev/examples/blob/66c57734a4958932611ff93790f4c15fbd9ab8c7/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue), [1.58.0](https://github.com/primitivesystemsdev/examples/blob/d3375a5286f49f19b29100d28a09fa6e4e60cb09/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue), [1.57.0](https://github.com/primitivesystemsdev/examples/blob/47d9889ee033aaef69d38627491bc24dd8dd6709/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue), [1.56.0](https://github.com/primitivesystemsdev/examples/blob/07dcf8139bfa14a3fd50f174980e72bed6ba1d0b/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue), [1.55.0](https://github.com/primitivesystemsdev/examples/blob/2844f9a65b415b469fcde20057f1b53e01878ded/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue), [1.54.0](https://github.com/primitivesystemsdev/examples/blob/8967ff467900ed97158f72746c2a035e652755b9/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue), [1.53.0](https://github.com/primitivesystemsdev/examples/blob/815a9e4f5939ffeb3825eea5676e4802809ea7ad/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue), [1.52.0](https://github.com/primitivesystemsdev/examples/blob/34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue), [1.51.0](https://github.com/primitivesystemsdev/examples/blob/4e4f286ee66088bc152a34d321043675c6d1cff9/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue) and [1.50.0](https://github.com/primitivesystemsdev/examples/blob/72c59e320719ce063c047ab6add305fd5f3c4b35/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue) use first-worker 0.69.0 to try a function and set up a local worker from a quoted Next.js path. The CSV and staging examples still use 0.51.0. Review every import and get separate approval before running code.
- [1.49.0](https://github.com/primitivesystemsdev/examples/blob/c61a24f63b6d7fa58e99e22439ad52ece924ffad/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue), [1.48.0](https://github.com/primitivesystemsdev/examples/blob/fc52429e6555ad75d935feee54ed264aa3e76416/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue) and [1.47.0](https://github.com/primitivesystemsdev/examples/blob/0b5a9e6134edd11edcfcf0a52fdc9aaefaddd4ae/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue) use first-worker 0.61.2 for `--try-function` and 0.51.0 for its other npm commands. Review every import and get separate approval before running code. `--timing` measures one call, including waits. Skip staging if your entry imports a helper.
- [1.46.0](https://github.com/primitivesystemsdev/examples/blob/6175c2f24b13a33bfbbb9f87a0e81e3489532afa/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue) uses first-worker 0.60.0 for `--try-function` and 0.51.0 for its other npm commands. Get permission to install and run the CLI before disconnecting. Review every import and ask separately before running app code. The trial uses a fresh temporary queue. For an earlier request, recover it in its original folder.
- [1.45.0](https://github.com/primitivesystemsdev/examples/blob/4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd/skills/first-node-csv-worker/SKILL.md) uses first-worker 0.51.0 for its npm commands. Its [VS Code invoice](https://github.com/primitivesystemsdev/examples/blob/4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd/skills/first-node-csv-worker/SKILL.md#run-a-first-typescript-worker-in-vs-code) uses gh-first-worker v1.19.0.
- **Earlier guides** such as [1.39.0](https://github.com/primitivesystemsdev/examples/blob/a5c707171dc189ed91200d9091129af3f9a1a26d/skills/first-node-csv-worker/SKILL.md) may need several packages. For 1.39.0 use first-worker 0.32.0 for `--where`, 0.29.0 for the temporary CSV retry, 0.30.0 to stage and compare a report from a named queue and 0.26.0 for other npm commands. Its VS Code invoice uses gh-first-worker v1.2.0. For any other version, check the commands in your own approved file.

**Using your own report with the 1.44.0 Node guide?** Its *Compare a staged copy offline* commands select the stock sample. Two queues can both have a completed `demo-1`. Before disconnecting, save the [0.51.0 comparison steps for your app](https://github.com/primitivesystemsdev/examples/blob/74208ece25f3e0a95ba1d68f6d0461596365be5c/examples/first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app). Stay beside the original `first-job/`, substitute your completed ID for `report-1` and keep the exact input. Check `jobs/calculation.ts` against your source before running it.

To return 202 from your app, [connect the generated route](../skills/first-node-csv-worker/SKILL.md#return-202-from-your-own-server). Save the sample invoice, close the terminal and return to the same directory. Confirm the original ID and input. Both `work-checked` and `result-checked` take the same file on stdin and stop if the bytes have changed. Expect 250 cents for three items. On macOS or Linux, you can also set a deadline for that one pickup. Its queue demo compares one to four workers against a deadline. It shows how to check whether Node can load your function before you save work. Its forecast example compares a local result with a separate copy of the job. If an invoice POST times out, check the original ID and ordered amounts before polling. Workers generated by 0.11.0 have command-line `confirm` but lack the HTTP confirmation route. Read the JSON from `confirm` because a conflict also exits 0. Keep earlier workers and their original queues together.

#### Try a FastAPI calculation locally

**Already have `trial.json` or `trial.started`?** Use the first lines of the FastAPI guide. You can also save [the read-only check](../python/first_worker/README.md#check-the-saved-sales-trial) before going offline. If the marker has no valid receipt, stop. Never repeat the trial to check.

Before disconnecting, save the separate [0.0.15 wheel](https://github.com/primitivesystemsdev/examples/releases/download/python-worker-1d814551/primitive_fastapi_forecast_demo-0.0.15-py3-none-any.whl) in an empty private folder. On that machine, use CPython 3.11+ with SQLite, Bash or Zsh and `shasum`. With permission, prepare a virtual environment in that folder.

```sh
umask 077
python3 -m venv .venv &&
  . .venv/bin/activate &&
  python3 -m pip install --only-binary=:all: fastapi==0.168.3 "pydantic>=2,<3" httpx==0.29.0
```

Stop on errors. In the same shell, follow [Generate the router from a wheel](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-fastapi-worker/SKILL.md#generate-the-router-from-a-wheel) in the verified 1.68.0 guide. Check the wheel digest and run all eight tests before editing. Copy the sales example and model from `report_jobs/README.md`. Run the guide’s timed check once beside `sales_request.py`. Expect 40 for owner 7, a 404 for owner 8 and a new `trial.json`.

The trial uses temporary SQLite on one machine. It needs no shared disk. For an API and worker on separate hosts, [try PostgreSQL](#try-fastapi-with-postgresql-offline). Keep existing requests with their original worker.

#### Python guides

For the CSV exercises, save the separate example and its dependencies before disconnecting. Choose [FastAPI and PostgreSQL](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-fastapi-worker/SKILL.md#run-the-sample) or [Django and SQLite](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-django-worker/SKILL.md#import-a-csv). The guide ZIP leaves out the runtime.

**Interrupted during prepare?** Keep the original folder and `calculation.sqlite`. Once earlier commands exit, [read the receipt](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-fastapi-worker/SKILL.md#recover-a-batch-reply) and stop. A revision can survive without a queue. For a new trial, [verify the separate batch ZIP](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-fastapi-worker/SKILL.md#try-one-batch-without-http) before going offline.

To [estimate the worker count](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-fastapi-worker/SKILL.md#how-many-workers-do-i-need), download and verify `report-workers.pyz` separately before disconnecting. Run `python3 -ISB report-workers.pyz --example` with Python 3.11+. Expect `"firstOnTimeSlots":3`.

For a fresh [HTTP calculation](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-fastapi-worker/SKILL.md#run-your-own-function), bring wheel 0.0.12 and its dependencies. If first startup stopped midway, keep the original folder and stop even at `ready`.

The [1.53.0 FastAPI guide](https://github.com/primitivesystemsdev/examples/blob/815a9e4f5939ffeb3825eea5676e4802809ea7ad/skills/first-fastapi-worker/SKILL.md#check-the-extension) pins gh-fastapi-worker v1.12.0. The [1.52.0 guide](https://github.com/primitivesystemsdev/examples/blob/34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8/skills/first-fastapi-worker/SKILL.md#check-the-extension) pins gh-fastapi-worker v1.11.0. The [1.51.0 guide](https://github.com/primitivesystemsdev/examples/blob/4e4f286ee66088bc152a34d321043675c6d1cff9/skills/first-fastapi-worker/SKILL.md#check-the-extension) pins gh-fastapi-worker v1.7.1. The [1.46.0 guide](https://github.com/primitivesystemsdev/examples/blob/6175c2f24b13a33bfbbb9f87a0e81e3489532afa/skills/first-fastapi-worker/SKILL.md#check-the-extension) pins v1.7.0. Bring the matching extension and README before disconnecting. Keep older installs with their own instructions.

For the [March CSV example](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-fastapi-worker/SKILL.md#start-an-editable-app), also bring the [editable starter](https://github.com/primitivesystemsdev/fastapi-background-worker/tree/98ea8d5a5eded610eb98538f5adff7a4557352ca) and prepare its locked demo dependencies before disconnecting. Keep an existing report with its original starter and database.

With [gh-fastapi-worker v1.6.1](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#install), try the Python worker offline with `gh fastapi-worker demo`. The caller can exit as soon as it saves the job. The worker matches invoices of 50 and 75 cents to a payment of 125 cents. To [try a worker that waits for requests](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#try-it-in-two-terminals), bring the extension (v1.2.0 through v1.6.1) and its README before disconnecting. To [try losing a reply](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#recover-one-report-after-a-lost-202), bring v1.4.0 through v1.6.1 and install FastAPI and Pydantic 2 ahead of time. `gh fastapi-worker recover` runs a fresh trial with two customers. For a saved v1.5.0 through v1.6.1 sample, keep the original folder and the printed queue path. Follow [the receipt check](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#read-the-sample-receipt) with the original approved inputs. The ZIP contains the guide and license only.

To [build an invoice PDF](../skills/first-fastapi-worker/SKILL.md#build-an-invoice-pdf), get the full starter at the linked commit. The worker saves a report with the minimum invoice count or a no-match result. A fresh app serves the same bytes after a restart.

For a new router, [verify wheel 0.0.15](../skills/first-fastapi-worker/SKILL.md#generate-the-router-from-a-wheel) and prepare FastAPI, Pydantic 2 and HTTPX before going offline. If the worker says an older release has pending jobs, keep the queue and return to the calculation revision on the receipt. For an app with existing handlers, also bring the approved `handoff.py` from the pinned starter if you need it. Some examples use earlier wheels. For the optional NiceGUI example, bring the [full starter](https://github.com/primitivesystemsdev/fastapi-background-worker/tree/e7f457261dff3d25f323044002b9c7bf89a3338c/nicegui_match) and its dependencies. Each skill ZIP contains only the guide and license.

For a [fresh invoice CSV trial](../skills/first-fastapi-worker/SKILL.md#download-an-invoice-csv), bring wheel 0.0.10 or gh-fastapi-worker v1.12.0 and the same dependencies. After restart, check each owner’s result for `march`. Keep existing queues with their original workers.

**Django.** If you already submitted, [read the original queue](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-django-worker/SKILL.md#finish-one-saved-request) first. Keep the original packages. Only use `--work-demo` for owner 1’s `march-close` if your copy supports it, the request is `READY`, no worker is active and you have approval. Confirm the result with another read.

For a new trial, also bring [django-invoice.zip](https://github.com/primitivesystemsdev/examples/releases/tag/django-invoice-c623d1c8) and Django 6.1.4 for CPython 3.12–3.14. Check SHA-256 `fc1037e8be69dbafed375b776a085ff37503897efa8856474599face38924869` before extraction. Use the [guide’s local check](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-django-worker/SKILL.md#try-one-report) from the folder containing both packages. For the four-request test, use [`django-invoice-request.zip`](https://github.com/primitivesystemsdev/examples/releases/tag/django-invoice-19f7f7f7) or the full checkout. The smaller invoice project omits that test.

For Pydantic AI, the guide is enough to review your app with a coding agent. To run the [Python demo](../python/CHAT.md) offline, also bring the [forecast download](https://github.com/primitivesystemsdev/examples/releases/tag/pydantic-chat-3120bf31), its checksum and the approved Python dependencies for your platform. The example uses TestModel with model requests disabled.

#### Node with PostgreSQL

For Node with PostgreSQL, the [guide](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-postgres-worker/SKILL.md) is enough to review your app or [check a request whose reply went missing](#recover-a-missing-postgresql-reply). If you also want the worker files or the [offline route test](#test-the-postgresql-routes-offline), bring `postgres-worker.zip` from [its separate release](https://github.com/primitivesystemsdev/examples/releases/tag/postgres-worker-5127c4ed). It isn't part of skills-v1.68.0 and has its own digest.

For a new monthly Next.js report, prepare First Worker 0.92.1 with permission before disconnecting. The ZIP has no CLI. In the package serving the signed-in page, [plan the route](../skills/first-postgres-worker/SKILL.md#add-the-files-for-a-separate-report-queue) with `--plan-next-report --json` or omit `--json` for text. Add `--offline` immediately after `npx` when disconnected. Stop if the package is unavailable.

Keep any existing worker, route and database. Stop on refusal, error or unexpected output. Even exit 0 is for review only. For a missing worker, review the paths and ask separately before using the same 0.92.1 CLI with `--fit-app`.

**Did a Drizzle approval go through?** Read [the original draft](https://github.com/primitivesystemsdev/examples/blob/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-postgres-worker/SKILL.md#recover-a-lost-reply-first) with the same database and account. For the local exercise, bring the [Drizzle example](../examples/drizzle-report/README.md#try-it-locally), its PostgreSQL files and the packages in its setup steps. The guide ZIP contains instructions only.

For [skills-v1.67.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.67.0) at [`d011aa8a`](https://github.com/primitivesystemsdev/examples/tree/d011aa8aead8243e354d87e6e7b5112f13c87ac5), `first-typescript-worker-1.67.0.zip` has SHA-256 `03fef7e725a5b62d45df2fabe9a3ea1bba00c0ed7c9f1894c5ca860fe2826ef2`. The other seven ZIPs match the [1.68.0 checksums](#choose-one-guide).

For [skills-v1.66.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.66.0) at [`c04a04d3`](https://github.com/primitivesystemsdev/examples/tree/c04a04d381eefabaceac83c7e3271eceb3826db5), `first-typescript-worker-1.66.0.zip` has SHA-256 `63610276f225fe0edadd187d710eb219db540f8382dbaa42fa316f219f0bccb8`. The other seven ZIPs match the [1.68.0 checksums](#choose-one-guide).

For [skills-v1.65.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.65.0) at [`477a175f`](https://github.com/primitivesystemsdev/examples/tree/477a175fe79eac2cd0ccdc8f0798c83f68ae6815), `first-postgres-worker-1.65.0.zip` has SHA-256 `38312002c78f5586b805b5aafeb8cd5a9955839980e505f913d2644381eb1715`. The other seven ZIPs match the 1.66.0 checksums above.

For [skills-v1.64.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.64.0) at [`463f024d`](https://github.com/primitivesystemsdev/examples/tree/463f024ddb6520c0d18bd9a12669a5294f955574), `first-node-csv-worker-1.64.0.zip` has SHA-256 `c846f40ccf510a0f6cee2a8122e4725d8c34a167ecf104803f0253d9e259213f`. The other seven ZIPs match the 1.65.0 checksums above.

The seven guide ZIPs from [skills-v1.63.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.63.0) at [`3528cab0`](https://github.com/primitivesystemsdev/examples/tree/3528cab046c93267e6528d25b2e49f7101b54d13) match the 1.64.0 checksums above for those guides. The Python function guide first shipped in 1.64.0.

For [skills-v1.62.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.62.0) at [`d9ded0a0`](https://github.com/primitivesystemsdev/examples/tree/d9ded0a0ba77cc338b1241db6f305124e98f57e8), `first-fastapi-worker-1.62.0.zip` has SHA-256 `4442adb10a313d5cb6a923dd958b9b451ab7bba169418a9403f2db1e31622790`. The six other ZIPs match the 1.64.0 checksums above.

For [skills-v1.61.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.61.0) at [`3e40e585`](https://github.com/primitivesystemsdev/examples/tree/3e40e585a299be2a6765c1b163f53e5ea1a826da), use these three SHA-256 values. The other four guide ZIPs match 1.62.0 above.

| Guide ZIP | SHA-256 |
| --- | --- |
| `first-typescript-worker-1.61.0.zip` | `7dd5c91516218f7c97682da750c13d3c2024654a1d58a1259594bd277b71119a` |
| `first-node-csv-worker-1.61.0.zip` | `9d05d66664b51f5893ad8d8785d641206ecb61de3a45123ca1241b86c6cd1259` |
| `first-postgres-worker-1.61.0.zip` | `31626bd62f69e439535911d370cda448c86b1e72a15acc54244574ff0aadce9d` |

For [skills-v1.60.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.60.0) at [`36e52e7e`](https://github.com/primitivesystemsdev/examples/tree/36e52e7ea4ad8879a5b1e62cfb9c34c33f01c2e2), all six guide ZIPs match the corresponding 1.61.0 checksums. The separate TypeScript guide first appears in 1.61.0.

For [skills-v1.59.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.59.0) at [`66c57734`](https://github.com/primitivesystemsdev/examples/tree/66c57734a4958932611ff93790f4c15fbd9ab8c7), `first-fastapi-worker-1.59.0.zip` has SHA-256 `26e9a617c3c41ab27e6c4be3c5be4f25035241f38ae619d376665e6bf390dd1e`. Keep existing jobs with the original worker. The other five ZIPs match 1.60.0.

For [skills-v1.58.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.58.0) at [`d3375a52`](https://github.com/primitivesystemsdev/examples/tree/d3375a5286f49f19b29100d28a09fa6e4e60cb09), `first-fastapi-worker-1.58.0.zip` has SHA-256 `defa3352cbc8cfb712f5f5c716df617aa85ad562000346e22f237778b3e9a5a6`. Keep existing jobs with the original worker. The other five ZIPs match 1.59.0.

For [skills-v1.57.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.57.0) at [`47d9889e`](https://github.com/primitivesystemsdev/examples/tree/47d9889ee033aaef69d38627491bc24dd8dd6709), `approved-job-receipt-1.57.0.zip` has SHA-256 `18f82a9c5a01d51cb0b30d2f4d18245637836f7e6271debe63598438077c005b`. Keep its guide and checklist together. The other five ZIPs match 1.58.0.

For [skills-v1.56.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.56.0) at [`07dcf813`](https://github.com/primitivesystemsdev/examples/tree/07dcf8139bfa14a3fd50f174980e72bed6ba1d0b), use these two checksums. The other four ZIPs match 1.57.0.

| 1.56.0 ZIP | SHA-256 |
| --- | --- |
| `first-fastapi-worker-1.56.0.zip` | `fc066e3fbb024e4ca68dcc77ddd80c3aef1e6a3d21ec017a4ebbde03ef4edf0e` |
| `first-django-worker-1.56.0.zip` | `e8e37cb0775ddb7c909736b1481dd9c8a2ac0046a382045c398ba303e75275a1` |

For [skills-v1.55.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.55.0) at [`2844f9a6`](https://github.com/primitivesystemsdev/examples/tree/2844f9a65b415b469fcde20057f1b53e01878ded), verify `first-postgres-worker-1.55.0.zip` against `ff45ba70d88e816f0b3f82e93629340ccf79a0d5209b3059afb29fbde28c7a3d`. The other five ZIPs match 1.56.0.

For [skills-v1.54.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.54.0) at [`8967ff46`](https://github.com/primitivesystemsdev/examples/tree/8967ff467900ed97158f72746c2a035e652755b9), verify `first-fastapi-worker-1.54.0.zip` against `e0eb0060348878733b6b8c6255b2266095702cc40564d1ff5b76cad37c1dd2dd`. The other five ZIPs match 1.55.0.

For [skills-v1.53.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.53.0) at [`815a9e4f`](https://github.com/primitivesystemsdev/examples/tree/815a9e4f5939ffeb3825eea5676e4802809ea7ad), verify `first-fastapi-worker-1.53.0.zip` against `7b9dfbcd558823c437fbf849c7a65cbb001f0334b6a2cf679bcaf9d437a341be`. The other five ZIPs match 1.54.0.

For [skills-v1.52.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.52.0) at [`34aaa281`](https://github.com/primitivesystemsdev/examples/tree/34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8), use these two checksums. The other four ZIPs match 1.53.0.

| 1.52.0 ZIP | SHA-256 |
| --- | --- |
| `first-fastapi-worker-1.52.0.zip` | `83588938411a54606c0428029d8aef49ccc2978120d44a687fda5510125b23c2` |
| `first-postgres-worker-1.52.0.zip` | `8517e7faf088f6488a9d5ff2c13d32476f92affa6dbfd7f3a087fc0031c86a81` |

For [skills-v1.51.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.51.0) at [`4e4f286e`](https://github.com/primitivesystemsdev/examples/tree/4e4f286ee66088bc152a34d321043675c6d1cff9), use these three checksums. The other three ZIPs match 1.52.0.

| 1.51.0 ZIP | SHA-256 |
| --- | --- |
| `first-node-csv-worker-1.51.0.zip` | `6bcce640603b7b1103b3e3136aae0853fbdf85373830de8eea73031326c662dc` |
| `first-fastapi-worker-1.51.0.zip` | `0f910094771438cb5af8b807aa6cf28a0383ec4b4d91a1a23b797133082b1d72` |
| `first-postgres-worker-1.51.0.zip` | `1598ca3553f8bf81ed7af8d909b9708c6dcb769cd0aa2084840be991de465077` |

For [skills-v1.50.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.50.0) at [`72c59e32`](https://github.com/primitivesystemsdev/examples/tree/72c59e320719ce063c047ab6add305fd5f3c4b35), use these three checksums. The other three ZIPs match 1.51.0.

| 1.50.0 ZIP | SHA-256 |
| --- | --- |
| `first-node-csv-worker-1.50.0.zip` | `ac1ac59549daf1e7b966a90e7d2f303f98dad163af9c348d8f5057c2f7962b7d` |
| `first-django-worker-1.50.0.zip` | `69f17d64e4745764ffa7e5818caa793caaffdcd57219a6df22e14f69d4fb435e` |
| `first-postgres-worker-1.50.0.zip` | `e8c5e747d75af316f91489fcded8b82fdd63921fd0271b1caafad58448d92606` |

For [skills-v1.49.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.49.0) at [`c61a24f6`](https://github.com/primitivesystemsdev/examples/tree/c61a24f63b6d7fa58e99e22439ad52ece924ffad), use these two checksums. The other four ZIPs match 1.50.0.

| 1.49.0 ZIP | SHA-256 |
| --- | --- |
| `first-node-csv-worker-1.49.0.zip` | `2b5f2366888e56e3f9595bb1d45155be66875882fe37cd69149e8de9c75828e9` |
| `first-fastapi-worker-1.49.0.zip` | `17d25573d73a404571f1af6da9abd81368f1d5e935b4ce966db230c53f031a57` |

For [skills-v1.48.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.48.0) at [`fc52429e`](https://github.com/primitivesystemsdev/examples/tree/fc52429e6555ad75d935feee54ed264aa3e76416), `approved-job-receipt-1.48.0.zip` has SHA-256 `35d39a0e574239c05e914faa0e166b5779685cde42bfc29cd31807a397e54f1f`. It contains the earlier guide and checklist. Keep them together. The other five ZIPs match 1.49.0.

For [skills-v1.47.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.47.0) at [`0b5a9e61`](https://github.com/primitivesystemsdev/examples/tree/0b5a9e6134edd11edcfcf0a52fdc9aaefaddd4ae), `first-postgres-worker-1.47.0.zip` has SHA-256 `27e25861101de297c1d0e7c507767b2c4a27c61ce9f9210625ae088b32587091`. The other five ZIPs match 1.48.0.

For [skills-v1.46.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.46.0) at [`6175c2f2`](https://github.com/primitivesystemsdev/examples/tree/6175c2f24b13a33bfbbb9f87a0e81e3489532afa), use these two checksums. The other four ZIPs match 1.47.0.

| 1.46.0 ZIP | SHA-256 |
| --- | --- |
| `first-node-csv-worker-1.46.0.zip` | `6957d75634a527cffe61e2f232d791ea90ced44711d4b68cf36c86802d9abd58` |
| `first-fastapi-worker-1.46.0.zip` | `8b1d6afe0b9a7be76fc8cf7310578fe5c6cd62caeba5aa03884fc4a283c2e58e` |

For [skills-v1.45.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.45.0) at [`4b92c2ce`](https://github.com/primitivesystemsdev/examples/tree/4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd), `first-node-csv-worker-1.45.0.zip` has SHA-256 `981fec86b9150d0b8b5a8b2436f25caa48e62e957202d41f0f8252073843acdf`. The other five guides have the same bytes as 1.46.0.

For [skills-v1.44.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.44.0) at [`d9a5f9c1`](https://github.com/primitivesystemsdev/examples/tree/d9a5f9c1e6ee4dae219cc45d390e6e69fcee69c2), `first-node-csv-worker-1.44.0.zip` has SHA-256 `8081f2d4b972531b135105ab3091a6c915f810d03855b1516dab7bf0b9c53b68`. The other five guides have the same bytes as 1.45.0.

For [skills-v1.43.0](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.43.0) at [`87eb60ac`](https://github.com/primitivesystemsdev/examples/tree/87eb60ac64c47c136470b936711100a8bfb60eb0), `first-postgres-worker-1.43.0.zip` has SHA-256 `57067137562aceeae05e345d72f8e299456d22c271ca95398f16ef5c5f29c5a0`. The other five guides have the same bytes as 1.44.0.

## Verify before copying

Place the selected ZIP beside the project folder. From the project root, set the skill and replace the placeholder with the approved 64 lowercase hex digits. For the [Next.js ZIP](https://github.com/primitivesystemsdev/nextjs-background-jobs/releases/tag/first-nextjs-export-0b067c9b), change the first two lines to `version=0b067c9b` and `skill=first-nextjs-export`. For the Python function, set `skill=first-python-worker`. For the TypeScript function, set `skill=first-typescript-worker`. For AI SDK Chat, set `skill=approved-job-receipt`. For the PostgreSQL guide for Node, set `skill=first-postgres-worker`. For an older copy, such as 1.36.0 or 1.23.0, set `version` to match and use the digest approved for that ZIP. Keep this shell open. Stop on any error.

```sh
version=1.68.0
skill=first-node-csv-worker
expected=REPLACE_WITH_APPROVED_ZIP_SHA256
archive="$PWD/../$skill-$version.zip"
worker_zip_files() {
  printf '%s\n' "$skill/LICENSE" "$skill/SKILL.md"
  if [ "$skill" = approved-job-receipt ]; then
    printf '%s\n' "$skill/references/acceptance.md"
  fi
}
check_worker_zip() {
  printf '%s  %s\n' "$expected" "$archive" | shasum -a 256 -c - &&
  test "$(unzip -Z1 "$archive")" = "$(worker_zip_files)" || {
    echo "Check the archive, skill name and digest." >&2
    return 1
  }
}
check_worker_zip &&
unzip -p "$archive"
```

Expect `OK`, the license and the guide. The approval guide also includes `references/acceptance.md`. Review every file. The ZIP contains no worker runtime. Commands such as `npx` and `uvx` may download and run separate code. Review those dependencies and get permission before running them.

## Add the reviewed copy

Check for an existing copy in your client first. Use a trusted project. These steps keep other skills intact and stop if the selected folder already exists. If setup stops partway through, inspect the folder before continuing.

```sh
(
  set -eu -o pipefail
  umask 077
  check_worker_zip || exit 1
  for folder in .agents .agents/skills; do
    test ! -L "$folder" || exit 1
    test -d "$folder" || mkdir "$folder" || exit 1
  done
  mkdir ".agents/skills/$skill" &&
  unzip -qn "$archive" -d .agents/skills
)
```

Run the comparison below and look for `All files match.` before using the guide. To check later, repeat the first block with the same ZIP and trusted digest, then run only this check.

```sh
(
  set -eu -o pipefail
  check_worker_zip
  for folder in .agents .agents/skills ".agents/skills/$skill"; do
    test ! -L "$folder" || exit 1
  done
  cd "./.agents/skills/$skill"
  set -- LICENSE SKILL.md
  if [ "$skill" = approved-job-receipt ]; then
    test "$(LC_ALL=C ls -1A)" = "$(printf 'LICENSE\nSKILL.md\nreferences')"
    test -d references && test ! -L references || exit 1
    test "$(LC_ALL=C ls -1A references)" = acceptance.md
    set -- "$@" references/acceptance.md
  else
    test "$(LC_ALL=C ls -1A)" = "$(printf 'LICENSE\nSKILL.md')"
  fi
  for file in "$@"; do
    test -f "$file" && test ! -L "$file" || exit 1
    unzip -p "$archive" "$skill/$file" | cmp - "$file"
  done
  echo 'All files match.'
)
```

Use this comparison for ZIP copies and keep the license. The [checkout and GitHub CLI checks](plugins.md#choose-the-check-for-your-copy) expect a different layout and reject the extra license file. For the approval guide, all three methods also check `references/acceptance.md`.

Clients that read `.agents/skills/` can use this project copy. [OpenCode V2](https://opencode.ai/docs/skills/#discovery) looks there too. Remove the matching HTTP source from the project if you intend to use only the local files. In a Git project, GitHub CLI 2.94.0 can show placement with `gh skill list --scope project --agent codex --json skillName,pinned`. Expect the selected name and `pinned: false`. This copy has no GitHub tracking metadata or automatic updates. For a newer version, review its release and compare any local edits before replacing files.

### Which copy can my OpenClaw agent see?

An [OpenClaw workspace skill](https://docs.openclaw.ai/tools/skills) in `skills/` takes priority over `.agents/skills/`. A ZIP can pass the comparison above while the agent sees a different guide. The agent's allowlist can also hide a guide that meets its requirements.

Use the [verified 1.68.0 Node ZIP](#verify-before-copying) in the agent’s private workspace on the same machine as your local Gateway. [Copy it once](#add-the-reviewed-copy) if needed. The check also accepts the unmodified [source folder](https://github.com/primitivesystemsdev/examples/tree/c822672c80f0efeff066f9ceff031582925aac4f/skills/first-node-csv-worker). No ClawHub account or global install is needed. Leave other skills and access settings alone.

From the agent's workspace root, use Bash or Zsh, Node 24.24+ on 24.x or 26.15.1+ on 26.x, and an existing OpenClaw CLI. Replace `my-agent` with the intended agent ID. Bring the [reviewed checker](../examples/verify-skills.mjs) from this checkout separately. The checker at the guide’s commit predates the 1.68.0 release records. Set `verify` to its path below. The example assumes the examples checkout is next to your workspace.

```sh
(
  set -o pipefail
  verify=../examples/examples/verify-skills.mjs
  report=$(openclaw skills info first-node-csv-worker --agent my-agent --json) &&
    printf '%s\n' "$report" | node "$verify" --offline --openclaw-worker c822672c80f0efeff066f9ceff031582925aac4f
)
```

**Using the guide from this checkout?** If you copied the [Node guide](../skills/first-node-csv-worker/SKILL.md) directly, replace the commit after `--openclaw-worker` with `source`. Use the checker from that same checkout. It compares the installed file with the digest embedded in the checker. GitHub CLI adds metadata, so [verify a GitHub CLI install separately](plugins.md#build-a-first-csv-export-worker).

Already using the [1.48.0 source](https://github.com/primitivesystemsdev/examples/tree/fc52429e6555ad75d935feee54ed264aa3e76416) or `first-node-csv-worker-1.48.0.zip` from [that release](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.48.0)? Keep the original command without the commit after `--openclaw-worker`. For that ZIP, use `version=1.48.0` and SHA-256 `2b5f2366888e56e3f9595bb1d45155be66875882fe37cd69149e8de9c75828e9`.

[Skills info](https://docs.openclaw.ai/cli/skills) queries the selected Gateway. Use a local one only. The checker reads that report and fixed workspace files offline. It checks the reported path, visibility, description and guide bytes, plus the license when present. It cannot verify a remote copy or prove that a model used the guide.

For 1.67.0 use `--openclaw-worker d011aa8aead8243e354d87e6e7b5112f13c87ac5`. For 1.66.0 use `--openclaw-worker c04a04d381eefabaceac83c7e3271eceb3826db5`. For 1.65.0 use `--openclaw-worker 477a175fe79eac2cd0ccdc8f0798c83f68ae6815`. For 1.64.0 use `--openclaw-worker 463f024ddb6520c0d18bd9a12669a5294f955574`. For 1.63.0 use `--openclaw-worker 3528cab046c93267e6528d25b2e49f7101b54d13`. For 1.62.0 use `--openclaw-worker d9ded0a0ba77cc338b1241db6f305124e98f57e8`. For any version, stop if OpenClaw reports any missing files. The invoice example imports `handleInvoiceRequest` from `"./invoice-worker/route.mjs"` in the parent directory.

For the older 1.61.0 guide, use `--openclaw-worker 3e40e585a299be2a6765c1b163f53e5ea1a826da`. OpenClaw may report one missing file, `./invoice-worker/route.mjs` on line 195. The [invoice example](https://github.com/primitivesystemsdev/examples/blob/3e40e585a299be2a6765c1b163f53e5ea1a826da/skills/first-node-csv-worker/SKILL.md#return-http-202) generates it in the app. Leave the skill folder unchanged. Stop on any other missing file.

On success, expect `OpenClaw reports the verified guide as visible at` and the relative path. On failure, stop. Check the workspace, `openclaw skills check --agent my-agent` and both local copies before changing anything. Older CLI reports may lack visibility fields. Keep a different reviewed version with its own instructions.

For a first request, ask “Using first-node-csv-worker, sketch a CSV export that takes 90 seconds on one server with a private disk. If the browser loses the 202 response, how can I tell whether the request was saved? Don't run commands or edit files.” Look for an owner-scoped ID, the original input and a check before any retry.

## Try FastAPI with PostgreSQL offline

**Already sent a request and lost the reply?** Don't POST or approve it again. Sign in as the same owner and GET the same URL, such as `/api/reports/march`. Compare `id`, `revision` and `inputSha256` with the original approval. If they match and the report is pending, check again later. If it succeeded, use the saved result. If the receipt is missing or different, stop and investigate. For a job saved in SQLite, check its original store. Changing databases doesn't move jobs.

For a new trial, get `fastapi-postgres-worker.zip` from [its own release](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-postgres-worker-e0ca0c25) before disconnecting. It isn't part of the guide ZIP or the 1.53.0 release. The preview needs Python 3.11+ with SQLite support, but no packages or database.

If you already have [v1.6.0 or v1.6.1 of the GitHub CLI extension](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#use-postgresql-without-a-shared-disk), put the ZIP in a fresh private folder, run `gh fastapi-worker init-postgres` there and follow the preview in its README.

To unpack it by hand, place the ZIP beside the project folder. From the project root, check it and extract it into a new temporary folder.

```sh
report_trial=
report_zip="$PWD/../fastapi-postgres-worker.zip"
printf '%s  %s\n' 33f295d886480f9875ec589d25c84ec0c1721268a368f2a1421452e7db51df2a "$report_zip" |
  shasum -a 256 -c - &&
report_trial="$(mktemp -d "${TMPDIR:-/tmp}/fastapi-postgres-worker.XXXXXXXX")" &&
unzip -q "$report_zip" -d "$report_trial" &&
printf '%s\n' "$report_trial"
```

Stop on any error. Review the files in the printed folder, then run the preview in the same shell.

```sh
(cd "${report_trial:?}/fastapi-postgres-worker" && python3 -EBS -m postgres_reports.preview)
```

Expect `{"minimumInvoices":2}`. Two sample invoices of 6,000 cents match a payment of 12,000 cents.

| Check | What it shows | What it needs |
| --- | --- | --- |
| Preview | The calculation works in memory. It saves no job and doesn't test the API, PostgreSQL or a restart. | Python only |
| Database test | Two simultaneous requests save one row. A new API process reads the result. Another worker finishes a different owner’s report while the first worker is interrupted. | A disposable PostgreSQL database and Python packages |

For the optional database test, follow **Test a restart on a disposable database** in `fastapi-postgres-worker/README.md`. Its `uv` command may download packages on the first run, so it isn't ready for offline use until they are cached. Expect four passes and zero skips. Without `TEST_REPORT_DSN`, the tests skip and show nothing about your database. Never point them at a database you need to keep.

## Test the PostgreSQL routes offline

This optional Node test needs `postgres-worker.zip` and Node 24.24+ on 24.x or 26.15.1+ on 26.x. It needs no npm packages or database. Place the ZIP beside the project folder. From the project root, check it against the digest in the guide and extract it into a new temporary folder.

Download [postgres-worker.zip from postgres-worker-5127c4ed](https://github.com/primitivesystemsdev/examples/releases/tag/postgres-worker-5127c4ed). Older releases use the same filename but have different digests, so this check rejects them.

```sh
starter="$PWD/../postgres-worker.zip"
printf '%s  %s\n' babd5972d7c3e385b8210edd0f8f2abba6ebfbbf1501553351b6b062b27f473c "$starter" |
  shasum -a 256 -c - &&
trial="$(mktemp -d "${TMPDIR:-/tmp}/postgres-worker.XXXXXXXX")" &&
unzip -q "$starter" -d "$trial" &&
printf '%s\n' "$trial"
```

Stop on any error. Review the files in the printed folder, then run the test in the same shell.

```sh
(cd "${trial:?}" && node --test postgres-worker/server/route.test.mjs)
```

The test calls the route handler directly. It checks that a request without an owner gets 401 before its body is read, that wrong methods and unknown paths are refused, and that both POST routes reject invalid or oversized input. It doesn't save or confirm a report, run a worker, or test your app's sign-in.

Testing those saved requests takes a live database and the `pg` driver, which is a separate install. The starter pins `pg` 8.23.1, so prepare its npm packages before disconnecting. [Choose a mode](#choose-a-postgresql-mode-before-sql) before running any SQL. With approval for a disposable PostgreSQL 17 database, follow **From the ZIP** in `postgres-worker/server/README.md`.

## Recover a missing PostgreSQL reply

These steps are for the Node worker. For FastAPI, [GET the original report URL](#try-fastapi-with-postgresql-offline) instead.

**Your own query (`--report`)?** Skip the monthly routes below. After an interrupted deploy, stop writes and pickup. [Check the stopped worker](https://github.com/primitivesystemsdev/examples/blob/815a9e4f5939ffeb3825eea5676e4802809ea7ad/skills/first-postgres-worker/SKILL.md#recover-a-lost-reply-first) against the approved original before running any file. With the clean original worker and primary, recheck access and use `confirm(pool, { owner, id, input })` from `server/queue.mjs` with the signed-in owner, saved ID and original input. Don’t rerun setup or submit again.

**Did you save an approval with the report?** Don't approve it again or use the web routes below. Check the original draft with the [pg check](../examples/approve-report/README.md#check-the-original) or your app's [Prisma `check` action](../examples/prisma-report/README.md#use-two-nextjs-server-actions).

After a timeout or 503, the monthly report may already be saved. Stay signed in to the same account. Send the original JSON body to `POST /reports/requests/confirm` for a save at `/reports`, or `POST /api/reports/requests/confirm` for a save at `/api/reports`. Both checks only read. Never submit again to check.

A 202 means the request is saved. Wait at least `Retry-After` seconds, then GET the `Location` path. Stop when you see `succeeded` or `failed`. If you get 409, find the original input for that ID.

A 404 or 503 leaves the outcome open. Keep the ID and input and confirm again later. For 400, 401 or 403, fix the request or sign-in before confirming again. A new save attempt needs explicit approval.

The sample command `node demo.mjs confirm` only checks `november` for `demo-alice`. Use the web route for your own request.

## Find the skill in your editor

For the Node guide in Copilot CLI, [check which copy the CLI lists](plugins.md#check-the-node-guide-in-copilot-cli).
An older copy in `.github/skills/` can take priority over the one you just copied.

Open the project that contains `.agents/skills/`. The `skills@1.11.0` CLI can miss this shared copy when filtering by `junie` or `windsurf`. Check in the client before installing another copy.

- In [Zed](../examples/own-function/zed/README.md#find-the-worker-skill-in-zed), check **AI → Skills** in the project tab. Keep the Node guide in `.agents/skills/` at the trusted worktree root even when the worker lives in a nested app.
- [JetBrains Junie](https://junie.jetbrains.com/docs/agent-skills.html) reads this project folder by default. Use `/skills` in Junie CLI to check that the guide is enabled.
- In [Devin Desktop](https://docs.devin.ai/desktop/devin-local/customizations) (formerly Windsurf), open **Agents → Customize → Skills** for Devin Local. [Cascade workflows](https://docs.devin.ai/desktop/cascade) use a separate folder and format.

To use the guide, type `/first-node-csv-worker`, `/first-postgres-worker`, `/first-python-worker` or `/first-fastapi-worker` in Junie CLI or Devin Local. You can ask “Show me how to recover the same result after closing the app. Ask before downloading anything or running commands.”
