# Plan a 90-second report in Cursor

Counting overdue bills takes 90 seconds. The request ends after ten.
Can the customer close the tab if there's no queue or shared disk?

**Using SvelteKit?** [Check an existing latency report or choose a planner connection](mcp-clients.md) and skip the setup below.

**TypeScript calculation, no queue?** [Time it before adding a server](#does-my-typescript-calculation-need-a-worker).

## Does my TypeScript calculation need a worker?

**Might the request have saved?** Keep its ID and check the original first. Never resubmit to check.

Time your largest synthetic input in the app with a second request in flight. Stay in the request
if both return the right answer on time and the work can stop with the request. Otherwise, review
[First Worker 0.84.0](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.84.0?activeTab=code) for Worker Planner 1.9.0. Use Bash or Zsh, npm 11 and
Node 24.24+ on 24.x or 26.15.1+ on 26.x. npm can download and run it without prompting.

```sh
printf '%s\n' '{"existingQueueMeetsDeadline":false,"mayRunInRequest":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive"}' |
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.84.0 --where
```

These facts assume small, non-sensitive JSON and no shared disk. Expect `path` to be `compare_hosted`.
No job runs. Fill in this prompt for Cursor and leave out code, IDs and real data.

```text
My TypeScript calculation took [seconds]. My request limit is [seconds]. I have no queue.
If the request may have saved, tell me to keep its ID, check the original and stop.
If the work fits the limit and can stop with the request, tell me to keep it there and stop.
Otherwise explain this planner output and give me one timed local test with synthetic input.
Don't read files, run commands, call tools or start jobs. [paste planner output]
```

For the timed run, use the [project guide](https://primitivesystemsdev.github.io/examples/skills/#first-typescript-worker/cursor) or review the [skill](../skills/first-typescript-worker/SKILL.md). The Next.js steps below use 1.4.0 separately.

## Choose a first monthly Next.js worker

**Already clicked?** [Check the original report][original] with the same
account, ID and month. Skip planning and setup. If an existing queue meets
the deadline, keep using it.

For a first 90-second orders report in Next.js 16, use Worker Planner 1.4.0.
The app and worker will need the same PostgreSQL primary.

1. Use the [unsigned 1.4.0 download][monthly] and its connection steps in
   a private folder outside the project. If you can't review each MCP call in Cursor, use the offline
   monthly check there and stop.
2. Add the printed JSON using the [numbered Cursor steps](#ask-cursor-in-one-trusted-project).
   Skip the 1.3.1 command and prompt in that section.
3. Start a new session in that trusted project. Stop unless
   `choose_worker_placement` lists `exampleFor`, then send this prompt.

```text
My first monthly orders report takes 90 seconds and needs live rows.
Call worker_planner's choose_worker_placement once with these facts.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,
 "mayRunInBrowser":false,"sharedPrivateDisk":false,
 "calculation":"other","jobSize":"unknown","data":"sensitive",
 "exampleFor":"nextjs_monthly"}
Show path, nextReport.recovery, then nextReport.plan.
Don't read files, run commands or start jobs.
```

Approve only that tool and those arguments. Expect `database_queue`. Read
`nextReport.recovery` before `nextReport.plan`, then stop. The plan is a
command that needs separate approval. Before running it, complete the checks
under [Check the monthly route](#check-the-monthly-route).

## Try it before connecting Cursor

Already have 1.3.0? [Run its matching report check][older], then jump to
[Cursor settings](#ask-cursor-in-one-trusted-project). Use
`worker-planner-1.3.0` in that command. Keep the matching helper.

For a fresh check, use Node 22.24.0 or later, curl and unzip on macOS or Linux.
Worker Planner is unsigned. Check your team’s policy, review the server
and helper, and [get the 1.3.1 files][files] in a private folder outside
the project. Stop on any error.

Save [smoke-1.3.1.mjs][check] beside the `worker-planner-1.3.1` folder.
Review it. From that parent folder, run `shasum -a 256 smoke-1.3.1.mjs`
on macOS or `sha256sum smoke-1.3.1.mjs` on Linux. Stop unless the hash is

`78df14e78592b5df76ce7380f2f9c35d90557c724f094a4d3f467c77c6b7713e`

```sh
node smoke-1.3.1.mjs "$PWD/worker-planner-1.3.1" --report mcpb
```

Expect `"lateEvenWithoutWaiting": 1`. More workers can't make one
90-second query finish in ten. Look for `database_queue` under
`choices.liveOrders`. For a report that needs only a saved input,
preview the steps for one machine before configuring Cursor.

```sh
node smoke-1.3.1.mjs "$PWD/worker-planner-1.3.1" --forecast mcpb
```

Both checks run locally without a model, account or database. The second
prints the steps for a forecast with 623 stockouts in 10,000 simulated
months. It runs no jobs. Already tried saving the sample?
Skip both `setup` and `save`. Use `confirm` in the original folder containing
`forecast-worker/`. Stop on an error, missing ID or input conflict, even
if the command exits successfully.

## Ask Cursor in one trusted project

Print the stdio settings from the same parent folder. `claude` selects
Cursor's JSON format without starting Claude.

```sh
(cd worker-planner-1.3.1 && node connect.mjs claude)
```

1. Check **Agents → Approvals & Execution**. [Auto-review][approval] and
   allowlists can skip prompts. Use the offline check alone unless you can
   review each MCP call yourself.
2. Verify the paths to Node and `server.mjs`. Create [`.cursor/mcp.json`][cursor]
   at the project root with the printed JSON. For an existing file, merge
   only `worker_planner` under `mcpServers`. Stop if the name or server is
   taken. Leave the folder in place and keep personal paths out of Git.
3. Review the connection before enabling it. Look for `choose_worker_placement`
   and `compare_worker_counts`. Your provider may receive chat context and
   results and charge for the session. Use synthetic facts.

```text
My 90-second report needs live PostgreSQL rows after the tab closes.
Call worker_planner's choose_worker_placement once with these facts.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,
 "mayRunInBrowser":false,"sharedPrivateDisk":false,
 "calculation":"other","jobSize":"unknown","data":"unknown"}
Show path and nextCheck. Don't read files, run commands or start jobs.
```

Approve only that tool and those arguments. Expect `database_queue`.
If an existing queue meets the deadline, change `existingQueueMeetsDeadline`
to `true` and expect `existing_queue`.

**Lost the save reply?** The planner can't check it. In the original
[PostgreSQL worker][query], recheck access and call
`confirm(pool, { owner, id, input })` with the owner from the session,
original ID and unchanged input. Keep the same schema and primary.
Skip setup and submission while you check.

## Check the monthly route

Continue only if no monthly orders report was submitted and no existing
queue meets the deadline. If either is uncertain, or `postgres-worker/`
exists, stop and keep what you have.

Use npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x.
Choose the Next.js 16 TypeScript package serving the signed-in page with
the report button. Both `apps/web` and `apps/api` can return valid plans.
Stop if you can’t identify the right one.

Get separate permission to download and run First Worker. `--yes` skips
npm's install prompt. Choose **one** check in your terminal. Both inspect
names without loading app code or writing project files.

**Reading the plan yourself?** From the chosen package, use the command
Worker Planner 1.4.0 prints in `nextReport.plan`. Stop on error.
Require `missing` on the Worker line and `PLAN_REPORTS` or `PLAN_API_REPORTS`.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --plan-next-report
```

**Asking Cursor to review the plan?** If the button belongs to `apps/web`,
run this from the Git root. Substitute your package and keep both flags.
`--json` alone runs the CSV exercise.

```sh
(cd apps/web && npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.73.0 --plan-next-report --json)
```

Require one JSON object with `schemaVersion: 1`, `stop: true` and
`setupAuthorized: false`. On `REFUSED_*` (exit 2), stop and inspect the
conflict locally. If `workerStatus` is `existing`, skip setup even on exit 0.
Keep the original database and [check any saved report][original].
Continue only on exit 0 with `ok: true`, `workerStatus: "missing"`
and `nextStep: "REVIEW_BEFORE_SETUP"`.

Share only reviewed fields with Cursor. For `src/app/reports/page.tsx`,
expect `PLAN_API_REPORTS` and `/api/reports`, preserving the page.
`PLAN_REPORTS` proposes `/reports`. Ask Cursor to explain the proposed
`route`, `panel`, `client`, `access` and `review` checks without reading
files or running commands. Check rewrites, middleware and ownership
before separately approving [setup][next] in the same package.

**Other new report?** [Try the overdue bills query][bills] with `--report`.
Skip the sample orders commands. Return a receipt once PostgreSQL saves
the request and its owner. A separate worker reads current rows at pickup.

To disconnect, remove only the entry you added.

[files]: https://github.com/primitivesystemsdev/examples/blob/0d83501aa1efb54b003da192a4af6bd976ea7340/examples/worker-planner/README.md#get-the-files
[check]: https://raw.githubusercontent.com/primitivesystemsdev/primitive-worker-planner/3a5bfd87e06ee8743f25065c488dc4767d53c8be/smoke-1.3.1.mjs
[older]: ../examples/worker-planner/README.md#keep-an-older-bundle
[cursor]: https://cursor.com/guides/coding-agent-mcp
[approval]: https://cursor.com/changelog/auto-review
[query]: ../examples/postgres-report/README.md#use-your-own-tables
[bills]: ../examples/postgres-report/README.md#try-a-query
[next]: ../examples/next-postgres/README.md#add-one-app-router-route
[monthly]: ../examples/worker-planner/README.md#connect-worker-planner-140
[original]: ../examples/next-postgres/README.md#check-an-existing-report-in-your-app
