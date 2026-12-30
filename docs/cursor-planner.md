# Plan a 90-second report in Cursor

Counting overdue bills takes 90 seconds. The request ends after ten.
Can the customer close the tab if there's no queue or shared disk?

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

**First monthly orders worker in a Next.js 16 app?** Continue only if no
report was submitted and no existing queue meets the deadline. If either
is uncertain, or `postgres-worker/` exists, stop and keep what you have.
Otherwise use npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x.
In your own terminal, open the package containing Next.js.

Approving the Cursor call doesn't cover this command. Get permission to
download and run First Worker first. `--yes` skips npm's install prompt.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --plan-next-report
```

[The plan][next] checks the route layout and lists file names. It doesn't
load app code or write files to your app. Stop on any error or `REFUSED_*`
(exit 2). On `PLAN_REPORTS` or `PLAN_API_REPORTS`, stop and review the plan,
configuration, middleware and ownership. Creating a worker is a separate
decision that needs its own approval.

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
