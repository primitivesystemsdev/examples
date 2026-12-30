# Plan a background worker in Claude Code

Where should your first background job run? Ask `choose_worker_placement`. If you need a queue, check your deadline with `compare_worker_counts`. Both tools run locally. They start no jobs and require no Primitive account or npm install.

## Review first

Claude Code downloads an **unsigned** MCPB from GitHub when it loads the server, then runs it with `node` from your PATH. Use Node 22.24.0 or newer.

Read the [plugin files](https://github.com/primitivesystemsdev/examples/tree/34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8/plugins/worker-planner), [server source](https://github.com/primitivesystemsdev/examples/blob/34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8/examples/worker-planner/server.mjs) and [published URL and checksum](https://github.com/primitivesystemsdev/examples/blob/34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8/examples/worker-planner/server.json). Check that the record names `primitive-worker-planner-1.3.1.mcpb`. Keep organization policies and folder trust checks in place. To check the files yourself before running the server, use the [manual setup](https://github.com/primitivesystemsdev/examples/blob/34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8/examples/worker-planner/README.md#connect-a-coding-agent) instead.

## Install

If you connected the planner another way, skip this install. [Version 1.0.0](https://github.com/primitivesystemsdev/examples/releases/tag/worker-planner-v1.0.0) still works for [comparing worker counts](#try-six-synthetic-jobs). Version 1.1.0 also answers placement questions. Version 1.2.0 added local examples. Version 1.3.0 distinguishes your own PostgreSQL query from the sample report. Version 1.3.1 keeps the forecast’s recovery command pointed at the worker that saved it.

In a trusted project, check `node --version` and `claude plugin list --json`. If `primitive-tools` points to this repository, run `claude plugin marketplace update primitive-tools`. Stop if it points elsewhere. Add it only if missing.

```sh
claude plugin marketplace add --scope local https://github.com/primitivesystemsdev/examples.git
```

**Already installed?** In the plugin manager, update only `worker-planner@primitive-tools` in its original scope. If the scope is unclear, stop. Skip the install command.

**New install?** Check `claude plugin list --available --json` for `worker-planner@primitive-tools` version `1.3.1` from `./plugins/worker-planner`. To enable it for yourself in this project, run

```sh
claude plugin install --scope local worker-planner@primitive-tools
```

Check `claude plugin list --json` for **installed** version `1.3.1`. Refreshing the catalog alone doesn’t confirm an upgrade. Look for `plugin:worker-planner:primitive-worker-planner` in `claude mcp list`. An untrusted folder may show `Not checked`.

Start a new session and check `/mcp` for both tools. If only `compare_worker_counts` appears, skip placement.

## Choose where a report runs

A report takes 90 seconds and the request times out after 10. It must finish after the tab closes. There’s no queue, but the app and worker can both write to the same private directory on persistent local disk. A self-contained TypeScript function turns a synthetic 2 KiB JSON request into a 1 KiB result without side effects.

```text
Call only choose_worker_placement with this input. What should I check next?
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":true,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive"}
```

Expect a local worker. The app can save the request on that disk so it survives a restart. Change only `sharedPrivateDisk` to `false` and the planner suggests comparing a database worker with a hosted calculation. Neither answer approves a deployment. If an existing queue meets the deadline, keep it.

For your own report, check the tool’s field descriptions. Don’t guess or send code or job data.

### Try a report route

What if the calculation needs live orders? Ask for an example before provisioning a database.

```text
Call choose_worker_placement once. Show the example and stop. Don't run any commands.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"other","jobSize":"unknown","data":"sensitive","includeExample":true}
```

Look for `database_queue`. If a save is uncertain, check the original request first. For a new report that reads your own tables, follow [the TypeScript query guide](https://github.com/primitivesystemsdev/examples/blob/main/examples/postgres-report/README.md#use-your-own-tables). Skip the sample orders.

For sample orders, the reply includes two commands to [test the generated routes](https://github.com/primitivesystemsdev/examples/blob/main/examples/worker-planner/README.md#try-one-report-before-choosing-a-database) with synthetic requests. The first downloads code. Review the instructions before deciding whether to try them. Neither test connects to a database or authorizes a customer.

## Try six synthetic jobs

Check that `/mcp` lists `compare_worker_counts`, then try this.

```text
Call only compare_worker_counts with source "example", deadlineMs 60000 and maxWorkers 4. Omit jobs. What’s the smallest worker count that meets the deadline, and how long is the longest wait with two?
```

Expect three workers. With two, the longest wait is 47 seconds and one job is late.

Change `deadlineMs` to `44000` and no count works. One job takes 45 seconds by itself.

## Use your own timings

Replace these numbers with timings you can share with your model provider.

```text
Call only compare_worker_counts with this input.
{"source":"timings","deadlineMs":4000,"maxWorkers":3,"jobs":[{"arrivalMs":0,"runMs":4000},{"arrivalMs":0,"runMs":4000},{"arrivalMs":1000,"runMs":2000},{"arrivalMs":9000,"runMs":1000}]}
```

Expect three workers. With two, the third job finishes 5 seconds after it arrives.

Results are estimates that leave out startup, retries and resource contention.

## Privacy

The server makes no network requests and reads no job files. Claude Code can send prompts, placement facts, timings and results to your model provider and store them in chat history.

## Remove

For the local install above, run the following.

```sh
claude plugin uninstall --scope local worker-planner@primitive-tools
```

If you added the marketplace locally just for this plugin, run `claude plugin marketplace remove --scope local primitive-tools`.

## Try it without Claude Code

[Replay the same reports in your browser](https://primitivesystemsdev.github.io/examples/). The calculator works offline once loaded.
