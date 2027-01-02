# Choose where a background job runs and how many workers it needs

A 90-second export needs live PostgreSQL rows and must finish after the tab closes. If a queue you already run meets the deadline, keep it. If you have no worker yet, check where the export should run.

Review [First Worker 0.101.0](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.101.0?activeTab=code), then run this in an empty private folder. Use npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. npm can download and run it without prompting. You don't need a plugin.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.101.0 --where --demo query
```

Expect `database_queue`. Save the request in the database, then let a separate worker read the live rows. This sample opens no database and starts no job. You can stop here.

**Already submitted a report?** Skip setup and check the original request in the same app and account. Never resubmit to check. Find the steps for [TypeScript](#check-a-typescript-report-you-already-have), [a Python calculation](#preview-a-python-calculation-you-already-have), [FastAPI or NiceGUI](#try-a-python-worker-from-source), [Lambda](#check-a-lambda-forecast-after-a-lost-reply), [SvelteKit](#check-a-sveltekit-latency-report) or [Next.js](#plan-a-monthly-report-in-nextjs). Each section also covers a first report.

## Ask in your editor

Using Qwen Code in the terminal? [Check how a fee report survives a restart](#plan-a-fee-report-in-qwen-code) with one guide.

If Worker Planner is already connected, skip setup. Otherwise choose one connection.

- **VS Code, Copilot CLI or Codex CLI.** [Load the local plugin](../planner-plugin/README.md) from a ZIP you verify first. It needs Node 22.24 or newer and doesn’t use npm. For Codex, point the CLI at the local catalog inside the ZIP.
- **VS Code or Cursor with npm.** [Add one project file](#try-a-query-in-vs-code-or-cursor) that reuses the package you just ran.
- **Another client.** Set up [Claude Desktop](#use-the-desktop-bundle) or [a coding agent](#connect-a-coding-agent).

In a new chat, review each tool call. Your provider may receive prompts and results, and its usual fees apply.

```text
Call only choose_worker_placement once. A small report counts overdue bills from live PostgreSQL rows. Use the synthetic bills example. The request times out before the report finishes. The customer can close the tab. Show path, nextCheck and example.expected, then stop. Don't read files or run commands.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"other","jobSize":"small","data":"non_sensitive","exampleFor":"postgres_bills"}
```

Expect `database_queue`. The tool describes a saved count without running the query. For a new trial, [try the bills example](https://github.com/primitivesystemsdev/examples/releases/tag/saved-bills-8430bb14) and check that both counts start at two. If you already saved it, follow `nextCheck` first.

If your queue meets the deadline, set `existingQueueMeetsDeadline` to `true`. Expect `existing_queue` and no setup example. To [choose for a different report](#choose-where-a-job-runs), leave out `exampleFor` and use your own facts.

For your own TypeScript query, [review the PostgreSQL worker](../postgres-report/README.md#use-your-own-tables) before adding files. If a saved snapshot would do, [see how the answer changes](#does-the-worker-need-the-database). To choose a worker count, [replay six reports](#try-the-example).

## Preview setup for a first TypeScript worker

A small report takes 90 seconds. You have a pure export in `src/report.mts`, no queue and a private disk that the app and worker can share. What files would setup add?

**Already tried to save a report?** Check the original request and stop. Keep an existing queue or `first-job/` folder.

For a new worker, check that `choose_worker_placement` offers `typescript_setup` under `exampleFor` in `tools/list`. Worker Planner 1.13.0 supports it. Use these facts only if they fit. Keep source, inputs and the plan out of chat.

```text
Call only choose_worker_placement once. Show the steps for reviewing the proposed files. Do not run commands or change the project.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":true,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive","exampleFor":"typescript_setup"}
```

Expect `local_worker` and a `typescriptSetup` object. Read `existingJob` first. The example uses `./src/report.mts#buildReport` and First Worker 0.100.0 for all three commands.

1. With permission, save the plan. Match the export and source hash. Review the path, size and hash of each of the 12 proposed files.
2. Get separate approval before creating the worker. If the source changed or the folder now exists, stop.
3. Before loading code or submitting a job, compare the new files with the unchanged plan offline. Require exit 0, `planMatches: true` and `checkedFiles: 12`. Stop on any mismatch.

