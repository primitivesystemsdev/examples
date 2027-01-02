# Plan a 90-second report in Cursor

Counting overdue bills takes 90 seconds. The request ends after ten.
Can the customer close the tab if there's no queue or shared disk?

**First monthly report in Next.js?** [Start with the Next.js steps](#choose-a-first-monthly-nextjs-worker).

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

For the timed run, use the [project guide](https://primitivesystemsdev.github.io/examples/skills/#first-typescript-worker/cursor) or review the [skill](../skills/first-typescript-worker/SKILL.md). The Next.js steps below use 1.11.2 separately.

## Choose a first monthly Next.js worker

**Already clicked or unsure?** Skip planning and setup. As the same user in
the same account, [check the original report][original] with the original ID
and month. Keep the route and database. Never resubmit to check or paste IDs
into chat. If `postgres-worker/` exists or your queue meets the deadline,
keep what you have and stop here.

For a first 90-second orders report in Next.js 16, the app can save a request
and its owner before the customer closes the tab. A separate worker reads live
orders at pickup. Both need the same PostgreSQL primary.

**Just want to check the route?** [Use the terminal](#check-the-monthly-route).
You can skip MCP. Do this if you can't review each MCP call in Cursor.

1. With approval, follow [Connect Worker Planner 1.11.2][monthly] for the
   unsigned bundle in a new private folder outside the project. Verify both
   checksums. Change only the last command from `node connect.mjs copilot`
   to `node connect.mjs claude` to print Cursor's JSON. Stop on any error.
2. Follow only the [numbered Cursor steps](#ask-cursor-in-one-trusted-project)
   with that JSON. Skip the 1.3.1 command and prompt there.
3. Start a new session in that trusted project. Check that
   `choose_worker_placement` offers `nextjs_monthly` under `exampleFor`.
   If it doesn't, stop. Otherwise try this synthetic case.

```text
My first monthly orders report takes 90 seconds and needs live rows.
I haven't submitted it yet. I want to review a plan before setup.
Call worker_planner's choose_worker_placement once with these facts.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,
 "mayRunInBrowser":false,"sharedPrivateDisk":false,
 "calculation":"other","jobSize":"unknown","data":"sensitive",
 "exampleFor":"nextjs_monthly"}
Show path, nextReport.recovery, nextReport.before and nextReport.plan.
Don't read files, run commands, call other tools or start jobs.
```

Approve only that call with those arguments. Expect `path` to be
`database_queue`. Read `nextReport.recovery` first. For a new report, check
`nextReport.before`. Compare `nextReport.plan` with the complete JSON command
[below](#check-the-monthly-route). Stop on missing fields or a mismatch.
Don't run commands from chat.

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

Stop if you may have saved a report, already have `postgres-worker/` or have
a queue that meets the deadline. [Check any saved report][original] first.

Open Bash or Zsh in the trusted Next.js 16 TypeScript App Router package
serving the signed-in page with the report button. In a monorepo, both
`apps/web` and `apps/api` can pass. Stop if you can't identify the right one.

Use npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Get permission to
download and run First Worker. `--yes` skips npm's prompt. Choose **one**
check. Both inspect names without loading app code or writing project files.
Run `echo $?` immediately afterwards to see the exit code.

**JSON for review.** Worker Planner 1.11.2 uses First Worker 0.92.1 for
this check. Keep both flags in order. `--json` alone runs the CSV exercise.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --plan-next-report --json
```

Require one JSON object with `schemaVersion: 1`, `stop: true` and
`setupAuthorized: false`. These apply even on success.

| Exit | Result | What to do |
| --- | --- | --- |
| 2 | `ok: false`, `code` starting with `REFUSED_`, `workerStatus: "unknown"`, `nextStep: "REVIEW_BY_HAND"` | Stop. Read `message`. Leave the files in place. |
| 0 | `ok: true`, `workerStatus: "existing"`, `nextStep: "REVIEW_EXISTING_WORKER"` | Skip setup even if you see a route. Keep the worker, route and database. |
| 0 | `ok: true`, `workerStatus: "missing"`, `nextStep: "REVIEW_BEFORE_SETUP"` | Review the proposed paths below. |

Stop on any other result, missing fields or inconsistencies. Never move or
delete files to get a plan.

**Plain text without MCP.** Use this instead of the JSON command.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --plan-next-report
```

Stop on any error or `REFUSED_*`. Exit 0 can still mean `found, review and keep it`
on the Worker line. Keep that worker and skip setup. Review paths only on
exit 0 with `missing` and one of the two codes below.

### Where will the route go?

| First line or JSON `code` | Client path (`reportPath`) | Proposed route under `app/` or `src/app/` |
| --- | --- | --- |
| `PLAN_REPORTS` | `/reports` | `reports/[[...path]]/route.ts` |
| `PLAN_API_REPORTS` | `/api/reports` | `api/reports/[[...path]]/route.ts` |

With a clear layout and no reports page, expect `PLAN_REPORTS`. A direct page
like `src/app/reports/page.tsx` keeps `/reports` and gets `PLAN_API_REPORTS`.

For a grouped page, keep `app/(team)/reports/page.tsx` and
`app/(team)/feed.xml/route.ts`. The page owns `/reports` because `(team)`
adds no URL segment. Expect `PLAN_API_REPORTS` and
`app/api/reports/[[...path]]/route.ts`. The same layout works under `src/app/`.
Stop if the paths disagree.

The grouped `reports/` folder must contain just the page. A `loading.tsx`
or `feed.xml/` **inside** that folder gives `REFUSED_UNCERTAIN_ROUTE`.
Leave it in place and review the layout by hand.

For a second opinion, share only reviewed, non-sensitive fields with Cursor.

```text
Explain the proposed route, panel, client, access and each review item.
What should I check before adding this worker?
Don't read files, run commands, call tools or set anything up.
[paste reviewed fields]
```

Check every `review` item, rewrites, middleware and existing callers. The
group layout doesn't protect the API. Verify session, ownership and origin
checks on the [route][next]. For `/api/reports`, stop if the client lacks the
`reportPath` export. Get separate approval to create
[inactive templates][setup] in the same package.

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
[monthly]: ../examples/worker-planner/README.md#connect-worker-planner-1112
[original]: ../examples/next-postgres/README.md#check-an-existing-report-in-your-app
[setup]: https://github.com/primitivesystemsdev/examples/blob/422754104dae0df7c689f46cec90ccb4b0da0347/examples/first-worker-package/README.md#add-a-background-worker-to-nextjs
