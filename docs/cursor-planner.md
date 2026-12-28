# Plan a 90-second report in Cursor

Counting overdue bills takes 90 seconds. The request ends after ten.
Can the customer close the tab if there's no queue or shared disk?

## Try it before connecting Cursor

Use Node 22.24.0 or later, curl and unzip on macOS or Linux.
Worker Planner is unsigned. Check your team's policy and review the
server and helper. [Get and verify the 1.3.0 files][files] in a fresh private
folder outside the project. Stop on any error.

Save [smoke-1.3.mjs][check] next to the `worker-planner-1.3.0` folder.
Read the script. From that parent folder, run `shasum -a 256 smoke-1.3.mjs`
on macOS or `sha256sum smoke-1.3.mjs` on Linux. Stop unless the hash is

`cc877f047fdc8140f0a83d93b4a31c37d45d4f51c1e3b45cc3feb4ef83e69512`

```sh
node smoke-1.3.mjs "$PWD/worker-planner-1.3.0" --report mcpb
```

Expect `"lateEvenWithoutWaiting": 1`. More workers can't make one
90-second query finish in ten. Look for `database_queue` under
`choices.liveOrders`. This check runs locally without a model, account
or database and starts no jobs.

## Ask Cursor in one trusted project

Print the stdio settings from the same parent folder. `claude` selects
Cursor's JSON format without starting Claude.

```sh
(cd worker-planner-1.3.0 && node connect.mjs claude)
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

**New report?** [Try the overdue bills query][bills] with `--report`.
Skip the sample orders commands. Return a receipt once PostgreSQL saves
the request and its owner. A separate worker reads current rows at pickup.

To disconnect, remove only the entry you added.

[files]: https://github.com/primitivesystemsdev/examples/blob/fce29af429c2030d625591dd95323ed5e98e5de8/examples/worker-planner/README.md#get-the-files
[check]: https://raw.githubusercontent.com/primitivesystemsdev/primitive-worker-planner/cff343983f9e3db94dce6395ca2f8af908d85ee5/smoke-1.3.mjs
[cursor]: https://cursor.com/guides/coding-agent-mcp
[approval]: https://cursor.com/changelog/auto-review
[query]: ../examples/postgres-report/README.md#use-your-own-tables
[bills]: ../examples/postgres-report/README.md#try-a-query