The tool returns instructions. It never reads your project or writes a worker. [Compare the three commands in the guide](https://github.com/primitivesystemsdev/examples/blob/6a98cc6f34ee6cbff1bad7c8516aa70de2202511/examples/first-worker-package/npm.md#run-your-typescript-function-from-your-app).

**Prefer a terminal preview?** After a [source build](#build-from-source), stay in `examples/worker-planner/` and run the local client.

```sh
node demo.mjs --setup
```

It prints the checklist without executing the commands. If you only need a temporary trial, [check the function first](#check-a-typescript-report-you-already-have).

## Read one guide offline

**Did the report save before the tab closed?** Skip installation and setup. Use the [recovery guide](../../worker-pilot/agent/recover.md) or open `primitive-worker://guides/recover.md` on an existing Worker Planner 1.12.0 or 1.13.0 connection. It explains what to check. It can't see your queue.

For a first job, attach one Markdown resource from your MCP client's resource picker. Each guide comes with the local server. Reading it needs no network call, job input or model. Your client can send the text to a model when you add it to a conversation.

| Task | Resource URI |
| --- | --- |
| Check a lost reply without resubmitting | `primitive-worker://guides/recover.md` |
| Verify a fee calculation, close the terminal and finish it with Node.js | `primitive-worker://guides/node.md` |
| Save a Python request before connecting FastAPI | `primitive-worker://guides/python.md` |
| Keep an existing Next.js page and plan a PostgreSQL report | `primitive-worker://guides/next.md` |
| Check a TypeScript input before considering a hosted run | `primitive-worker://guides/hosted.md` |

A client can use `resources/list` to find these entries and `resources/read` to read one. For a new job, ask it to read the guide first, leave the app unchanged and explain which parts of the example apply.

If your client only lists tools, [read the Markdown files directly](../../llms.txt). From a [source build](#build-from-source) of 1.13.0, stay in `examples/worker-planner/` and try the same request with the local SDK client.

```sh
node demo.mjs --guide node
```

Expect **Run your first Node.js background job**. The [client](demo.mjs) prints the guide. Running its commands is a separate decision. Use `recover`, `python`, `next` or `hosted` in place of `node` for the other guides.

### Plan a fee report in Qwen Code

Can you close the terminal after saving a job and finish it later? [Read the Node.js example](../../worker-pilot/agent/node.md) or attach just that guide to one [Qwen Code 0.36.1 request](https://github.com/QwenLM/qwen-code/blob/b3560532d81efe93d8c58d98c14b434bc17770b3/docs/users/features/mcp.md#resources).

**Already saved or unsure?** Skip setup and [check the original request](../../worker-pilot/agent/recover.md). Keep IDs and inputs out of chat.

**Already connected?** With Worker Planner 1.12.0 or 1.13.0, skip setup and substitute your server name in the message below. For an older connection or a name conflict with `worker_guides`, use the Node.js example directly.

For a new connection, start in an empty private folder you trust. Use npm 11 with Node 24.24+ on 24.x or 26.15.1+ on 26.x. Review [First Worker 0.101.0](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.101.0?activeTab=code). With permission to download and run it, preview a report on one machine with persistent storage.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.101.0 --where --demo
```

Continue only on `local_worker`. No job was saved. Review and save [qwen-guides.json](qwen-guides.json) in that folder. Starting Qwen can run Worker Planner from the same npm cache without another prompt. The preset excludes both planner tools. Other configured tools can still be available.

```sh
qwen --approval-mode default --mcp-config ./qwen-guides.json
```

For this preset, check `/mcp` for `worker_guides`. Wait until connected. Stop on errors or if the preset exposes either planner tool.

**Send one message.** The first line attaches the guide to your chat. Your provider can receive both and may charge for the request. Use only this sample.

```text
@worker_guides:primitive-worker://guides/node.md
Use only the attached guide. If it's missing, say so and stop. Don't use tools, read files or run commands.
Which order is exactly at the threshold? Which orders pay, and how much in total?
After reopening the terminal, what's the first check? When should I stop even if it exits successfully?
```

B is at the threshold. Only C and D pay, 500 cents in total. The first check in the saved folder is `node first-job/worker.mjs confirm fees-1 < sample.json` with the original input. Stop on `conflict` even at exit 0. If the guide is missing or the answer differs, check the [example](../../worker-pilot/agent/node.md) directly. Exit Qwen to disconnect the preset.

## Connect Worker Planner 1.13.0

Check the [MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.primitivesystemsdev%2Fworker-planner/versions/1.13.0) before installing. For Worker Planner 1.13.0, look for First Worker 0.101.0 over npm or the unsigned 1.13.0 bundle. If discovery still shows an older version, keep its matching files together. Use one connection. Existing connections keep their own pins.

**Already requested a monthly report?** Skip setup. [Check the original report](../next-postgres/README.md#check-an-existing-report-in-your-app) in the same account with the same ID and month. Never resubmit to check. Keep IDs and data out of chat.

If you need a connection and your policy permits unsigned bundles, review the [server](https://github.com/primitivesystemsdev/examples/blob/b7f7b1df06c3ec12596f4b0924c16eab24c32ac9/examples/worker-planner/server.mjs). Download [the bundle](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.13.0/primitive-worker-planner-1.13.0.mcpb) and [connect.mjs](https://raw.githubusercontent.com/primitivesystemsdev/examples/worker-planner-v1.13.0/examples/worker-planner/connect.mjs) into a new private folder outside your project.

Review the helper. In that folder on macOS or Linux, use Bash or Zsh with Node 22.24.0 or newer and `unzip`. Stop on errors.

```sh
(
  set -e
  printf '%s\n' \
    'e107163867e697029b4f8b93e7af8673cc0ce6cb1cde8766ae4c25b86b7f9dfc  primitive-worker-planner-1.13.0.mcpb' \
    'e8e37adc7289d59fbbef027c7b26d5c34e148e7f204fe4c5462edd41a7156b02  connect.mjs' |
    if command -v sha256sum >/dev/null; then sha256sum -c -; else shasum -a 256 -c -; fi || exit 1
  unzip -qn primitive-worker-planner-1.13.0.mcpb
  node connect.mjs copilot
)
```

The helper verifies the server and chart and prints JSON without starting the server. Review both absolute paths and keep them out of Git. [Print your client’s configuration](#print-one-configuration), then [plan a first monthly report in Next.js](#plan-a-monthly-report-in-nextjs). The planner can suggest a route check without opening your app.

<details>
<summary>Connect an older bundle, versions 1.4.0 through 1.12.0</summary>

## Connect Worker Planner 1.12.0

Check the [MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.primitivesystemsdev%2Fworker-planner/versions/1.12.0) before installing. For Worker Planner 1.12.0, look for First Worker 0.97.0 over npm or the unsigned 1.12.0 bundle. If discovery still shows an older version, keep its matching files together. Use one connection. Existing connections keep their own pins.

**Already requested a monthly report?** Skip setup. [Check the original report](../next-postgres/README.md#check-an-existing-report-in-your-app) in the same account with the same ID and month. Never resubmit to check. Keep IDs and data out of chat.

If you need a connection and your policy permits unsigned bundles, review the [server](https://github.com/primitivesystemsdev/examples/blob/89f8a86630484d915fc9327e636a1d4da5b3ed5e/examples/worker-planner/server.mjs). Download [the bundle](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.12.0/primitive-worker-planner-1.12.0.mcpb) and [connect.mjs](https://raw.githubusercontent.com/primitivesystemsdev/examples/worker-planner-v1.12.0/examples/worker-planner/connect.mjs) into a new private folder outside your project.

Review the helper. In that folder on macOS or Linux, use Bash or Zsh with Node 22.24.0 or newer and `unzip`. Stop on errors.

```sh
(
  set -e
  printf '%s\n' \
    '4bc29fc8667fe74a5c52a134090cc4f70dbf68889d264365155a0554128c667a  primitive-worker-planner-1.12.0.mcpb' \
    'ebea60b5dcc3cdec723af2f8458a31b6417136298cbdd05d4502b9db1bf25c48  connect.mjs' |
    if command -v sha256sum >/dev/null; then sha256sum -c -; else shasum -a 256 -c -; fi || exit 1
  unzip -qn primitive-worker-planner-1.12.0.mcpb
  node connect.mjs copilot
)
```

The helper verifies the server and chart and prints JSON without starting the server. Review both absolute paths and keep them out of Git. [Print your client’s configuration](#print-one-configuration), then [plan a first monthly report in Next.js](#plan-a-monthly-report-in-nextjs). The planner can suggest a route check without opening your app.

## Connect Worker Planner 1.11.2

Check the [MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.primitivesystemsdev%2Fworker-planner/versions/1.11.2) before installing. For Worker Planner 1.11.2, look for First Worker 0.92.2 over npm or the unsigned 1.11.2 bundle. If discovery still shows an older version, keep its matching files together. Use one connection. Existing connections keep their own pins.

**Already requested a monthly report?** Skip setup. [Check the original report](../next-postgres/README.md#check-an-existing-report-in-your-app) in the same account with the same ID and month. Never resubmit to check. Keep IDs and data out of chat.

If you need a connection and your policy permits unsigned bundles, review the [server](https://github.com/primitivesystemsdev/examples/blob/42f7c2afb2ff2de923bc6174bb946a6b07954d84/examples/worker-planner/server.mjs). Download [the bundle](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.11.2/primitive-worker-planner-1.11.2.mcpb) and [connect.mjs](https://raw.githubusercontent.com/primitivesystemsdev/examples/worker-planner-v1.11.2/examples/worker-planner/connect.mjs) into a new private folder outside your project.

Review the helper. In that folder on macOS or Linux, use Bash or Zsh with Node 22.24.0 or newer and `unzip`. Stop on errors.

```sh
(
  set -e
  printf '%s\n' \
    '811be92dfc498d42a878b1666160ce1716699ec9a1d61f60581d5c9f20639b3f  primitive-worker-planner-1.11.2.mcpb' \
    '88d5d3d9cc42de28526cecd5d8f3ed8b96bb6277d775c9732692dd88b8e181c5  connect.mjs' |
    if command -v sha256sum >/dev/null; then sha256sum -c -; else shasum -a 256 -c -; fi || exit 1
  unzip -qn primitive-worker-planner-1.11.2.mcpb
  node connect.mjs copilot
)
```

The helper verifies the server and chart and prints JSON without starting the server. Review both absolute paths and keep them out of Git. [Print your client’s configuration](#print-one-configuration), then [plan a first monthly report in Next.js](#plan-a-monthly-report-in-nextjs). The planner can suggest a route check without opening your app.

## Connect Worker Planner 1.11.1

Check the [MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.primitivesystemsdev%2Fworker-planner/versions/1.11.1) before installing. For Worker Planner 1.11.1, look for First Worker 0.90.0 over npm or the unsigned 1.11.1 bundle. If discovery still shows an older version, keep its matching files together. Use one connection. Existing connections keep their own pins.

**Already started a Python trial?** Skip setup and [check the original trial](#preview-a-python-calculation-you-already-have). For a request saved in an app, check the original ID and input as the original owner. Never resubmit to check. Keep IDs and data out of chat.

If you need a connection and your policy permits unsigned bundles, review the [server](https://github.com/primitivesystemsdev/examples/blob/a56cfe5bb2a358627ec6331cf3e48b22a8beb754/examples/worker-planner/server.mjs). Download [the bundle](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.11.1/primitive-worker-planner-1.11.1.mcpb) and [connect.mjs](https://raw.githubusercontent.com/primitivesystemsdev/examples/worker-planner-v1.11.1/examples/worker-planner/connect.mjs) into a new private folder outside your project.

Review the helper. In that folder on macOS or Linux, use Bash or Zsh with Node 22.24.0 or newer and `unzip`. Stop on errors.

```sh
(
  set -e
  printf '%s\n' \
    '22d063b6346221de1c550b17c35aa5e925faf8e5468ba3d8ef87303cdf6bd518  primitive-worker-planner-1.11.1.mcpb' \
    '4a40835526bde971ae3269399493a5d5312417f9ff08c4f39092d896139e99fe  connect.mjs' |
    if command -v sha256sum >/dev/null; then sha256sum -c -; else shasum -a 256 -c -; fi || exit 1
  unzip -qn primitive-worker-planner-1.11.1.mcpb
  node connect.mjs copilot
)
```

The helper verifies the server and chart and prints JSON without starting the server. Review both absolute paths and keep them out of Git. [Print your client’s configuration](#print-one-configuration), then preview a [Python calculation](#preview-a-python-calculation-you-already-have) or [TypeScript report](#check-a-typescript-report-you-already-have).

## Connect Worker Planner 1.11.0

**Lost a save reply?** Skip setup. As the original owner, check the original request ID and input in the app, then stop. Never resubmit to check. Keep IDs and data out of chat.

If you need a connection and your policy permits unsigned bundles, review the [server](https://github.com/primitivesystemsdev/examples/blob/f5c470743d4fa57eca057924566cf0afdbcbb467/examples/worker-planner/server.mjs). Download [the bundle](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.11.0/primitive-worker-planner-1.11.0.mcpb) and [connect.mjs](https://raw.githubusercontent.com/primitivesystemsdev/examples/worker-planner-v1.11.0/examples/worker-planner/connect.mjs) into a new private folder outside your project.

Review the helper. In that folder on macOS or Linux, use Bash or Zsh with Node 22.24.0 or newer and `unzip`. Stop on errors.

```sh
(
  set -e
  printf '%s\n' \
    'f8c052a836e9b80a895592d24bc50513467696ce4b246d8f71a9bbe19d4466ef  primitive-worker-planner-1.11.0.mcpb' \
    'a27adfa77c508be957d1402b8e4c7642da253aa7f1cbc70465b1a09de02de0df  connect.mjs' |
    if command -v sha256sum >/dev/null; then sha256sum -c -; else shasum -a 256 -c -; fi || exit 1
  unzip -qn primitive-worker-planner-1.11.0.mcpb
  node connect.mjs copilot
)
```

The helper verifies the server and chart and prints JSON without starting the server. Review both absolute paths and keep them out of Git. [Print your client’s configuration](#print-one-configuration), then preview a [Python calculation](#preview-a-python-calculation-you-already-have) or [TypeScript report](#check-a-typescript-report-you-already-have).

## Connect Worker Planner 1.10.1

**Lost a save reply?** Skip setup. Check the original owner, request ID and input in the original store, then stop. Never resubmit to check. Keep IDs and data out of chat.

If you need a connection and your policy permits unsigned bundles, review the [server](https://github.com/primitivesystemsdev/examples/blob/0ab1753aabb85aebce51e6195e8fc00bd12f6fb5/examples/worker-planner/server.mjs). Download [the bundle](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.10.1/primitive-worker-planner-1.10.1.mcpb) and [connect.mjs](https://raw.githubusercontent.com/primitivesystemsdev/examples/worker-planner-v1.10.1/examples/worker-planner/connect.mjs) into a new private folder outside your project.

Review the helper. In that folder on macOS or Linux, use Bash or Zsh with Node 22.24.0 or newer and `unzip`. Stop on errors.

```sh
(
  set -e
  printf '%s\n' \
    '668c972b5c5f5a7da3712c0f51630e65251ab5df2eb8098dce4dbf4b86643de5  primitive-worker-planner-1.10.1.mcpb' \
    '4739b5b51dc0f1d817db6a1677cec3afc3f7ae63c5543f97c06ac5e2e51eeca5  connect.mjs' |
    if command -v sha256sum >/dev/null; then sha256sum -c -; else shasum -a 256 -c -; fi || exit 1
  unzip -qn primitive-worker-planner-1.10.1.mcpb
  node connect.mjs copilot
)
```

The helper verifies the server and chart and prints JSON without starting the server. Review both absolute paths and keep them out of Git. [Print your client’s configuration](#print-one-configuration) and [compare an approved statement with a live query](#should-a-statement-include-later-edits).

## Connect Worker Planner 1.10.0

**Lost a save reply?** Skip setup. Check the original owner, request ID and input in the original store, then stop. Never resubmit to check. Keep IDs and data out of chat.

If you need a connection and your policy permits unsigned bundles, review the [server](https://github.com/primitivesystemsdev/examples/blob/worker-planner-v1.10.0/examples/worker-planner/server.mjs). Download [the bundle](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.10.0/primitive-worker-planner-1.10.0.mcpb) and [connect.mjs](https://raw.githubusercontent.com/primitivesystemsdev/examples/worker-planner-v1.10.0/examples/worker-planner/connect.mjs) into a new private folder outside your project.

Review the helper. In that folder on macOS or Linux, use Bash or Zsh with Node 22.24.0 or newer and `unzip`. Stop on errors.

```sh
(
  set -e
  printf '%s\n' \
    '9c94f95904a8a81a3e8933a8b8b50dc2f0df949a61c98b26fc804e3c25da728d  primitive-worker-planner-1.10.0.mcpb' \
    '5e8522287480fa353ec50203b1e591635073383e6d92672f2b14f62dff096123  connect.mjs' |
    if command -v sha256sum >/dev/null; then sha256sum -c -; else shasum -a 256 -c -; fi || exit 1
  unzip -qn primitive-worker-planner-1.10.0.mcpb
  node connect.mjs copilot
)
```

The helper verifies the server and chart and prints JSON without starting the server. Review both absolute paths and keep them out of Git. [Print your client’s configuration](#print-one-configuration) and [compare an approved statement with a live query](#should-a-statement-include-later-edits).

## Connect Worker Planner 1.9.0

**Lost a save reply?** Skip setup. Check the original owner, request ID and input in the original store, then stop. Never resubmit to check. Keep IDs and data out of chat.

If you need a connection and your policy permits unsigned bundles, review the [server](https://github.com/primitivesystemsdev/examples/blob/worker-planner-v1.9.0/examples/worker-planner/server.mjs). Download [the bundle](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.9.0/primitive-worker-planner-1.9.0.mcpb) and [connect.mjs](https://raw.githubusercontent.com/primitivesystemsdev/examples/worker-planner-v1.9.0/examples/worker-planner/connect.mjs) into a new private folder outside your project.

Review the helper. In that folder on macOS or Linux, use Bash or Zsh with Node 22.24.0 or newer and `unzip`. Stop on errors.

```sh
(
  set -e
  printf '%s\n' \
    '3e460590f8822ef783700996c46ee88d8f60cee8265429386fe51a27e56417eb  primitive-worker-planner-1.9.0.mcpb' \
    '54d8ad025f5f2bf6c38de45b3ab015bee24f436167df39b70cc40369c3c41483  connect.mjs' |
    if command -v sha256sum >/dev/null; then sha256sum -c -; else shasum -a 256 -c -; fi || exit 1
  unzip -qn primitive-worker-planner-1.9.0.mcpb
  node connect.mjs copilot
)
```

The helper verifies the server and chart and prints JSON without starting the server. Review both absolute paths and keep them out of Git. [Print your client’s configuration](#print-one-configuration) and [compare an approved statement with a live query](#should-a-statement-include-later-edits).

## Connect Worker Planner 1.8.1

**Lost a save reply?** Skip setup. Check the original owner, request ID and input in the original store, then stop. Never resubmit to check. Keep IDs and data out of chat.

If you need a connection and your policy permits unsigned bundles, review the [server](https://github.com/primitivesystemsdev/examples/blob/worker-planner-v1.8.1/examples/worker-planner/server.mjs). Download [the bundle](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.8.1/primitive-worker-planner-1.8.1.mcpb) and [connect.mjs](https://raw.githubusercontent.com/primitivesystemsdev/examples/worker-planner-v1.8.1/examples/worker-planner/connect.mjs) into a new private folder outside your project.

Review the helper. In that folder on macOS or Linux, use Bash or Zsh with Node 22.24.0 or newer and `unzip`. Stop on errors.

```sh
(
  set -e
  printf '%s\n' \
    '6fe02af73ebd099fd9789db487246bb8782cf79af4d8b3615e5818d1552fda47  primitive-worker-planner-1.8.1.mcpb' \
    'b9e3d49920cb590396e2cf371ac1fb28f7c3c82e2e37f8a842036b9d1e4ad6be  connect.mjs' |
    if command -v sha256sum >/dev/null; then sha256sum -c -; else shasum -a 256 -c -; fi || exit 1
  unzip -qn primitive-worker-planner-1.8.1.mcpb
  node connect.mjs copilot
)
```

The helper verifies the server and chart and prints JSON without starting the server. Review both absolute paths and keep them out of Git. [Print your client’s configuration](#print-one-configuration) and [compare an approved statement with a live query](#should-a-statement-include-later-edits).

## Connect Worker Planner 1.8.0

**Already tried saving?** Skip setup and check the original request in the same app and account. Never submit it again to check.

For a [Lambda forecast](#check-a-lambda-forecast-after-a-lost-reply), first check whether your planner lists `lambda_forecast` in `tools/list`. If you need a connection and your policy permits unsigned bundles, review the [server](https://github.com/primitivesystemsdev/examples/blob/worker-planner-v1.8.0/examples/worker-planner/server.mjs). Download [the bundle](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.8.0/primitive-worker-planner-1.8.0.mcpb) and [connect.mjs](https://raw.githubusercontent.com/primitivesystemsdev/examples/worker-planner-v1.8.0/examples/worker-planner/connect.mjs) into a new private folder outside your project.

Review the helper. In that folder on macOS or Linux, use Bash or Zsh with Node 22.24.0 or newer and `unzip`. Stop on errors.

```sh
(
  set -e
  printf '%s\n' \
    '1e925e621553356ba001aefc6516507d483f1a46cdb396367b6e352829e07e3e  primitive-worker-planner-1.8.0.mcpb' \
    'ed9cdaf0d1e61fed6c746dfb882bc2b0c9fc0e60bd38b1f1d4bb118c2d1c3831  connect.mjs' |
    if command -v sha256sum >/dev/null; then sha256sum -c -; else shasum -a 256 -c -; fi || exit 1
  unzip -qn primitive-worker-planner-1.8.0.mcpb
  node connect.mjs copilot
)
```

The helper verifies the server and chart and prints JSON without starting the server. Review both absolute paths and keep them out of Git. [Print your client’s configuration](#print-one-configuration) or [check the Lambda example](#check-a-lambda-forecast-after-a-lost-reply).

## Connect Worker Planner 1.7.0

**Already tried saving?** Skip setup and check the original request in the same app and account. Never submit it again to check.

For a [FastAPI export or NiceGUI invoice match](#try-a-python-worker-from-source), check whether the connected planner already lists the example in `choose_worker_placement` under `inputSchema.properties.exampleFor.enum`. If you need a connection and your policy permits unsigned bundles, review the [server](https://github.com/primitivesystemsdev/examples/blob/worker-planner-v1.7.0/examples/worker-planner/server.mjs). Download [the bundle](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.7.0/primitive-worker-planner-1.7.0.mcpb) and [connect.mjs](https://raw.githubusercontent.com/primitivesystemsdev/examples/worker-planner-v1.7.0/examples/worker-planner/connect.mjs) into a new private folder outside your project.

Review the helper. In that folder on macOS or Linux, use Bash or Zsh with Node 22.24.0 or newer and `unzip`. Stop on errors.

```sh
(
  set -e
  printf '%s\n' \
    'd01d6487aaf8f7f4f753f24f76040ec1bc7e78382810c65f00c448a462a055e8  primitive-worker-planner-1.7.0.mcpb' \
    '5d3576c95f0cdffdc671cfcebaf232f6c7a67557a40ed89aa22d1c76b64f456d  connect.mjs' |
    if command -v sha256sum >/dev/null; then sha256sum -c -; else shasum -a 256 -c -; fi || exit 1
  unzip -qn primitive-worker-planner-1.7.0.mcpb
  node connect.mjs copilot
)
```

The helper verifies the server and chart and prints JSON without starting the server. Review both absolute paths and keep them out of Git. [Try one Copilot CLI session](../../docs/mcp-clients.md#plan-a-saved-report-in-copilot-cli) or [print your client’s configuration](#print-one-configuration) from this folder.

## Connect Worker Planner 1.6.0

**Already tried saving?** Skip setup and check the original request in the same app and account. Never submit it again to check.

For a first [Fastify build or overdue bills report](#try-a-saved-report), check whether your current planner offers that example first. If you need a connection and your policy permits unsigned bundles, review the [server](https://github.com/primitivesystemsdev/examples/blob/worker-planner-v1.6.0/examples/worker-planner/server.mjs). Download [the bundle](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.6.0/primitive-worker-planner-1.6.0.mcpb) and [connect.mjs](https://raw.githubusercontent.com/primitivesystemsdev/examples/worker-planner-v1.6.0/examples/worker-planner/connect.mjs) into a new private folder outside your project.

Review the helper. In that folder on macOS or Linux, use Bash or Zsh with Node 22.24.0 or newer and `unzip`. Stop on errors.

```sh
(
  set -e
  printf '%s\n' \
    '5c561039153fb72e275a89d0efb336549e3b9bd7199aa3350c2f110d8365671e  primitive-worker-planner-1.6.0.mcpb' \
    '7e338da0cd8a32d9eacb8d593f58751e97156c4c5f3e60b6bc2fb1b959363437  connect.mjs' |
    if command -v sha256sum >/dev/null; then sha256sum -c -; else shasum -a 256 -c -; fi || exit 1
  unzip -qn primitive-worker-planner-1.6.0.mcpb
  node connect.mjs copilot
)
```

The helper verifies the server and chart and prints JSON without starting the server. Review both absolute paths and keep them out of Git. [Try one Copilot CLI session](../../docs/mcp-clients.md#plan-a-saved-report-in-copilot-cli) or [print your client’s configuration](#print-one-configuration) from this folder.

## Connect Worker Planner 1.5.0

**Lost a SvelteKit reply?** Skip setup. [Check the original hosted request](../sveltekit-hosted-report/README.md#read-the-reply)
as the same user or [confirm the local report](../own-function/sv/README.md).
Don’t submit again. If you already have a planner, [check the tools it offers](#check-a-sveltekit-latency-report)
before adding anything.

For a new manual connection, review the [server](https://github.com/primitivesystemsdev/examples/blob/worker-planner-v1.5.0/examples/worker-planner/server.mjs)
and [helper](https://github.com/primitivesystemsdev/examples/blob/worker-planner-v1.5.0/examples/worker-planner/connect.mjs).
If your policy allows unsigned bundles, save just these two files in a new
private folder on the machine running your client.

- [primitive-worker-planner-1.5.0.mcpb](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.5.0/primitive-worker-planner-1.5.0.mcpb)
- [connect.mjs](https://raw.githubusercontent.com/primitivesystemsdev/examples/worker-planner-v1.5.0/examples/worker-planner/connect.mjs)

From that folder on macOS or Linux, use Bash or Zsh, Node 22.24.0 or newer,
`unzip` and either `sha256sum` or `shasum`. Stop on any error.

```sh
(
  set -e
  if command -v sha256sum >/dev/null; then
    verify_planner_files() { sha256sum -c -; }
  elif command -v shasum >/dev/null; then
    verify_planner_files() { shasum -a 256 -c -; }
  else
    printf '%s\n' 'Verification requires sha256sum or shasum.' >&2
    exit 1
  fi
  printf '%s\n' \
    'b3dfe958e116cb0ce5011d44cebd2d6de786d78b25a78cb3e41877dd4dceb26b  primitive-worker-planner-1.5.0.mcpb' \
    'd8e6d2b4e50666b51253ac842ce7f85c79ecc547399ccfc7c66d016abe93733c  connect.mjs' | verify_planner_files >&2 || exit 1
  unzip -qn primitive-worker-planner-1.5.0.mcpb
  node connect.mjs claude
)
```

The helper checks the server and chart, then prints `mcpServers` JSON.
It starts no server and changes no settings. Review the absolute paths
and keep them out of Git. For one Claude Code session, save just the JSON
in a new private file outside your project. From the project run
`claude --mcp-config "/absolute/path/to/planner.json"`.
For [another client](#print-one-configuration), run its helper command
in this same 1.5.0 folder. Use either the plugin or the manual connection.

Check for `choose_worker_placement` and `compare_worker_counts` in the new
session. [Try a SvelteKit report](#check-a-sveltekit-latency-report)
or [plan monthly Next.js orders](#plan-a-monthly-report-in-nextjs).

## Connect Worker Planner 1.4.0

Using npm? [Connect First Worker 0.72.0 with `--mcp`](../first-worker-package/README.md#choose-a-worker-with-mcp), then [try the monthly call](#plan-a-monthly-report-in-nextjs). Skip the download below.

Otherwise use the [unsigned 1.4.0 bundle](https://github.com/primitivesystemsdev/examples/releases/tag/worker-planner-v1.4.0)
or [build from source](#build-from-source). Review the [server](https://github.com/primitivesystemsdev/examples/blob/worker-planner-v1.4.0/examples/worker-planner/server.mjs)
and [helper](https://github.com/primitivesystemsdev/examples/blob/worker-planner-v1.4.0/examples/worker-planner/connect.mjs)
first. Follow your installation policy. Start in a private directory on the
client machine with Bash or Zsh, curl, unzip and Node 22.24.0+. You’ll also need
`sha256sum` or `shasum` to verify both files.

```sh
(
  set -e
  umask 077
  if command -v sha256sum >/dev/null; then
    verify_planner_files() { sha256sum -c -; }
  elif command -v shasum >/dev/null; then
    verify_planner_files() { shasum -a 256 -c -; }
  else
    printf '%s\n' 'Verification requires sha256sum or shasum.' >&2
    exit 1
  fi
  mkdir worker-planner-1.4.0 || exit 1
  cd ./worker-planner-1.4.0 || exit 1
  file=primitive-worker-planner-1.4.0.mcpb
  curl -qfsSL --proto '=https' --proto-redir '=https' -o "$file" \
    https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.4.0/primitive-worker-planner-1.4.0.mcpb
  curl -qfsSL --proto '=https' --proto-redir '=https' -o connect.mjs \
    https://raw.githubusercontent.com/primitivesystemsdev/examples/worker-planner-v1.4.0/examples/worker-planner/connect.mjs
  printf '%s\n' \
    'd12e12fa263d80ceadf59ac4a8506b3b8490244bb42d6979eb392a898a02ecf6  primitive-worker-planner-1.4.0.mcpb' \
    '74ee325999a0a5d4b6269118c4b994a10415c07c96103e8449532b1bbd33cad0  connect.mjs' | verify_planner_files >&2 || exit 1
  unzip -qn "$file"
  node connect.mjs claude
)
```

Stop on any error. The last command prints `mcpServers` JSON without starting
a server or changing settings. If your client accepts this format, review the
`worker-planner-1.4.0/server.mjs` path before configuring one entry. Keep any
old folder intact. Start a new session and check for `exampleFor` before
[trying the monthly call](#plan-a-monthly-report-in-nextjs). To print the plan
without a model, [download and verify the 1.4.0 script](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/v1.4.0/README.md#try-a-90-second-report-offline)
beside `worker-planner-1.4.0/`. From the script directory, run
`node smoke-1.4.0.mjs "$PWD/worker-planner-1.4.0" --monthly mcpb`. Keep the
[1.3.1 checks](#try-a-90-second-report-before-connecting) with their original download.

</details>

## Use the desktop bundle

For Claude Desktop, check that your organization permits unsigned extensions and the runtime supports Node 22.24.0 or newer. Leave signature requirements in place. [Review the server and download the 1.13.0 bundle](#connect-worker-planner-1130). Skip the helper and keep the MCPB intact.

In the download folder, check the SHA-256 on macOS or use `Get-FileHash .\primitive-worker-planner-1.13.0.mcpb -Algorithm SHA256` in PowerShell. Stop unless the hash matches, ignoring case.

```sh
shasum -a 256 primitive-worker-planner-1.13.0.mcpb
# e107163867e697029b4f8b93e7af8673cc0ce6cb1cde8766ae4c25b86b7f9dfc
```

In [Claude Desktop](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop), open **Settings → Desktop app → Extensions → Manage → Advanced settings → Install Extension**. Select the verified file and review the permissions. If the planner is already connected, check its tools before adding another copy.

In a new session, use synthetic facts and review each call. [Try the Lambda forecast](#check-a-lambda-forecast-after-a-lost-reply) if the planner offers `lambda_forecast`, or [compare worker counts](#try-the-example).

For the [older 1.3.1 examples](#get-the-files), keep the [original bundle](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.3.1/primitive-worker-planner-1.3.1.mcpb) and check its hash separately. It lacks the Lambda option.

```sh
shasum -a 256 primitive-worker-planner-1.3.1.mcpb
# ca12b1036fdce684508ac03591babd10d9f851acc74055618b71bc3bdb99f8b1
```

## Connect a coding agent

For a new connection, [get 1.13.0](#connect-worker-planner-1130). The manual download below keeps the earlier 1.3.1 examples reproducible.

Already using the [First Worker 0.66.0 setup](https://github.com/primitivesystemsdev/examples/blob/59780db2d2e804a96e06a82f36448d03858bf501/examples/first-worker-package/README.md#choose-a-worker-with-mcp) with `--mcp`? It runs Planner 1.3.1. Keep it for placement and sizing. It lacks the monthly and Lambda selectors.

In Claude Code you can [install the Worker Planner plugin](../../plugins/worker-planner/README.md) for one project. It upgrades separately, so check which tools your installed version lists. Choose either the plugin or the manual steps below.

There are separate guides for [Cursor](../../docs/cursor-planner.md), [Emacs](../../docs/worker-in-emacs.md), [DeepChat](../../docs/mcp-clients.md#size-an-export-in-deepchat), [goose](#compare-two-exports-in-goose) and [MCPorter](#call-worker-planner-with-mcporter). For Gemini CLI, [check where the 1.4.0 extension is enabled](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/v1.4.0/README.md#install-for-a-project) and run `/mcp` to check for both tools. The [gallery](https://geminicli.com/extensions/?name=primitivesystemsdevprimitive-worker-planner) can list older versions.

You can use the [published bundle](https://github.com/primitivesystemsdev/examples/releases/tag/worker-planner-v1.3.1) without cloning the repo or installing npm packages. Use Bash or Zsh on macOS or Linux, Node 22.24.0 or newer, curl and unzip. Keep the files on the machine where the agent runs.

Review [the helper](https://github.com/primitivesystemsdev/examples/blob/worker-planner-v1.3.1/examples/worker-planner/connect.mjs) and [the server](https://github.com/primitivesystemsdev/examples/blob/worker-planner-v1.3.1/examples/worker-planner/server.mjs) first. The bundle is unsigned. Follow your organization's installation policy. The downloaded helper checks the server and chart against version 1.3.1 and prints settings. It never edits your configuration or starts the server.

Agreeing to install or connect the server is separate from approving a tool call. Neither one approves a deployment.

### Get the files

Start in a private directory where you can leave the new folder in place. Stop if any command fails. If you already [built 1.3.1 from source](#build-from-source), [skip to the client commands](#print-one-configuration). From `examples/worker-planner`, use the helper in that checkout and append `dist` to your command. The 1.3.1 helper lists both tools in the Codex, Copilot and Zed permissions. If you need 1.3.0 or 1.2.0, [keep the matching helper](#keep-an-older-bundle).

```sh
(
  set -e
  umask 077
  mkdir worker-planner-1.3.1 || exit 1
  cd worker-planner-1.3.1 || exit 1
  file=primitive-worker-planner-1.3.1.mcpb
  curl -qfsSL --proto '=https' --proto-redir '=https' -o "$file" \
    "https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.3.1/$file"
  curl -qfsSL --proto '=https' --proto-redir '=https' -o connect.mjs \
    https://raw.githubusercontent.com/primitivesystemsdev/examples/worker-planner-v1.3.1/examples/worker-planner/connect.mjs
  check_files() {
    if command -v sha256sum >/dev/null; then sha256sum -c -
    else shasum -a 256 -c -
    fi
  }
  printf '%s\n' \
    'ca12b1036fdce684508ac03591babd10d9f851acc74055618b71bc3bdb99f8b1  primitive-worker-planner-1.3.1.mcpb' \
    '1897d5eb6677baa826e7a87b46d982a89581b1f1f1348025b68bf984d931b994  connect.mjs' | check_files || exit 1
  unzip -qn "$file"
  pwd -P
)
```

### Try a 90-second report before connecting

Save [smoke-1.3.1.mjs](https://raw.githubusercontent.com/primitivesystemsdev/primitive-worker-planner/3a5bfd87e06ee8743f25065c488dc4767d53c8be/smoke-1.3.1.mjs) beside the `worker-planner-1.3.1` folder from [Get the files](#get-the-files). Leave the archive and helper inside. Review the script. In the parent folder, run `shasum -a 256 smoke-1.3.1.mjs` on macOS or `sha256sum smoke-1.3.1.mjs` on Linux. Stop unless the digest matches.

`78df14e78592b5df76ce7380f2f9c35d90557c724f094a4d3f467c77c6b7713e`

Run either check offline. Each starts the verified server, makes local calls and exits without running a job or using a model.

```sh
node smoke-1.3.1.mjs "$PWD/worker-planner-1.3.1" --report mcpb
node smoke-1.3.1.mjs "$PWD/worker-planner-1.3.1" --forecast mcpb
```

- `--report` shows why the 90-second query misses a ten-second deadline even with an empty queue. Compare `choices.liveOrders.path` (`database_queue`) with `choices.fixedSnapshot.path` (`compare_hosted`).
- `--forecast` prints a walkthrough for one machine. Review the commands individually. If you already tried saving `demo-1`, skip both `setup` and `save`. Run `confirm` from the original folder containing `forecast-worker/` with the unchanged input. Read the JSON even if the command exits successfully. Stop on an error, missing ID or conflict.

For the [1.3.1 Gemini ZIP](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/a7d9565cd49f4403f5270513eb21754e3361e351/README.md#verify-the-release-offline), pass its unpacked folder and replace `mcpb` with `gemini`.

#### Keep an older bundle

Keep the script, helper and unpacked files from the same release. The 1.3.0 script supports `--report`. The forecast walkthrough requires 1.3.1. For sizing alone, [1.0.0](https://github.com/primitivesystemsdev/examples/releases/tag/worker-planner-v1.0.0) is still available.

For the [1.3.0 bundle and matching helper](https://github.com/primitivesystemsdev/examples/blob/9d715cdacf1a2fa57d91de73dcea68170e370915/examples/worker-planner/README.md#get-the-files), [download and verify `smoke-1.3.mjs`](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/v1.3.0/README.md#try-a-90-second-report-offline). Save it next to the `worker-planner-1.3.0` folder. From that parent directory, run this with Node 22.24 or later.

```sh
node smoke-1.3.mjs "$PWD/worker-planner-1.3.0" --report mcpb
```

Look for `database_queue` under `choices.liveOrders`. The query needs access to live PostgreSQL tables after the request ends. Compare that with `choices.fixedSnapshot` and read each `nextCheck` before deciding where to run the job. No job starts.

For the [Gemini ZIP](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/v1.3.0/README.md#try-a-90-second-report-offline), pass its extracted folder and use `--report gemini`.

Use [the 1.2.0 download and matching helper](https://github.com/primitivesystemsdev/examples/blob/11b84ae228c3c6dcb1814a2a06a9943e940d44a8/examples/worker-planner/README.md#get-the-files). In a new private folder, [download and verify `smoke-1.2.mjs`](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/v1.2.0/README.md#try-a-90-second-report-offline) for the 1.2.0 bundle. Pass the absolute path to the verified 1.2.0 folder. Using 1.1.0? Keep the [previous script and instructions](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/a2d9e74851394b98aa3041d4969326581b22f8d8/README.md#try-a-90-second-report-offline) with that version.

```sh
node smoke-1.2.mjs "/absolute/path/to/worker-planner-1.2.0" --report mcpb
```

A 90-second job misses the 10-second request limit even without waiting.
Compare `liveOrders` and `fixedSnapshot` in the output. Follow the matching
`nextCheck` and `guide`. The planner runs locally and starts no job.

### Print one configuration

From your verified [1.13.0](#connect-worker-planner-1130), [1.12.0](#connect-worker-planner-1120), [1.11.2](#connect-worker-planner-1112), [1.11.1](#connect-worker-planner-1111), [1.11.0](#connect-worker-planner-1110), [1.10.1](#connect-worker-planner-1101), [1.10.0](#connect-worker-planner-1100), [1.9.0](#connect-worker-planner-190), [1.8.1](#connect-worker-planner-181), [1.8.0](#connect-worker-planner-180), [1.7.0](#connect-worker-planner-170), [1.6.0](#connect-worker-planner-160), [1.5.0](#connect-worker-planner-150) or original `worker-planner-1.3.1` folder, run one command. For a source build, use its own helper with `dist`, for example `node connect.mjs codex dist`. If you have an older version, keep its folder until the host lists both tools from the new one. Only 1.2.0 and later support `includeExample`. Review the absolute paths in the output. Keep these personal paths out of Git.

| Client | Command | Where to use the output |
| --- | --- | --- |
| [Codex](https://developers.openai.com/codex/mcp/) | `node connect.mjs codex` | Add the table to `.codex/config.toml` in a trusted project. Run `codex mcp get worker_planner --json` there to check the paths and tool list. |
| [Claude Code](https://code.claude.com/docs/en/cli-reference) | `node connect.mjs claude` | Save the JSON in a new private file outside your repo. From your project run `claude --mcp-config "/absolute/path/to/planner.json"` to use it for one session. |
| [VS Code with Copilot](https://code.visualstudio.com/docs/agents/reference/mcp-configuration) | `node connect.mjs copilot` | For a private workspace use `.mcp.json` at the workspace root. The Copilot harness reads the `mcpServers` object. [Compare a preview with a saved forecast](../../docs/mcp-clients.md#does-my-forecast-need-a-background-job). |
| [JetBrains AI Assistant and Junie](../../docs/jetbrains-worker.md) | `node connect.mjs claude` | Use the JSON in AI Assistant’s STDIO settings for one trusted project. Review server access before passing tools to Junie. |
| [Junie CLI](https://junie.jetbrains.com/docs/junie-cli-mcp-configuration.html) | `node connect.mjs claude` | `claude` selects the JSON format. It doesn't start Claude. Review the command before adding it to `.junie/mcp/mcp.json` at the root of one trusted project. Junie enables manual entries by default. Check `/mcp`. |
| [Zed Agent](https://zed.dev/docs/ai/mcp#as-custom-servers) | `node connect.mjs zed` | [Add the local server and profile](#try-the-six-reports-in-zed) in your user settings. |
| [OpenCode V2](https://opencode.ai/docs/mcp-servers/) | `node connect.mjs opencode` | [Optional offline check](#try-a-90-second-report-before-connecting). In a trusted project’s private `opencode.jsonc`, merge only `worker_planner` under `mcp.servers`. OpenCode starts Node automatically. Run `opencode mcp list` there to check the connection. |

Preserve existing settings. For Claude Code, Copilot and Junie, use the full JSON only in a new file. In an existing file, merge just the `worker_planner` entry into `mcpServers`. Stop if that name is taken. Keep one copy in each client and review any approval requests.

Start a new session. Check that the host lists both `compare_worker_counts` and `choose_worker_placement`. [Try the report](#choose-where-a-job-runs) and expand the tool call to check which server answered. To disconnect, close the session and remove only the entry you added. If you move the files or update Node, print the paths again.

### Try a query in VS Code or Cursor

No app needed. Open an empty private folder you trust. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Review [First Worker 0.101.0](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.101.0?activeTab=code) before running this in that folder. npm can download and run it without prompting.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.101.0 --where --demo query
```

Expect `database_queue`. The sample needs live PostgreSQL rows after the tab closes. It opens no database. You can stop here.

To compare a shared disk in chat, choose **one** project file below. Check your approval settings first. Skip setup if you can't review each tool call or the planner is already connected. Keep the file out of Git. In an existing file, merge only `worker_planner` under `mcpServers`. Stop on a name conflict.

[VS Code with the Copilot harness](https://code.visualstudio.com/docs/agents/reference/mcp-configuration) uses `.mcp.json` at the workspace root.

```json
{
  "mcpServers": {
    "worker_planner": {
      "type": "stdio",
      "command": "npx",
      "args": ["--offline", "--no", "--workspaces=false", "--ignore-scripts", "@primitivesystemsdev/first-worker@0.101.0", "--mcp"],
      "tools": ["choose_worker_placement", "compare_worker_counts"]
    }
  }
}
```

[Cursor](https://cursor.com/guides/coding-agent-mcp) uses `.cursor/mcp.json` at the project root.

```json
{
  "mcpServers": {
    "worker_planner": {
      "command": "npx",
      "args": ["--offline", "--no", "--workspaces=false", "--ignore-scripts", "@primitivesystemsdev/first-worker@0.101.0", "--mcp"]
    }
  }
}
```

Review the command before saving. Other clients can read these project files too. The editor needs the same npm cache as the terminal. If the package is missing, repeat the preview in the editor's environment. Keep `--offline` and `--no` in the settings.

Start a new session, check for `choose_worker_placement` on `worker_planner` and [compare both answers](../../docs/mcp-clients.md#where-should-my-slow-report-run). To disconnect, close the session and remove only the entry you added.

### Compare two exports in goose

Your first CSV export takes 90 seconds. The request ends after 10. Does the worker need live orders when it picks up the job, or can it use a small public snapshot saved at request time?

In [goose CLI 1.64.0](https://github.com/aaif-goose/goose/releases/tag/v1.64.0) you can save both cases as one [local recipe](https://goose-docs.ai/docs/guides/recipes/recipe-reference/). Start in the [verified bundle folder](#get-the-files) with the updated helper. This creates a fresh private folder for the exercise. Stop if it already exists or any step fails.

```sh
(
  set -eC
  umask 077
  recipe=$(node connect.mjs goose)
  mkdir ./goose-check &&
    cd ./goose-check &&
    mkdir -p ./.agents/recipes &&
    printf '%s\n' "$recipe" > ./.agents/recipes/first-export.json
)
```

Review the two inputs, the Node executable and the path to `server.mjs`. Keep the file private. Run both checks below from the same bundle folder. Each compares the file with fresh output before loading it. The first validates the recipe without starting a model.

```sh
(
  recipe=$(node connect.mjs goose) &&
    cd ./goose-check &&
    printf '%s\n' "$recipe" | cmp -s - ./.agents/recipes/first-export.json &&
    goose recipe validate ./.agents/recipes/first-export.json
)
```

Within `goose-check`, [goose scans the recipes folder](https://github.com/aaif-goose/goose/blob/360f14ee4502bc815f57a632632dd516c983e816/crates/goose/src/recipe/local_recipes.rs#L22-L38) for `goose recipe list --verbose`. Look for **Where should my first export run?** Listing can also check configured GitHub repositories.

For a [model-free check](#try-a-90-second-report-before-connecting), use the offline report. To ask goose instead, use an existing provider you trust. Your provider can receive the prompt, context and tool results, and may charge for the session. From the bundle folder, request [approval mode](https://github.com/aaif-goose/goose/blob/360f14ee4502bc815f57a632632dd516c983e816/documentation/docs/guides/environment-variables.md#L257) for this run.

```sh
(
  recipe=$(node connect.mjs goose) &&
    cd ./goose-check &&
    printf '%s\n' "$recipe" | cmp -s - ./.agents/recipes/first-export.json &&
    GOOSE_MODE=approve goose run --interactive --recipe ./.agents/recipes/first-export.json
)
```

The recipe [filters the two planner tools](https://github.com/aaif-goose/goose/blob/360f14ee4502bc815f57a632632dd516c983e816/crates/oi-kit-agent/src/mcp/mod.rs#L310-L315) to `choose_worker_placement`. Check each call against the recipe. Stop on unexpected tools or inputs. Expect `database_queue` for live orders and `compare_hosted` for the snapshot. [Check why the answer changes](#does-the-worker-need-the-database). No job needs to run. To remove the recipe, close the session and delete only `first-export.json` from the folder you created.

### Call Worker Planner with MCPorter

A report takes 90 seconds. The request times out after 10. The report reads live orders, the web host has temporary storage and there’s no queue. Where should you save the request?

You can check from the terminal without a model or an editor change. Start with [MCPorter 0.20.1](https://github.com/openclaw/mcporter/tree/v0.20.1) with Node 24 or newer and a verified copy of Worker Planner. [OpenClaw’s MCPorter skill](https://github.com/openclaw/openclaw/blob/d934de53e56341668599b605d857d6d532c8cb7d/skills/mcporter/SKILL.md) uses the same CLI.

For a monthly Next.js report, start in the [verified `worker-planner-1.4.0` folder](#connect-worker-planner-140). For the seven labels below, you can also use the [original `worker-planner-1.3.1` folder](#get-the-files). Create a new file outside your project. Stop on any error.

```sh
(umask 077 && set -C && node connect.mjs mcporter > planner.mcporter.json)
```

Review the file. Expect one server named `worker_planner`, the absolute Node and server paths in `command`, `lifecycle` set to `ephemeral` and both tools under `allowedTools`. Keep [`imports: []` and the explicit `--config`](https://github.com/openclaw/mcporter/blob/v0.20.1/docs/config.md#config-resolution-order) together so MCPorter skips your editor and other server settings. The call starts Node with access to your environment. Use a trusted shell without secrets and approve the command first. Use the seven labels below for a placement decision.

**First monthly report in Next.js 16?** If you’ve already tried saving it, [check the original report](../next-postgres/README.md#check-an-existing-report-in-your-app) and skip planning. With 1.4.0, add `"exampleFor": "nextjs_monthly",` after the opening brace in the JSON below. Expect `database_queue`. Read `nextReport.recovery` first and compare `nextReport.plan` with [the route check](#plan-a-monthly-report-in-nextjs). Stop for approval before running that command.

```sh
mcporter --config ./planner.mcporter.json call worker_planner.choose_worker_placement --output json --args - <<'JSON'
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": false,
  "calculation": "other", "jobSize": "unknown", "data": "sensitive"
}
JSON
```

Look for `path` set to `database_queue`. Read `nextCheck` before adding a worker. If your app and worker can write to the same private, persistent local disk on one machine, change just `sharedPrivateDisk` to `true`. You should see `local_worker`. If your current queue meets the deadline, `existingQueueMeetsDeadline: true` takes priority and gives `existing_queue`.

For a separate sizing check, use the [six sample reports](#try-the-example). Look for `firstOnTimeSlots` equal to 3.

```sh
mcporter --config ./planner.mcporter.json call worker_planner.compare_worker_counts --output json --args '{"source":"example","deadlineMs":60000,"maxWorkers":4}'
```

Neither call starts a job. If the files move or Node changes, create a fresh config. When finished, you can remove the private config you created.

### Try the six reports in Zed

In the command palette, open **zed: open settings file**. In your user settings, merge only `context_servers.worker_planner` and `agent.profiles.worker_planner`. Stop if either name is taken. Saving can start Node locally. Zed can forward configured servers to external agents.

In **Settings → AI → MCP Servers**, check that `worker_planner` is active. In a Zed Agent thread, [cycle profiles](https://zed.dev/docs/ai/agent-profiles#switch-profiles) to **Worker Planner** to change just that thread. The Worker Planner profile selects both tools. Your approval rules still apply.

> Use `worker_planner` to call `compare_worker_counts` with `{"source":"example","deadlineMs":60000,"maxWorkers":4}`. How many workers finish every report on time?

Check that the tool returned three workers. With two, one report takes 62 seconds. To disconnect, switch back to your usual profile and remove only the two entries you added.

## Build from source

Include [all five guides](../../llms.txt) from `worker-pilot/agent/` in the checkout. The build embeds them in the server. The installed server needs only its release files.

Use Bash or Zsh, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Start at the root of a private checkout you trust. The install downloads public npm packages, so it needs internet access. The tests need no model or account.

```sh
cd examples/worker-planner &&
  npm ci --ignore-scripts --workspaces=false &&
  npm run build &&
  npm test &&
  npm run demo
```

The demo replays [four jobs](#use-your-own-timings) at three deadlines. Look for 2 workers, then 3, then two jobs that miss the deadline even without waiting. The last three answers [compare places to run a report](#choose-where-a-job-runs).

Keep the files in `dist/` together. The server loads `comparison.html` from beside `server.mjs`. Print the two absolute paths your MCP host needs.

```sh
node -p 'process.execPath'
node -p 'require("node:path").resolve("dist/server.mjs")'
```

## Connect your own build

In [VS Code](https://code.visualstudio.com/docs/agent-customization/mcp-servers), add a server and choose **Command (stdio)**. Use the first path as the executable and the second as its only argument. Quote paths containing spaces. Keep the configuration personal unless the team wants to share it.

For [Claude Desktop](https://modelcontextprotocol.io/docs/develop/connect-local-servers), put the same paths in `claude_desktop_config.json`. If it already contains servers, add only the `worker-planner` entry. Use either this entry or the desktop bundle.

```json
{
  "mcpServers": {
    "worker-planner": {
      "command": "/absolute/path/to/node",
      "args": ["/absolute/path/to/dist/server.mjs"]
    }
  }
}
```

The host starts the server over stdio, with no localhost address or credentials.

## Try the example

Ask your assistant to call `compare_worker_counts` with source `example`, `deadlineMs` 60000 and `maxWorkers` 4. Leave out `jobs`.

The answer is three workers. With two, one job is late and the longest total is 62,000 ms. With three, none are late and the longest total is 45,000 ms. Totals run from arrival to finish. One report takes 45 seconds on its own, so even four workers miss a 44-second deadline.

Hosts that support MCP Apps can show a chart with a slider. Others still get the text and structured result.

## Choose where a job runs

A report takes 90 seconds. The request times out after 10. There’s no queue yet. The app and worker can both write to the same private directory on persistent local disk. With version 1.1.0 or later, ask your assistant to call `choose_worker_placement` with these seven fields.

```json
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": true,
  "calculation": "standalone_typescript", "jobSize": "small", "data": "non_sensitive"
}
```

You should see a suggestion to use a local queue. Save the request and its owner before returning 202. Try it with one synthetic job. Stop the app, run the worker and reopen the same request. You should get one result.

By default the structured reply includes `path`, `reason`, `nextCheck` and a link in `guide`. The first matching row wins.

| Fact | Path |
| --- | --- |
| `existingQueueMeetsDeadline` is true | `existing_queue` |
| `mayRunInRequest` is true when the job fits the request budget and can stop with the request | `inline` |
| `mayRunInBrowser` is true when the browser can run the code, the user may see the code and data, and closing the tab may cancel the job | `browser` |
| `sharedPrivateDisk` is true when both processes can write to one private directory on the same machine’s persistent local disk | `local_worker` |
| `standalone_typescript`, `small` and `non_sensitive` all apply | `compare_hosted` compares a worker on your database with Primitive |
| Anything else | `database_queue` |

- For `calculation`, use `standalone_typescript` for JSON in and out with no network, side effects, filesystem or native dependencies. Otherwise use `other`.
- For `jobSize`, use `small` if the serialized job is at most 256 KiB including its wrapper, the result is at most 64 KiB and each attempt takes comfortably under an hour. Otherwise use `large` or `unknown`.
- For `data`, use `non_sensitive`, `sensitive` or `unknown`.

Run `npm run demo` from your [source build](#build-from-source) to try it without a model. The last three calls start with the report above, then set `sharedPrivateDisk` to `false`, then also set `calculation` to `other` for live rows. Look for a local queue, a comparison with hosted execution, then a database queue.

Send the labels only. Keep your code and data out of the conversation. [Check current limits and cost](../../docs/first-worker.md#choose-where-the-job-runs) before considering hosted execution. Uploads and deployments need separate approval.

### Check a TypeScript report you already have

**Already tried to submit the report?** As the original owner, check the saved request in the app and stop. For a saved First Worker job, follow the original worker’s `confirm` instructions on the same disk with the original ID and exact input bytes. Stop on `conflict` even at exit 0. Never resubmit to check.

For a new 90-second report on small, non-sensitive JSON, with no queue or shared disk, call `choose_worker_placement` once. Omit `includeExample`. If your client doesn't list `typescript_function`, omit `exampleFor` and follow the linked checks below.

```json
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive","exampleFor":"typescript_function"}
```

Expect `compare_hosted`. **Can both processes write to one private directory on the same machine’s persistent disk?** Change only `sharedPrivateDisk` to `true` and expect `local_worker`.

Read `example.existingJob` first. For a new report, check `example.checkInput`. Worker Planner 1.11.0, 1.11.1, 1.11.2, 1.12.0 or 1.13.0 picks the input check for your path.

- `local_worker` uses `--check-input` for JSON and the local size limit. A millisecond timestamp can pass locally and exceed the hosted range.
- `compare_hosted` uses `--check-stage-input` to [check the hosted input rules locally](../first-worker-package/README.md#will-the-hosted-trial-accept-this-sample). Nothing is uploaded. For example, `[{"units":3},{"units":5},{"units":"7"}]` fails at item 3. Use the number `7` if the report expects numbers.

Worker Planner 1.10.0 and 1.10.1 show the hosted input check on both paths. For a local job use `--check-input` instead. Version 1.9.0 omits the local checklist. Keep an existing queue if it meets the deadline.

To compare both answers without a model, you can complete the [source build](#build-from-source) in a current checkout and run this from `examples/worker-planner`.

```sh
npm run demo -- --typescript
```

The demo runs none of the listed commands and starts no job. An older checkout ignores the flag and prints worker counts instead.

Never send the planner your function, sample or IDs. The checklist pins First Worker 0.82.1 separately from the server. Ask before downloading or running the CLI. Check a new synthetic input and expect `"ok":true`. Then [check the function path](../first-worker-package/README.md#try-your-function-before-choosing-a-queue) with the same input and look for `"mode":"review"`. Neither check runs your code. Stop on any error.

**Stop before running code.** Review the function and its imports. Get separate permission to execute trusted code with `--run-trusted`. Run it in a writable development checkout. The temporary queue goes inside the app package, so access to `/tmp` alone is insufficient. Expect `"after":"succeeded"` and the answer you wrote down beforehand. This local trial is temporary and leaves no durable ID.

**Stop again before setup.** Ask before choosing a host or adding a worker. For a pure function with a shared disk and no queue, the [TypeScript guide](https://primitivesystemsdev.github.io/examples/skills/#first-typescript-worker) shows how to time it and recover a saved job by ID.

### Preview a Python calculation you already have

**Already started a trial or lost its reply?** Skip setup. With permission, [check a ZIP trial](../../python/own_calculation/ZIP.md#already-started-or-lost-the-reply) beside the original `trial.py` or [check a checkout trial](../../python/own_calculation/README.md#check-the-receipt) with the original files. This never imports your calculation. If the check cannot confirm the result, keep the folder and stop. Never repeat the run to check. For a report saved in your app, read its original URL as its original owner instead.

Have a synchronous `calculate(batch)` and want to test one known answer before wiring up FastAPI? Check whether `choose_worker_placement` lists `python_function` under `inputSchema.properties.exampleFor.enum`. If listed, call it once with the facts below. Omit `includeExample`. Keep your code, files, paths and data out of chat.

```json
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":true,"calculation":"other","jobSize":"small","data":"non_sensitive","exampleFor":"python_function"}
```

Expect `local_worker`. Read `example.existingJob` and `example.confirm` before any setup. The checklist is specific to this combination of facts. If both processes cannot share a private directory on persistent local disk, set `sharedPrivateDisk` to `false` and expect `database_queue` without this example. On older connections omit `exampleFor` and use the [local guide](../../python/own_calculation/README.md).

**Starting without a checkout?** In Worker Planner 1.11.1, 1.11.2, 1.12.0 or 1.13.0, `example.review` names `python-calculation-trial.zip` and `example.setup` checks the archive before extracting it. Follow the [source ZIP steps](../../python/own_calculation/README.md#start-with-the-source-zip). If your 1.11.0 connection suggests a wheel, you can follow the ZIP guide from start to finish. Review the source and stop unless all eight setup tests pass. For a known answer, [pack 25 units](../../python/own_calculation/ZIP.md#count-cartons) in cartons of 12. Expect three cartons and eleven empty slots.

To preview the same checklist without a model, complete the [source build](#build-from-source) and run this from `examples/worker-planner`.

```sh
npm run demo -- --python
```

This prints steps only. For a fresh trial, get permission before downloading, installing or reading files. Review the module and its imports, then get separate approval to execute it. For [your own file in the ZIP](../../python/own_calculation/ZIP.md#your-own-function), supply a synthetic `input` and an independently calculated `expected`. The [checkout instructions](../../python/own_calculation/README.md#try-your-own-file) and [ranking example](../../python/own_calculation/README.md) also remain available. Keep the private trial folder for recovery.

### Should a statement include later edits?

In Worker Planner 1.8.1, 1.9.0, 1.10.0, 1.10.1, 1.11.0, 1.11.1, 1.11.2, 1.12.0 or 1.13.0, try these synthetic facts with `choose_worker_placement`. No example selector is needed.

```json
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"other","jobSize":"unknown","data":"sensitive"}
```

Expect `database_queue`. Read `nextCheck` first. If a save is uncertain, check the original request and stop. For a new statement, freeze the owner, revision and ordered inputs before returning 202. Later edits must leave the PDF unchanged. Recheck access to every page on download. Query live rows only when edits should appear.

### Try a saved report

**Lost a reply?** Check the original request in the same app and account. Skip setup and never save again to check.

For a new trial, check `choose_worker_placement` in `tools/list`. Only use a value listed in `inputSchema.properties.exampleFor.enum`. Omit `includeExample`. If the value is missing, the linked examples also work without the planner.

- [Fastify build report](../fastify-report/README.md#save-an-approved-build-report). With the seven facts above, add `"exampleFor": "fastify_approved"`. Expect `local_worker`. Read `fastifyReport.existingJob` first. Running the separate demo shows an 800-byte increase.
- [Overdue bills](https://github.com/primitivesystemsdev/examples/releases/tag/saved-bills-8430bb14). For a small, non-sensitive query with separate app and worker disks, change `sharedPrivateDisk` to `false` and `calculation` to `"other"`. Add `"exampleFor": "postgres_bills"`. Expect `database_queue`. The steps in `example` use a local PGlite trial. After a payment the saved count stays at two while a fresh count drops to one.

For example, ask for a read-only recommendation before setting up a worker.

> Call only `choose_worker_placement` once with `exampleFor` set to `fastify_approved`. A 90-second build report must outlive a 10-second request and the browser tab. There’s no queue. The app and worker share a private, persistent local disk. The calculation is small, standalone TypeScript on a non-sensitive snapshot. Recommend where it should run and show the recovery step. Stop before setup. Don’t read files or run commands.

Use the actual facts for your app. If the requested steps are absent, follow `nextCheck`. The planner returns commands without running them. Ask before downloading, saving or starting work.

### Check a Lambda forecast after a lost reply

**Already clicked Start?** In the original app as the same owner, use only `GET /reports/{id}` with the original ID. Keep the ID out of chat. On `409 unknown`, [reconcile the claim](../lambda-forecast/README.md#what-gets-saved). Never repeat the POST to check.

The sample is fast enough to run inline. Suppose a larger forecast outlasts the HTTP API request and must finish after the tab closes. There’s no queue or shared disk. The TypeScript calculation needs only a small, non-sensitive snapshot. Keep access checks and DynamoDB in the app.

Use [Worker Planner 1.13.0](#connect-worker-planner-1130), [1.12.0](#connect-worker-planner-1120), [1.11.2](#connect-worker-planner-1112), [1.11.1](#connect-worker-planner-1111), [1.11.0](#connect-worker-planner-1110), [1.10.1](#connect-worker-planner-1101), [1.10.0](#connect-worker-planner-1100), [1.8.0](#connect-worker-planner-180) or a [source build](#build-from-source). Planner 1.7.0 and earlier lack this selector. In `tools/list`, check `choose_worker_placement` → `inputSchema.properties.exampleFor.enum`. If `lambda_forecast` is absent, omit `exampleFor` or use the [rehearsal ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/lambda-forecast-f91d82dc) directly. If listed, omit `includeExample`.

```text
Call choose_worker_placement once. Show path and example.existingJob first. Don't download anything, run commands or change files.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive","exampleFor":"lambda_forecast"}
```

Expect `compare_hosted` with instructions in `example`. Other placements omit the Lambda steps. The planner returns commands without running them.

For a separate trial, ask before downloading, installing or running tests. Verify the ZIP’s SHA-256 against `ee94d211a4cff3eb3eceb2d15636f1b58abf35789eff95734920e4994bc3c314` before extracting. Follow the root README. The offline tests simulate a lost 202 and recover 379 stockouts in 1,000 years without a second submission. No AWS account, deployment or paid run is involved.

### Check a SvelteKit latency report

The app has ten seconds to respond. A report takes 45 and needs to finish
after the user closes the tab. It can run on a small, non-sensitive snapshot.

**Already tried saving or approving?** [Check the original hosted request](../sveltekit-hosted-report/README.md#read-the-reply)
or [confirm the local request](../own-function/sv/README.md). Skip setup.

For a new example, check `tools/list` for `sveltekit_latency` in
`choose_worker_placement` → `inputSchema.properties.exampleFor.enum`.
The 1.4.0 tool also has `exampleFor`, but only accepts `nextjs_monthly`.
If the option is missing, omit `exampleFor`. [Connect 1.5.0](#connect-worker-planner-150) or
[try the lost reply directly](../sveltekit-hosted-report/README.md#try-a-lost-reply).

If listed, omit `includeExample`. For a host without persistent disk, use these labels.

```text
Call choose_worker_placement once. Show me how to recover a lost reply before I choose a worker. Don't run commands or change files.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive","exampleFor":"sveltekit_latency"}
```

Expect `compare_hosted`. The `svelteReport` rehearsal uses the real SDK
with simulated replies. It needs no key or credit. A real check requires
the original account and server-side read access.

If the app and worker do share a private persistent disk, set
`sharedPrivateDisk` to `true`. Expect `local_worker`. The [local
page](../own-function/sv/README.md#start-a-new-app-with-a-report-page)
lets you save once, stop Vite and check the answer after a restart.

Both exercises should show 20 requests, p95 260 ms and two over budget.
The planner only prints instructions. Check with the developer before
downloading, running or uploading anything.

### Plan a monthly report in Next.js

Already tried saving? Keep the original database and [check the report in your app](../next-postgres/README.md#check-an-existing-report-in-your-app) with the same account, ID and month. Skip setup. If your queue meets the deadline, keep using it.

For a first worker in a Next.js 16 TypeScript App Router project, use [your connected planner](#ask-in-your-editor). If `choose_worker_placement` offers `nextjs_monthly` in `exampleFor`, ask for one call with these facts. Omit `includeExample`.

```json
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": false,
  "calculation": "other", "jobSize": "unknown", "data": "sensitive",
  "exampleFor": "nextjs_monthly"
}
```

Expect `database_queue` and read `nextReport.recovery` first. If the tool lacks `nextjs_monthly`, omit `exampleFor` and continue only on `database_queue`.

Keep an existing `postgres-worker/` and skip setup. For a new worker, choose the app package serving the signed-in page. Ask before downloading or running First Worker. Use npm 11 with Node 24.24+ on 24.x or 26.15.1+ on 26.x. The `--yes` flag skips npm’s prompt.

First Worker 0.101.0 starts Worker Planner 1.13.0 over npm. For the separate route check, `nextReport.plan` uses First Worker 0.92.1. Some older planners suggest `0.71.0` without JSON.

For a new check, use the command below once. Stop after any refusal. Keep both flags in order. `--json` alone runs the CSV demo. The plan reads names without loading app code or writing project files.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --plan-next-report --json
```

Read one JSON object. Require `schemaVersion: 1`, `stop: true` and `setupAuthorized: false`. Stop on errors, missing fields or mismatches.

- **Exit 2, `ok: false`, `REVIEW_BY_HAND` or `workerStatus: "unknown"`**. Stop. Read `code` and `message` and inspect the layout by hand. Leave existing files in place.
- **Exit 0 with `REVIEW_EXISTING_WORKER` or `workerStatus: "existing"`**. Keep the original worker, route and database. Skip setup even when the plan suggests a route.
- **Exit 0 with `ok: true`, `REVIEW_BEFORE_SETUP` and `workerStatus: "missing"`**. Review `route`, `panel`, `client`, `access` and every `review` item. Check `code` against `reportPath`. `PLAN_REPORTS` uses `/reports`. `PLAN_API_REPORTS` keeps the reports page and uses `/api/reports`.

For example, keep `app/(dashboard)/reports/page.tsx` and `app/(marketing)/feed.xml/route.ts`. Expect `PLAN_API_REPORTS` and `app/api/reports/[[...path]]/route.ts`. Stop if they differ. Check rewrites, middleware, permissions and existing callers. [Creating inactive templates and testing offline](../first-worker-package/README.md#add-a-background-worker-to-nextjs) needs separate approval.

### Try one report before choosing a database

With 1.2.0 or later, you can ask for a walkthrough. If you already submitted a report, check the original request in the same account first. Skip setup and keep the original worker.

For a new export, try this prompt.

```text
Call choose_worker_placement once. Our report reads live orders.
{"mayRunInRequest": false, "existingQueueMeetsDeadline": false,
 "mayRunInBrowser": false, "sharedPrivateDisk": false,
 "calculation": "other", "jobSize": "unknown", "data": "sensitive",
 "includeExample": true}
Show the example and stop. Do not download anything or run a command.
```

Expect `database_queue`. The planner returns instructions in plain text and in `example`. It leaves your project alone. For [your own PostgreSQL query](../postgres-report/README.md), skip the sample commands. The two commands below test only the sample orders route and need no database, driver or web server.

1. Read `existingJob` and `before`. For a fresh trial, start in an empty private folder with Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11.
2. With permission, run `setup` there. It downloads [First Worker 0.52.0](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.52.0). Review the generated files in `postgres-worker/`.
3. Run `test` from the same folder. Two tests check which requests the routes reject, including a missing owner and an oversized body. They don’t test your app’s access controls or write to a database.

To save and finish a report, [try a disposable PostgreSQL database](../postgres-service/LOCAL.md) separately.

**What if the worker needs only a saved input?** Try `"includeExample": true` with the [first prompt](#choose-where-a-job-runs). Worker Planner 1.3.1 uses [First Worker 0.64.0](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.64.0) to save one forecast and check it from a fresh process. Expect 623 stockouts in 10,000 simulated months. For a `compare_hosted` answer you can compare that result locally. Stop if the staging folder already exists, staging fails or the results differ. Nothing is uploaded.

**Did the terminal close or the worker fail?** For the forecast’s `demo-1`, skip setup and save. From the original folder containing `forecast-worker/`, check the unchanged input against the saved request. If you started with Worker Planner 1.3.0, keep the generated files. Ignore any suggestion to run a bare `node first-job/worker.mjs status demo-1` there. It can report success for a different queue.

```sh
node forecast-worker/first-job/worker.mjs confirm demo-1 < forecast-worker/sample.json
```

If it succeeded, use the planner’s `result` command. If it’s pending, fix the cause and check that no worker is active before using `run` once. Confirm again, even after a failure. Stop if confirmation fails, the ID is missing or the input conflicts.

An existing queue, the browser or the request itself may already be enough. Those decisions have no example. Omit `includeExample` for a decision alone or when using 1.1.0.

### Does the worker need the database?

Try these two requests with the planner connected. The report takes 90 seconds in both cases. Change what the worker needs to read.

```text
Use choose_worker_placement for a report that reads live orders.
The app and worker run on separate machines. It must finish after
the request ends and the tab closes. Keep unknowns until I confirm.
{"mayRunInRequest": false, "existingQueueMeetsDeadline": false,
 "mayRunInBrowser": false, "sharedPrivateDisk": false,
 "calculation": "other", "jobSize": "unknown", "data": "unknown"}
Show path and nextCheck. Stop before running a job.
```

Expect `database_queue`. If a save is uncertain, [check the original request](../postgres-report/README.md#check-the-request) first. For a new report, planners from 1.3.0 onward distinguish two cases.

- **Your own TypeScript query.** [Use the PostgreSQL worker](../postgres-report/README.md#use-your-own-tables) if the worker can read the same primary and the result fits 64 KiB. Each attempt reads current rows. If the answer must reflect the original approval, save a snapshot instead.
- **Sample orders.** [Try the generated route](../tanstack-postgres/README.md#try-the-route-before-changing-your-app) to see which user can read the result.

```text
Use choose_worker_placement again. The app now saves a small,
non-sensitive snapshot. A standalone TypeScript calculation needs
only that JSON and returns a small result. No files or network.
{"mayRunInRequest": false, "existingQueueMeetsDeadline": false,
 "mayRunInBrowser": false, "sharedPrivateDisk": false,
 "calculation": "standalone_typescript", "jobSize": "small", "data": "non_sensitive"}
Show path and nextCheck. Stop before uploading or running anything.
```

Expect `compare_hosted`. [Compare the saved calculation locally](../../docs/first-worker.md#take-the-finished-calculation-to-a-serverless-app) before choosing a host. Running your own job on Primitive costs money. If an existing queue meets the deadline, change `existingQueueMeetsDeadline` to `true` in either example. Both return `existing_queue`.

## Try a Python worker from source

Do the app and worker share one private disk, or do they share PostgreSQL? The answer changes what you can recover after a restart.

**Already pressed Save?** Skip setup. For a [FastAPI export](https://github.com/primitivesystemsdev/examples/blob/5271473f691507f1d05b9ce0a156b50e9afcb824/python/postgres_reports/readings/README.md#save-once-and-check-by-id), check the same request as the original owner. For a [NiceGUI invoice match](https://github.com/primitivesystemsdev/examples/tree/69663cf16634b474feedec5cbfff9f76c20ab1ac/python/nicegui_invoice), open the original account with the same SQLite file and choose **Check again**.

For a new connection, choose the [Worker Planner 1.13.0 bundle](#connect-worker-planner-1130), [First Worker 0.101.0 over npm](../../docs/mcp-clients.md#plan-a-python-worker-with-npm) or a [source build](#build-from-source). Keep an existing 1.7.0 or 1.8.0 connection for both examples. On 1.6.0 or earlier, omit `exampleFor` and use the same seven facts for placement. Use synthetic inputs only. Leave IDs, files, connection strings and customer data in the app.

A new FastAPI export uses private readings and produces a 2 MiB CSV. A response timeout should leave a request the worker can still pick up.

```text
Call only choose_worker_placement once. Show path, example.existingJob and then the remaining steps. Don't read files or run commands.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"other","jobSize":"large","data":"sensitive","exampleFor":"fastapi_csv"}
```

Expect `database_queue`. The example tests the real process against a disposable PostgreSQL database. The app checks both CSV parts, then confirms that cleanup kept the receipt. [Review the test and the Railway setup](https://github.com/primitivesystemsdev/examples/blob/5271473f691507f1d05b9ce0a156b50e9afcb824/python/postgres_reports/readings/RAILWAY.md).

A new NiceGUI app and its worker share a private, persistent disk on one machine. The calculation is small but needs to survive a server restart.

```text
Call only choose_worker_placement once. Show path, example.existingJob and then the remaining steps. Don't read files or run commands.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":true,"calculation":"other","jobSize":"small","data":"non_sensitive","exampleFor":"nicegui_invoice"}
```

Expect `local_worker`. The [locked example](https://github.com/primitivesystemsdev/examples/releases/tag/nicegui-invoice-69663cf1) uses the same request ID for two accounts. North needs two invoices and South needs three.

Both options return instructions in `example`. They run nothing. Choose just one, omit `includeExample` and review the steps before running anything.

## Use your own timings

Using LangChain.js? [Replay three exports without a model](../langchain-worker-planner/README.md) to see when a third worker helps and when a single export already takes too long.

For a private CSV, [pipe the timings to the local client](TRACE.md#compare-a-busy-window) or [try new deadlines for two customers](TRACE.md#try-a-new-deadline-for-two-customers). You can also [use a browser](https://primitivesystemsdev.github.io/examples/) or the [queue replay](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.27.0) for one to 64 workers. To try the tool in chat, use these synthetic numbers.

Pass this to `compare_worker_counts`.

```json
{
  "source": "timings",
  "deadlineMs": 4000,
  "maxWorkers": 3,
  "jobs": [
    { "arrivalMs": 0, "runMs": 4000 },
    { "arrivalMs": 0, "runMs": 4000 },
    { "arrivalMs": 1000, "runMs": 2000 },
    { "arrivalMs": 9000, "runMs": 1000 }
  ]
}
```

| `deadlineMs` | `firstOnTimeSlots` |
| --- | --- |
| 3999 | `null` |
| 4000 | 3 |
| 5000 | 2 |

At 3999, two jobs run longer than the deadline, so `lateEvenWithoutWaiting` is 2. More workers can't fix that. If it is 0 and the answer is `null`, try a higher `maxWorkers`, up to 64.

Send 1 to 128 jobs in arrival order. Use relative times in whole milliseconds. The maximum for any time you supply is 86,400,000 ms. Leave queue wait out of `runMs`. A job that finishes exactly on the deadline counts as on time.

## Know what leaves your machine

The server reads no project or job files, makes no network requests and starts no jobs. Your MCP host sees your messages, the timings or placement answers, any request for an example, and the results. It may send them to a model and keep them in chat history. Send only values you're happy to share, and don't paste code or records to answer the placement questions. Results omit the job list, but a maximum can still reveal one job's timing.

## Test the answer

The replay assumes an empty queue at the start and independent workers that run at a fixed speed. It leaves out startup, retries and contention for CPU, memory or a database. The same input always gives the same estimate, but real workers may be slower.

Before paying for hosting, [measure real CSV exports](../../worker-pilot/measure-exports.md) on your own machine. From the repository root, this command compares the replay with two real workers using synthetic data.

```sh
node worker-pilot/measure-exports.mjs --compare
```

Then [edit a TypeScript job](../../docs/first-worker.md) and time your own work. The [worker count guide](../../docs/how-many-background-workers.md) works through the example.
