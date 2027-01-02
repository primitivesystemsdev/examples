# Check job limits and costs from your coding agent

Worker Planner runs locally over stdio. For limits, prices or examples, use the separate [public documentation server](#look-up-limits-and-examples-over-http).

**Before you add a queue**, [read the fee report example with MCP Inspector](#read-a-nodejs-guide-with-mcp-inspector). You can check the expected answer without a model.

**SvelteKit latency report?** [Check the original request or try the lost-reply demo](../examples/worker-planner/README.md#check-a-sveltekit-latency-report). If you already tried saving or approving, skip setup. For a first connection, choose [Tuff for Cursor](#add-worker-planner-to-cursor-with-tuff) or [manual setup](../examples/worker-planner/README.md#connect-worker-planner-150).

**Fastify build or overdue bills?** [Try one Copilot CLI session](#plan-a-saved-report-in-copilot-cli) before setting up a worker.

## Where should my slow report run?

**Lost a save reply?** Check the owner, ID and input in the original store and stop. Don’t resubmit or paste them into chat. If the report must reflect approved rows, [plan a fixed statement with Worker Planner 1.8.1](../examples/worker-planner/README.md#should-a-statement-include-later-edits).

**Have a Python `calculate(batch)` function?** [Preview a local trial](#plan-a-python-worker-with-npm) before connecting it to FastAPI. If you already ran the trial, [check the original ZIP files](../python/own_calculation/ZIP.md#already-started-or-lost-the-reply) or [check the original checkout trial](../python/own_calculation/README.md#check-the-receipt) and stop.

**Ready to save your first local report?** [Preview the proposed files](../examples/worker-planner/README.md#preview-setup-for-a-first-typescript-worker) with `typescript_setup` in Worker Planner 1.13.0. You can check all 12 files before running the function.

**Have an existing TypeScript report?** Check whether `choose_worker_placement` lists `typescript_function` under `exampleFor`. With Worker Planner 1.11.0, 1.11.1, 1.11.2, 1.12.0 or 1.13.0, [compare the local and hosted input checks](../examples/worker-planner/README.md#check-a-typescript-report-you-already-have). Versions 1.10.0 and 1.10.1 show the hosted check on both paths. For a local job, use `--check-input`. Keep your code and sample in your project.

A 90-second report needs live PostgreSQL rows and has to finish after the tab closes. There's no queue. Can the app and worker share a private, persistent disk?

[Connect VS Code with Copilot](#connect-vs-code-with-copilot), [use Cursor without a terminal](#connect-cursor-without-a-terminal) or [try one Claude Code session](#claude-code). Already connected? Use the name of your existing planner in the prompt. The planner starts no jobs. Your editor may send prompts and results to a model, so use only these synthetic facts.

```text
Call only choose_worker_placement on worker_planner. Don't read files or run commands.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"other","jobSize":"small","data":"sensitive"}
Repeat with only sharedPrivateDisk changed to true. Show both paths.
```

- **Separate disks** → `database_queue`. [Keep the query beside the PostgreSQL primary](../examples/first-worker-package/README.md#bring-your-own-postgresql-query).
- **Shared disk** → `local_worker`. The app and worker can share a queue on one machine. The [two-request SQLite demo](first-worker.md#keep-a-worker-you-can-edit) uses synthetic data. For live rows, the worker still needs PostgreSQL access. [Try the query](../examples/postgres-report/README.md#try-a-query) before wiring it into the app.

Keep an existing queue if it already meets the deadline. Already have a `/reports` page? [Plan a monthly orders route in Next.js](#where-can-a-first-monthly-worker-add-a-route).

[Compare a browser preview with a saved forecast in VS Code](#does-my-forecast-need-a-background-job) using the local Worker Planner. In Cursor, [choose where to run a live query](cursor-planner.md) with the same local server. In a terminal, [choose where a 90-second report runs with MCPorter](../examples/worker-planner/README.md#call-worker-planner-with-mcporter).

### Connect VS Code with Copilot

Already connected? Skip setup. Before connecting, check the [official registry entry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.primitivesystemsdev%2Fworker-planner/versions/1.13.0) for Worker Planner 1.13.0 and `@primitivesystemsdev/first-worker@0.101.0` with `--mcp`. If the version is missing, keep your existing setup and check again later. No Primitive key is needed.

1. In an empty trusted folder, [review the download, preview the query and copy the VS Code configuration](../examples/worker-planner/README.md#try-a-query-in-vs-code-or-cursor). To limit this example to one tool, keep only `"choose_worker_placement"` in `tools`.
2. Save it as `.mcp.json` at the workspace root. Create the file directly if guided setup omits it. [MCP: Open Workspace Folder MCP Configuration](https://code.visualstudio.com/docs/agents/reference/mcp-configuration) opens a different file, `.vscode/mcp.json`. Keep the project config out of Git.
3. Choose **Copilot** and start a new session. Under **Chat: Open Customizations → MCP Servers**, check for `worker_planner`. Stop if you can’t approve each call. [Compare the two disk options](#where-should-my-slow-report-run) and verify both calls used `choose_worker_placement`. To disconnect, remove only the entry you added.

**Lost just the planner reply?** If you might have saved a real job, check the original request and stop. Otherwise, after the preview in step 1, you can repeat the comparison in the same empty folder without chat, a download or a database. Use Bash or Zsh.

```sh
(
  for disk in false true; do
    printf '{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":%s,"calculation":"other","jobSize":"small","data":"sensitive"}\n' "$disk" |
      npx --offline --no --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.101.0 --where || exit 1
  done
)
```

Expect `database_queue`, then `local_worker`. If npm reports `ENOTCACHED`, check that the editor and terminal use the same npm cache. With approval, repeat the preview there and start a new Copilot session. Keep `--offline` and `--no` in the editor.

### Connect Cursor without a terminal

Already connected? Use the existing planner. This preset keeps Worker Planner 1.8.0. Review [cursor.json](../examples/worker-planner/cursor.json) and [First Worker 0.81.0](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.81.0?activeTab=code) before saving anything. Cursor needs npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Starting the server lets `npx --yes` download and run the package without another prompt. For 1.13.0 without downloads from Cursor, use the [offline settings after a terminal preview](../examples/worker-planner/README.md#try-a-query-in-vs-code-or-cursor) instead.

With permission, save the JSON unchanged as [`.cursor/mcp.json`](https://cursor.com/guides/coding-agent-mcp) in an empty trusted project. Keep it out of Git. If the file exists, merge only `worker_planner` under `mcpServers` and stop on a name conflict. Keep tool approvals on. Check for `choose_worker_placement`, then [compare the two disk options](#where-should-my-slow-report-run). Remove only the entry you added to disconnect.

### Plan a Python worker with npm

**Already saved a request or unsure?** Skip setup. [Check the export by ID](../python/postgres_reports/readings/README.md#save-once-and-check-by-id) as the original owner. For the [NiceGUI match](../python/nicegui_invoice/README.md), reopen the same account on the original database and choose **Check again**. Keep IDs and data out of chat.

**Already started a local Python trial?** With permission, [check a ZIP trial beside the extracted `trial.py`](../python/own_calculation/ZIP.md#already-started-or-lost-the-reply) or [check a checkout trial](../python/own_calculation/README.md#check-the-receipt). If the check cannot confirm a result, keep the folder and stop. Never repeat the trial to check.

**Testing your own `calculate(batch)`?** Look for `python_function` in `choose_worker_placement` under `inputSchema.properties.exampleFor.enum`. If present, [preview a trial with a known answer](../examples/worker-planner/README.md#preview-a-python-calculation-you-already-have) with synthetic facts. Expect `local_worker`. Read `example.existingJob` first. Planners 1.11.1, 1.11.2, 1.12.0 and 1.13.0 print the source ZIP steps. If the selector is missing or 1.11.0 suggests a wheel, [use the ZIP guide](../python/own_calculation/README.md#start-with-the-source-zip) without changing your connection. Verify the archive and run all eight setup tests before trying one known answer.

A CSV export can use PostgreSQL across machines. An invoice match on one machine can use a private SQLite file. If your queue already handles the work on time, keep it.

If `choose_worker_placement` already lists `fastapi_csv` or `nicegui_invoice` in `inputSchema.properties.exampleFor.enum`, use the matching [synthetic prompt](../examples/worker-planner/README.md#try-a-python-worker-from-source). The answer starts with how to recover. Stop before running commands.

For a new connection, [review First Worker 0.101.0](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.101.0?activeTab=code). With permission to download it, use these stdio settings with npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Choose an unused server name in your client. Keep other connections intact.

```json
{
  "command": "npx",
  "args": ["--workspaces=false", "--ignore-scripts", "--yes", "@primitivesystemsdev/first-worker@0.101.0", "--mcp"]
}
```

Check the running server’s version and `tools/list` for the selector you need. Versions 1.11.0, 1.11.1, 1.11.2, 1.12.0 and 1.13.0 list `python_function`. For the synthetic local example, 1.11.1, 1.11.2, 1.12.0 and 1.13.0 show `python-calculation-trial.zip` in `example.review`. If your client hides the schema, [review the Python checklists](https://github.com/primitivesystemsdev/examples/blob/b7f7b1df06c3ec12596f4b0924c16eab24c32ac9/examples/worker-planner/placement-example.mjs) before you decide. For a single Copilot CLI session, [use the verified bundle](#plan-a-saved-report-in-copilot-cli) instead of adding a second connection.

### Why can’t LibreFang find Worker Planner?

Run `librefang mcp list` first. If `worker-planner` is already configured, skip setup. The list can’t tell you whether the server started. For the default server name, look for `mcp_worker_planner_choose_worker_placement` in your agent’s tools.

Otherwise, run `librefang mcp catalog worker-planner`. [LibreFang v2026.12.18](https://github.com/librefang/librefang/blob/v2026.12.18/crates/librefang-cli/src/commands/mcp_cmds.rs#L214-L255) searches its local catalog.

- **No match?** Skip `mcp add`. Try the [90-second report on one machine](https://primitivesystemsdev.github.io/examples/where/#report) without MCP. Expect **Run a local worker**. Compare [a queue that meets the deadline](https://primitivesystemsdev.github.io/examples/where/#queue) and [a quick lookup that can stay in the request](https://primitivesystemsdev.github.io/examples/where/#short).
- **Available?** The [LibreFang template](https://github.com/librefang/librefang-registry/blob/3cff236eccef341c530084006dfd72075a3311b2/mcp/worker-planner.toml) starts First Worker 0.90.0 with `npx --offline`. With approval to download and configure it, run the template’s Python planning example using the same account and npm cache as LibreFang. Only after `local_worker`, run `librefang mcp add worker-planner`.

### Can the app and worker share SQLite? Try Cherry Studio

[Open the 90-second orders export](https://primitivesystemsdev.github.io/examples/where/#orders). Expand **Take these answers to a coding agent** → **Would a shared disk change the answer? Try Cherry Studio**. The preview contains only the [server configuration](../examples/worker-planner/cherry-studio.json). Your answers stay out of the install link.

Follow the [Cherry Studio setup](https://www.cherryai.com/docs/en/advanced-basic/extensions/mcp/) for one Agent. Send the shorter prompt in the Cherry Studio section. Check both tool calls. On two machines, look for `database_queue`. With one private, persistent disk on the same machine, look for `local_worker`. Disable the server in Extensions → MCP when done.

### Add Worker Planner to Cursor with Tuff

Start in a trusted project where [Tuff](https://tuffcli.dev/primitives/mcp-servers/) already manages Cursor. Skip setup if the planner is connected under any name. Use npm 11 with Node 24.24+ on 24.x or 26.15.1+ on 26.x.

```sh
tuff mcp search worker-planner --json
```

Look for [`io.github.primitivesystemsdev/worker-planner`](https://registry.modelcontextprotocol.io/?q=worker-planner) with `installable: true`. Tuff 0.21.1 resolves the latest registry entry when you add it. Find that version in the table below before you add it. `npx -y` can download and run code without prompting. For an [offline launch after a preview](../examples/worker-planner/README.md#try-a-query-in-vs-code-or-cursor), skip the commands below.

Close Cursor and run these commands from the project root.

```sh
tuff add mcp io.github.primitivesystemsdev/worker-planner -a cursor
tuff check --json
```

Expect `worker-planner` with status `ok`. This checks local files only. Tuff updates `tuff.lock`, the server record and the project skills index. Before reopening Cursor, match the registry version in `tuff.lock` to the command in `.cursor/mcp.json`. Stop if the version changed since your search or the command differs.

| Registry | Cursor command | Planner |
| --- | --- | --- |
| 1.13.0 | `npx -y @primitivesystemsdev/first-worker@0.101.0 --mcp` | 1.13.0 |
| 1.12.0 | `npx -y @primitivesystemsdev/first-worker@0.97.0 --mcp` | 1.12.0 |
| 1.11.2 | `npx -y @primitivesystemsdev/first-worker@0.92.2 --mcp` | 1.11.2 |
| 1.11.1 | `npx -y @primitivesystemsdev/first-worker@0.90.0 --mcp` | 1.11.1 |
| 1.11.0 | `npx -y @primitivesystemsdev/first-worker@0.89.0 --mcp` | 1.11.0 |
| 1.10.1 | `npx -y @primitivesystemsdev/first-worker@0.88.0 --mcp` | 1.10.1 |
| 1.10.0 | `npx -y @primitivesystemsdev/first-worker@0.86.0 --mcp` | 1.10.0 |
| 1.9.0 | `npx -y @primitivesystemsdev/first-worker@0.83.0 --mcp` | 1.9.0 |
| 1.8.1 | `npx -y @primitivesystemsdev/first-worker@0.81.2 --mcp` | 1.8.1 |
| 1.5.0 | `npx -y @primitivesystemsdev/first-worker@0.75.0 --mcp` | 1.5.0 |
| 1.4.0 | `npx -y @primitivesystemsdev/first-worker@0.72.0 --mcp` | 1.4.0 |
| 1.3.2 | `npx -y @primitivesystemsdev/first-worker@0.66.0 --mcp` | 1.3.1 |

Once Cursor lists `choose_worker_placement`, use `worker-planner` in place of `worker_planner` for the [PostgreSQL example](#where-should-my-slow-report-run).

For a [SvelteKit latency report](../examples/worker-planner/README.md#check-a-sveltekit-latency-report), check the server’s `tools/list` response. Use `sveltekit_latency` only if `choose_worker_placement` lists it in `inputSchema.properties.exampleFor.enum`. Planner 1.4.0 accepts only [`nextjs_monthly`](../examples/worker-planner/README.md#plan-a-monthly-report-in-nextjs). If you can’t verify the value, [try the lost reply without MCP](../examples/sveltekit-hosted-report/README.md#try-a-lost-reply).

To remove this connection, run `tuff delete worker-planner -a cursor`.

## Look up limits and examples over HTTP

Use **Streamable HTTP** at `https://primitivesystems.dev/mcp` to look up TypeScript job limits, find a Next.js example or estimate the cost of retries. The endpoint is public. It needs no Primitive account, credentials, local command or SDK. It cannot read your project, submit a job or buy credit.

Paste the URL into your MCP client or [find it with MCPM](#mcpm). Opening it in a browser sends a GET request and returns HTTP 405 by design. For a connection check, [try all five tools with Node](mcp.md#try-all-five-tools-without-an-account).

Review the [connection and data policy](documentation-privacy.md) first. Use synthetic examples. Keep project secrets, real job inputs and customer records out of requests. Your editor or agent may have other tools and separate sign-in requirements.

## Find the CSV worker in VS Code or Cursor

**Clicked Save request in the [Node starter preview](https://github.com/primitivesystemsdev/node-background-worker/blob/366a70fa75a375be8893d229b96e045e6006c1bb/README.md#save-a-request-from-a-page)?** It uses a separate queue. With Node 24.24+ on 24.x, run `npm run preview:status` from the original app root to check `preview-november` without reopening the app or starting work. If your copy lacks that script, reopen the same preview and choose **Check request**. Stop on error. Don’t save again.

You can look up the example without cloning this repository. If your editor already has `primitiveDocs` or the URL above, use that connection. Otherwise, check your workspace policy and [data settings](documentation-privacy.md) first.

[Review in VS Code](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522primitiveDocs%2522%252C%2522type%2522%253A%2522http%2522%252C%2522url%2522%253A%2522https%253A%252F%252Fprimitivesystems.dev%252Fmcp%2522%252C%2522headers%2522%253A%257B%2522X-Primitive-Telemetry%2522%253A%2522off%2522%257D%257D) · [Review in Cursor](https://cursor.com/install-mcp?name=primitiveDocs&config=eyJ1cmwiOiJodHRwczovL3ByaW1pdGl2ZXN5c3RlbXMuZGV2L21jcCIsImhlYWRlcnMiOnsiWC1QcmltaXRpdmUtVGVsZW1ldHJ5Ijoib2ZmIn19)

The link may open your editor. Before adding the server, check the name `primitiveDocs`, HTTP URL `https://primitivesystems.dev/mcp` and one header, `X-Primitive-Telemetry: off`. It opts out of aggregate measurement. For these direct HTTP links, stop if prompted for a Primitive key or local command.

In a new chat, ask one question.

> Call only `primitiveDocs` → `get_example` with `{"example":"worker"}`. Suppose I lost the reply for the November CSV in the terminal. Which command checks whether the request was saved without starting any work? Show me the command and the template link. Don’t run commands or read my files.

Look for `node worker.mjs status november` inside the original `first-export/` folder. If you see `work-next`, skip it. It can start October while November is still waiting. To disconnect, remove the server you added from the editor’s MCP settings.

**Trying this for the first time?** In a fresh, reviewed copy of the [SQLite template](https://github.com/primitivesystemsdev/node-background-worker#start-here), run this from the root with Node 24.24+ on 24.x. No npm install is needed.

```sh
node --test first-export/demo.test.mjs
```

Expect one passing test. A new process verifies a 100,000-row CSV while an earlier request stays pending. The test removes its temporary queue. To keep a CSV, [save November and close the terminal](https://github.com/primitivesystemsdev/node-background-worker#recover-an-export-after-a-lost-reply). If the processes can’t share a persistent disk, [check where a 90-second report can run](first-worker.md#where-should-a-90-second-report-run).

**Already requested November in the terminal?** Skip setup. Check the original folder and queue, then run the status command above. Stop on error or if the ID and month don’t both match `november` and `2026-11`. Continue from the saved request in the [current template](https://github.com/primitivesystemsdev/node-background-worker#what-happens-if-a-reply-goes-missing) or the [older npm starter](first-worker.md#save-a-csv-from-an-older-starter).

## How many workers would meet a deadline?

[Try two simultaneous 90-second exports in Copilot CLI](#size-two-csv-exports-in-copilot-cli). One worker misses a two-minute deadline. Would two be enough?

The [local Worker Planner](../examples/worker-planner/README.md) is a separate stdio server. It replays six sample jobs or up to 128 arrival times and durations. Ask for the example with a 60-second deadline and up to four workers. Two workers miss one deadline by two seconds. Three finish all six on time.

[Print a configuration for Codex, Claude Code, Copilot or Zed](../examples/worker-planner/README.md#connect-a-coding-agent) from the unsigned bundle. The tool returns text and a chart for hosts that support MCP Apps. Use only timings you can share with the host. For private inputs, [use the terminal](how-many-background-workers.md#use-your-own-timings).

[Compare the same six reports in Emacs](worker-in-emacs.md). Would a fourth worker get all of them under 44 seconds? Call the local server twice with mcp.el, without a model.

[Try three overlapping exports with ORBIT](../examples/orbit/README.md). Its MCP client calls the local planner over stdio. Two workers leave the last report waiting for 30 seconds before its 45-second run. Would a third worker get all three reports back in a minute?

### Size an export in DeepChat

Three people request an export six seconds apart. Each export takes 18 seconds. Can two workers get everyone a CSV within 24 seconds of asking?

[Try the same three exports in the browser](https://primitivesystemsdev.github.io/examples/#three-exports) without setting up MCP. With two slots, change the deadline from 24 seconds to 23.999. The third export misses by one millisecond.

Open **MCP Center** (**Settings → MCP Settings** in the beta). Note the global switch before changing anything. Agents without a restricted list can inherit enabled servers. Only turn MCP on if you want that access. Check the selected Node version too. Changing it affects other tools.

| DeepChat | Global MCP if unset | Check Node | Test the server |
| --- | --- | --- | --- |
| 1.2.1 (stable) | [Off](https://github.com/ThinkInAIXYZ/deepchat/blob/v1.2.1/src/main/mcp/settings.ts#L759) | Settings → Toolchains | [Wrench with the tool count](https://github.com/ThinkInAIXYZ/deepchat/blob/v1.2.1/src/renderer/src/components/mcp-config/components/McpServerCard.vue#L271-L281) |
| [1.3.0-beta.1 (NSH)](https://github.com/ThinkInAIXYZ/deepchat/releases/tag/v1.3.0-beta.1) | [On](https://github.com/ThinkInAIXYZ/deepchat/blob/v1.3.0-beta.1/native/deepchat-core/src/mcp.rs#L1017-L1028) | Settings → OCR (Text Recognition) → [Open Toolchains](https://github.com/ThinkInAIXYZ/deepchat/blob/v1.3.0-beta.1/apps/desktop-nsh/src/features/settings/pages/OcrAndToolchainsPage.tsx#L488-L525) | [Tools](https://github.com/ThinkInAIXYZ/deepchat/blob/v1.3.0-beta.1/apps/desktop-nsh/src/features/settings/pages/McpSettingsPage.tsx#L1551-L1574) next to Edit Server |

Search for `primitive-worker-planner` and `worker_planner`. Keep existing settings. If a reviewed planner already works, skip to the direct test. Both [1.2.1](https://github.com/ThinkInAIXYZ/deepchat/blob/v1.2.1/src/main/mcp/settings.ts#L562-L578) and [1.3.0-beta.1](https://github.com/ThinkInAIXYZ/deepchat/blob/v1.3.0-beta.1/native/deepchat-core/src/mcp.rs#L1241-L1254) include the npm preset, initially off. Run only one planner. Before switching, turn off the one you enabled and wait for it to stop.

- **Bundled Node 24.22.1** — use the standalone setup below. If you tried the npm preset and got `EBADENGINE`, switch off `primitive-worker-planner`. Keep the engine check and the selected Node version.
- **System or Custom Node 24.24+ on 24.x or 26.15.1+ on 26.x, with npm 11** — review the preset against [deepchat.json](../examples/worker-planner/deepchat.json). Enabling it can download and run First Worker 0.66.1 without asking. If missing in 1.2.x, as in [1.2.0](https://github.com/ThinkInAIXYZ/deepchat/releases/tag/v1.2.0), import the file with **Add → JSON Configuration → Parse & Continue** and review before **Submit**.

<details>
<summary>Run Worker Planner 1.13.0 with DeepChat’s bundled Node, without npm</summary>

[DeepChat resolves `node` from the selected toolchain](https://github.com/ThinkInAIXYZ/deepchat/blob/v1.2.1/src/main/toolchains/service.ts#L544-L553). The [standalone planner](https://github.com/primitivesystemsdev/examples/blob/worker-planner-v1.13.0/examples/worker-planner/manifest.json#L46-L50) needs Node 22.24.0 or newer. You don’t need Node in your terminal.

Save the [unsigned 1.13.0 bundle](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.13.0/primitive-worker-planner-1.13.0.mcpb) in a new private folder if your policy permits. Check its SHA-256 in that folder.

- macOS — `shasum -a 256 primitive-worker-planner-1.13.0.mcpb`
- Linux — `sha256sum primitive-worker-planner-1.13.0.mcpb`
- Windows PowerShell — `(Get-FileHash -Algorithm SHA256 -LiteralPath .\primitive-worker-planner-1.13.0.mcpb).Hash`

Stop unless the digest matches `e107163867e697029b4f8b93e7af8673cc0ce6cb1cde8766ae4c25b86b7f9dfc` ignoring case. Show file extensions, rename `.mcpb` to `.zip` and extract into an empty folder. Review the [server](https://github.com/primitivesystemsdev/examples/blob/worker-planner-v1.13.0/examples/worker-planner/server.mjs) and keep `server.mjs` and `comparison.html` together.

Leave the npm preset off. Keep the npm preset off. If `worker_planner` is unused, choose **Add → JSON Configuration** (in the beta, **Add Server → JSON Configuration**). Paste this object and replace the Windows example with the absolute path to your extracted `server.mjs`. On macOS and Linux it begins with `/`. Use forward slashes and keep spaces inside the single argument.

```json
{
  "mcpServers": {
    "worker_planner": {
      "type": "stdio",
      "command": "node",
      "args": ["C:/Users/Alex/Worker Planner/server.mjs"]
    }
  }
}
```

After **Parse & Continue**, check that the command is `node` and there’s one argument pointing to your file. Choose **Submit** on 1.2.1. In the beta, **Add** [saves the server enabled](https://github.com/ThinkInAIXYZ/deepchat/blob/v1.3.0-beta.1/apps/desktop-nsh/src/features/settings/pages/McpSettingsPage.tsx#L1044-L1066).

</details>

**Test without sending a chat message.** Keep approval prompts on. Enable the reviewed server and wait for **Running**. In the beta, if a newly added server is enabled but still **Stopped**, [switch just that server off and back on](https://github.com/ThinkInAIXYZ/deepchat/blob/v1.3.0-beta.1/native/deepchat-core/src/mcp.rs#L6805-L6817). Open the wrench or **Tools** as shown above. Choose `compare_worker_counts`, replace `{}` in **Arguments** with this JSON and select **Execute Tool**. This [calls the local planner directly](https://github.com/ThinkInAIXYZ/deepchat/blob/v1.2.1/src/renderer/src/components/mcp-config/components/McpToolPanel.vue#L84-L97). It starts no jobs.

```json
{"source":"timings","deadlineMs":24000,"maxWorkers":3,"jobs":[{"arrivalMs":0,"runMs":18000},{"arrivalMs":6000,"runMs":18000},{"arrivalMs":12000,"runMs":18000}]}
```

Wait for the first response and note its answer beside `24000`. Then change only `deadlineMs` to `23999` and select **Execute Tool** again. Editing the JSON can leave the previous answer visible, so wait for a response that names the new deadline. Compare both answers.

| `deadlineMs` | Expected text |
| --- | --- |
| `24000` | “24 seconds from arrival to finish. The smallest count that meets every deadline is 2.” |
| `23999` | “23.999 seconds from arrival to finish. The smallest count that meets every deadline is 3.” |

Stop if either answer names the wrong deadline, differs from the table or can't be tied to its run.

With two workers, the third request arrives at 12 seconds, starts at 18 and finishes at 36. That's 6 seconds waiting and 18 doing the work. At `17999`, all three exports miss even without waiting. This assumes equal worker speeds and no startup or retry delays.

If you see zero tools, check **Connection** in **More → MCP diagnostics** (in the beta, **MCP diagnostics** on the server). After correcting the toolchain, switch just this server off and back on. If the direct call works but chat can't see the tool, check that agent's allowed servers. A model provider may see chat inputs and results.

[Check each row in the chart or terminal](../worker-pilot/README.md#when-does-each-export-start). At 23,999 ms, request 3 is due at 35,999 and finishes at 36,000. To check private timings, keep the input and the CSV on your machine.

On macOS or Linux with a shared private disk and hard link support, [save November and close the terminal](../examples/first-worker-package/README.md#keep-a-worker) with npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. The starter handles one job at a time.

**Planning a first monthly report in Next.js?** If a save is uncertain, [check the original report](../examples/next-postgres/README.md#check-an-existing-report-in-your-app) first. For a fresh trial, select `choose_worker_placement` in the same panel and paste only the JSON from the [monthly example](#where-can-a-first-monthly-worker-add-a-route).

- **First Worker 0.66.1 preset or standalone Planner 1.3.1** — find and remove `,"exampleFor":"nextjs_monthly"` before executing. Both reject that field. Look for “durable database”, then [review the separate plan command](../examples/worker-planner/README.md#plan-a-monthly-report-in-nextjs).
- **Planner 1.8.0, 1.8.1, 1.9.0, 1.10.0, 1.10.1, 1.11.0, 1.11.1, 1.11.2, 1.12.0 or 1.13.0** — keep the full JSON. Look for `--plan-next-report`. Running that command requires separate approval.

When done, turn off any server you enabled for the test and wait for it to stop. Restore the original MCP switch setting. Remove only the entry you added if you no longer need it. Keep the extracted files while the entry points to them.

## Read a Node.js guide with MCP Inspector

A report charges 250 cents for each order **over** 10,000 cents. Does the order at exactly 10,000 count? Check the example and its expected answer before you set up a queue.

**Already tried to save a job?** Skip the commands below. [Check the original request](../worker-pilot/agent/recover.md) even if you got no reply.

### Read one resource

Use Bash or Zsh in a new, empty private directory outside any project on macOS or Linux. Use npm 11 with Node 24.24+ on 24.x or 26.15.1+ on 26.x. Get approval to download and run [MCP Inspector 2.22.0](https://www.npmjs.com/package/@modelcontextprotocol/inspector/v/2.22.0) and [First Worker 0.101.0](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.101.0). npm can install them in its cache without prompting.

Inspector lists the resources on Worker Planner 1.13.0, then opens a second local stdio connection to read just the Node.js guide. The script checks the Markdown against [the published copy](https://github.com/primitivesystemsdev/examples/blob/c6917770ccbcfb7a57fe175d549504a44c284757/worker-pilot/agent/node.md) before printing it. It calls no tools, sends nothing to a model and starts no job.

```sh
npm exec --workspaces=false --ignore-scripts --yes \
  --package=@modelcontextprotocol/inspector@2.22.0 \
  --package=@primitivesystemsdev/first-worker@0.101.0 \
  -- node --input-type=module - <<'JS'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'

function inspect(method, ...args) {
  const run = spawnSync('mcp-inspector', [
    '--cli', '--format', 'json', '--method', method, ...args,
    '--', 'primitive-first-worker', '--mcp'
  ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], timeout: 15000 })
  if (run.error) throw run.error
  if (run.status !== 0) throw new Error(`${method} failed`)
  return JSON.parse(run.stdout).result
}

const uri = 'primitive-worker://guides/node.md'
const { resources } = inspect('resources/list')
const matches = resources.filter(r => r.uri === uri)
if (matches.length !== 1 || matches[0].name !== 'node' ||
    matches[0].mimeType !== 'text/markdown') {
  throw new Error('Expected one Node.js guide in the list')
}

const { contents } = inspect('resources/read', '--uri', uri)
const [guide] = contents
const expected = 'a44845ba634e22cc5958eebdd5654bd7a464d30a3a672e1676572dc4370b0f04'
if (contents.length !== 1 || guide.uri !== uri || guide.mimeType !== 'text/markdown' ||
    'blob' in guide || typeof guide.text !== 'string' ||
    createHash('sha256').update(guide.text).digest('hex') !== expected) {
  throw new Error('Unexpected guide contents')
}
process.stdout.write(guide.text)
JS
```

The first `--` ends npm’s options. The second tells [Inspector](https://github.com/modelcontextprotocol/inspector/blob/8c38942c060cb25176c90830fc7a6f2da37b3d08/docs/mcp-server-configuration.md#L122-L127) where the server command begins. The client uses the fixed URI even if other resources appear first.

### Check the fee calculation

Look for `# Run your first Node.js background job`. The guide’s sample orders are 9,999, 10,000, 10,001 and 25,000 cents. Only C and D qualify. The expected result is `{"chargedOrders":2,"totalFeeCents":500}`.

Stop here. This is the expected answer for a later test. Running the printed commands is a separate decision.

**Missing guide, failed command or different contents?** Stop. Check both package versions and the `--mcp` flag. [Read the same guide directly](https://github.com/primitivesystemsdev/examples/blob/c6917770ccbcfb7a57fe175d549504a44c284757/worker-pilot/agent/node.md) if you can’t use the CLI. Never repeat a save to check whether it worked.

## Test a first Node.js worker without MCP

If a worker saves a CSV and stops before it can reply, will a retry save a second copy? Try both cases with npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. npm downloads the [worker package](../examples/first-worker-package/README.md) on first use. The exercise uses synthetic data and temporary SQLite files. It needs no account or project key.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.20.0 --json
```

Compare `records` in the two JSON cases. Reusing the request ID saves one record. Changing it saves two, even though `csvsEqual` is true. Both cases report `"exits":[42,0]` because the first attempt stops on purpose. To keep a queue and inspect it after restart, [create an editable worker](first-worker.md#keep-a-worker-you-can-edit).

## Let an assistant check a local job

**Lost the reply to a PostgreSQL report?** [Check the saved request from a new MCP session](../examples/mcp-postgres-report/README.md#check-the-saved-request). The app chooses the account, request and month. The assistant sees only the status. If it says `unknown`, check in the app before you try anything else.

If the app already saved a job, [let an agent check its status](../examples/mcp-tasks/STATUS.md). The local stdio server can check one request without sending its ID, input or result to the model. You can try it with a local test client before connecting Codex or Claude Code.

**Did the client close before you got a stock report?** [Read the saved report with call-mcp](../examples/mcp-tasks/CALL-MCP.md) from a new terminal. The script checks the local server’s tools and stops if the report is still pending.

For an app you control, [turn one OpenAPI operation into a local MCP tool](../examples/mcp-tasks/invoice/README.md). It checks a saved invoice after a client restart. The assistant sees `pending` or `succeeded` without the invoice amount. The example runs on your machine, separately from the public documentation server.

## Connect one project

Choose one setup to connect without installing the plugin or skills. Skip this step if the plugin already connects the same server. Check the publisher and URL before allowing tool calls. The estimates come from Primitive Systems. Compare them with the alternatives you already run.

### Codex

In a project you trust, merge this table into `.codex/config.toml`. Keep other settings intact and avoid creating a second table with the same name. Codex reads project settings only for trusted projects. Review the diff before sharing it with teammates.

```toml
[mcp_servers.primitive_docs]
url = "https://primitivesystems.dev/mcp"
enabled_tools = ["search", "fetch", "job_limits", "estimate_job", "get_example"]
startup_timeout_sec = 20.0
```

From that directory, run `codex mcp get primitive_docs --json` to check the URL and five tools. Start a new session and check `/mcp` for availability. To disconnect, remove only the table you added and start a fresh session. [Codex MCP configuration](https://developers.openai.com/codex/mcp/)

### Claude Code

**Planning a report?** Check `/mcp` for `choose_worker_placement`. Worker Planner provides this tool. The HTTP server below only answers documentation questions. If a save is uncertain, check the original request in your app and stop. If the planner is connected, skip setup and use its name below.

For [one Claude Code session](https://code.claude.com/docs/en/cli-reference), start in a trusted folder with Bash or Zsh, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Skip this command if `worker_planner` is taken. Review [First Worker 0.101.0](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.101.0?activeTab=code) first. `npx --yes` can download and run it without asking.

```sh
claude --mcp-config '{"mcpServers":{"worker_planner":{"command":"npx","args":["--workspaces=false","--ignore-scripts","--yes","@primitivesystemsdev/first-worker@0.101.0","--mcp"]}}}'
```

Check `/mcp` for `choose_worker_placement` under `worker_planner`. Exit the session to disconnect.

**Have a standalone TypeScript report?** In Worker Planner 1.11.0, 1.11.1, 1.11.2, 1.12.0 or 1.13.0, use this JSON as the input to `choose_worker_placement`. Keep your code, files and IDs out of chat.

```text
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":true,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive","exampleFor":"typescript_function"}
```

Expect `local_worker` with `--check-input`. Change only `sharedPrivateDisk` to `false` for a serverless app with temporary storage and expect `compare_hosted` with `--check-stage-input`. A timestamp in milliseconds can pass locally and exceed the hosted range. Both checks run locally. The planner starts no job.

Read `example.existingJob` first. Review `example.checkInput` and `example.checkFunction` before approving downloads. For your own report, [check the named export and a synthetic sample](../examples/first-worker-package/README.md#try-your-function-before-choosing-a-queue). Look for `"mode":"review"`. Run the function only in a writable development checkout after reviewing the code and its imports and separately approving execution.

**Need live PostgreSQL rows?** Try the [report prompt](#where-should-my-slow-report-run) with synthetic facts. Expect `database_queue` on separate disks and `local_worker` on shared private disk.

**Prefer a sample?** For a fresh local trial, [queue the November CSV](../examples/first-worker-package/README.md#keep-a-worker) in an empty private folder. Close the terminal after `pending`. Already tried it or missed the reply? [Check November in the original folder](../examples/first-worker-package/README.md#check-the-november-request) before pickup. After `work-checked`, expect `succeeded` and 100,000 synthetic rows.

**Looking up prices or limits?** `primitive_docs` connects to the public documentation server over HTTP. Local scope keeps the setting private to you in this project. Run these commands from the project root.

```sh
claude mcp add --transport http --scope local primitive_docs https://primitivesystems.dev/mcp
claude mcp get primitive_docs
```

Check for a connected HTTP server and the expected URL. Start a new session and check `/mcp`. To disconnect, run `claude mcp remove --scope local primitive_docs` from the same directory. [Claude Code MCP scopes](https://code.claude.com/docs/en/mcp)

### Mastra Code

To check whether a report can run on a hosted worker, add this public
documentation server to [`.mastracode/mcp.json`](https://code.mastra.ai/configuration)
in a trusted project. If the file exists, merge only the `primitive` entry
into `mcpServers`. Keep other settings and skip setup if the name or URL
is already in use.

```json
{
  "mcpServers": {
    "primitive": {
      "url": "https://primitivesystems.dev/mcp"
    }
  }
}
```

Start a new session and check `/mcp`. Try this with synthetic numbers.

> Ask `primitive_job_limits` if the worker can query a database over the internet.
> Use `primitive_estimate_job` with `{"timeoutSeconds":120,"maxAttempts":2,"attemptSeconds":[1]}`.
> What would the maximum hold be, and what if the first attempt finishes in a second?

Keep database access in your app. Compare the two figures with the
[Mastra client example](../examples/mcp-tasks/mastra/README.md#would-a-hosted-worker-fit).
It runs without a model. To disconnect, remove the entry you added and
start a new session.

To check an approved local job instead, use the [status-only server](../examples/mcp-tasks/STATUS.md#mastra-code).
It keeps the result out of the tool response.

### Cursor and Grok Build

In a trusted project, save this as `.cursor/mcp.json` at the root. If the file exists, merge only `primitiveDocs` into `mcpServers`. Skip this if the name or URL is already configured. Review the change before sharing it.

```json
{
  "mcpServers": {
    "primitiveDocs": {
      "url": "https://primitivesystems.dev/mcp",
      "headers": { "X-Primitive-Telemetry": "off" }
    }
  }
}
```

If you use `cursor-agent`, run `cursor-agent mcp list` from that root. If you see `primitiveDocs: not loaded (needs approval)`, the CLI found the file. Check the URL before approving just that server with `cursor-agent mcp enable primitiveDocs`.

In [Grok Build’s terminal](https://docs.grok.com/build/features/mcp-servers), check `grok mcp list` instead. Its `config.toml` takes precedence and Cursor compatibility can be disabled. Use `/mcps` to refresh or toggle the server, or [Customize](https://docs.grok.com/build/agents-window/mcp) in the Agents Window.

Ask the client to call `get_example` on `primitiveDocs` with `{"example":"worker"}`. Review the arguments before sending. The header requests an opt-out from [aggregate measurement](documentation-privacy.md). Look for **Run a first Node.js worker locally**. The example may pin a different version. To try the restart with first-worker 0.20.0, use the [local check above](#test-a-first-nodejs-worker-without-mcp).

Pause it in Cursor CLI with `cursor-agent mcp disable primitiveDocs`. To disconnect, remove only the entry you added and check the list again.

### Cursor with Tuff

To plan a slow report, [add the local Worker Planner](#add-worker-planner-to-cursor-with-tuff). For limits and examples, use the documentation server below.

If you already manage Cursor with [Tuff](https://tuffcli.dev/primitives/mcp-servers/), run `tuff mcp search primitive-systems --json`. Check the [official registry entry](https://registry.modelcontextprotocol.io/v0/servers?search=io.github.Catalog-AI%2Fprimitive-systems&limit=100&version=latest) for the full name below and `https://primitivesystems.dev/mcp`. Tuff installs the latest registry version.

Skip installation if `primitive-systems` or that URL already appears in `.cursor/mcp.json`. With Cursor registered in a trusted Tuff 0.21.1 project, run these commands from its root. The first adds the server to that shared file, writes a record under `.cursor/mcp-servers/` and updates `tuff.lock`.

```sh
tuff add mcp io.github.Catalog-AI/primitive-systems -a cursor
tuff check --json
```

Look for `primitive-systems` with status `ok` and review the URL in `.cursor/mcp.json`. This checks local configuration only. To disconnect, run `tuff delete primitive-systems -a cursor`.

### MCPM

If you use MCPM, try this search. It may cache the public registry. It leaves your server list alone.

```sh
mcpm search 'background worker' --table
```

Look for **Primitive Systems Docs** (`primitive-systems`). Skip the install if you already have a connection. To disable aggregate measurement, use the [direct setup with the opt-out header](#find-the-csv-worker-in-vs-code-or-cursor).

```sh
mcpm install primitive-systems
```

MCPM 2.15.0 asks before saving `https://primitivesystems.dev/mcp` in its global configuration. The entry has no headers and needs no Primitive key. Check your editor separately.

**Using Cursor?** If there’s no existing connection, this command adds one to `.cursor/mcp.json`. Run it from a trusted project root only after approving that file change. The file may be shared with teammates.

```sh
mcpm client edit cursor --file .cursor/mcp.json --add-server primitive-systems
```

Review `mcpm_primitive-systems` before enabling it. Expect just the local proxy command `mcpm run primitive-systems`. Restart Cursor. If it can’t find `mcpm`, remove this entry and use the [direct HTTP setup](#find-the-csv-worker-in-vs-code-or-cursor).

Check that your client lists `get_example`, then ask the [read-only worker question](#find-the-csv-worker-in-vs-code-or-cursor) using the name your client shows in place of `primitiveDocs`.

For MCPM’s second example, [check one export with a retry](#check-the-answer-1) before disconnecting. It uses `job_limits` and `estimate_job`.

To remove just this project's connection, run `mcpm client edit cursor --file .cursor/mcp.json --remove-server primitive-systems` and restart Cursor. The global entry stays available.

### Check the answer

Try a synthetic question that gives the agent a reason to compare options.

> A serverless Next.js app runs two 20-minute TypeScript simulations each month. Each takes a seed and two numbers and returns a 2 MB private CSV. Compare a hosted job with my existing worker. Check the input, network and retention limits, estimate the compute bill, and explain how I would keep another account out. Which assumption would change your choice?

Check the tool history for `job_limits` and `estimate_job`. At the [published rate](field-guide.md#how-much-does-a-retry-cost), two 1,200-second launches cost **$0.24** before credits and tax. A retry adds another launch. If the work needs a direct database connection, keep that step in the app or a worker with database access. The [starter example](../saas-starter/README.md) shows how to verify file ownership and bytes after restarting the app. If the connection fails, use the [HTTP examples](mcp.md) to check the service independently.

## Validate the worker before deployment

A Next.js route can pass its tests even when the job cannot be packaged. To check the actual worker locally, use a development checkout of these examples. No project key or hosted run is needed.

1. Follow the [signed installation guide](https://primitivesystems.dev/docs/install) with Node 24.20+ on the 24.x line and npm 11. Review the installer and its published hash. Use its dry run before allowing changes. Install in the examples root, then review the dependency and lockfile changes. This adds the SDK and Zod, plus the CLI and esbuild for development. The documentation connection above installs none of them.
2. Run the following from that same directory. Validation bundles the local code without deploying it. The second command runs the [deterministic calculation](inventory.md) with synthetic inputs.

```sh
./node_modules/.bin/primitivectl validate jobs/inventory-report.ts --json
node examples/check-inventory.mjs
```

Look for `"mode":"offline"` and `"status":"preview"`. The file list should include [jobs/inventory-report.ts](../jobs/inventory-report.ts), [jobs/inventory-report.json](../jobs/inventory-report.json) and [jobs/inventory.ts](../jobs/inventory.ts). The calculation should report 49,415 stockouts and 1,319,085 units short. Run the [Next.js and PostgreSQL test](../saas-starter/README.md#run-the-proof-locally) separately to verify delivery.

| CLI error | What to check |
| --- | --- |
| `INVALID_ENTRY` | Put the TypeScript entry at `jobs/NAME.ts` and its manifest at `jobs/NAME.json`. Run from the project root. |
| `INVALID_MANIFEST` | Match both filenames to `name` in the manifest and job. Use the four fields in the example, including a bounded input schema. |
| `BUILD_FAILED` | Keep local helpers under `jobs/`. For example, import `./inventory.ts` from the report. A web route can import the same pure helper from there. A job cannot import the web app or a helper above that directory. Check installed JS dependencies too. |

A successful preview covers packaging. Review inputs, costs, file retention and access checks before authorizing a hosted deployment.

### Will the starting credit cover 500 runs?

Try this offline estimate with CLI 0.2.0.

```sh
./node_modules/.bin/primitivectl estimate --timeout 60 --attempts 1 --count 500 --json
```

The CLI adds 500 maximum holds of $0.012 each. That $6 ceiling explains `fitsWelcomeCredit: false` and `topUpsAfterWelcome: 1`.

If each run bills 60 seconds, the total charge is **$3**. Wait for each run to settle before starting the next. The first 499 cost $2.994. Adding the last $0.012 hold gives **$3.006** in required starting credit. An eligible $5 balance covers that sequence with no other usage or pending holds. Project budgets and shared capacity still apply.

**Checking a past charge?** In your app, read `GET /v1/runs/{id}` with the read scope. Once `usage.settledAt` is set, use `usage.usedSeconds` for the run and `attempts[].billedSeconds` for the breakdown. A timeout can take longer to stop than the estimate allows. Keep real run IDs and receipts out of the public docs tools.

## Neovim with MCPHub

**Already saved a forecast?** [Check the approved job in Neovim](../examples/mcp-tasks/STATUS.md#neovim-with-mcphub) from its original folder. Skip the public docs server below. It can't see your queue.

**Try the export without changing your editor.** Open a reviewed copy of the [SQLite template](https://github.com/primitivesystemsdev/node-background-worker#start-here). Use `:pwd` to confirm you’re at the template root. Run `:!node --test first-export/demo.test.mjs` with Node 24.24+ on 24.x. One test verifies a 100,000-row CSV after a restart and leaves an earlier request pending. It removes its temporary queue.

Use [MCPHub’s tool form](https://github.com/ravitemer/mcphub.nvim/blob/a0032cdaa93834b0fc95b01387bf7608ce905763/doc/index.md#usage) to find a SQLite worker without starting a chat. Primitive hosts the docs server. This setup uses a local hub with `server_url` unset. Run `:checkhealth mcphub` after loading the plugin. Check that Neovim finds the [matching local `mcp-hub` executable](https://github.com/ravitemer/mcphub.nvim/blob/a0032cdaa93834b0fc95b01387bf7608ce905763/doc/installation.md#checking-an-upgrade). If that check fails, stop here. The test above works without the hub.

If you already have Primitive’s docs server, open `:MCPHub` and use its `get_example` form below. If your project has a different configuration, keep it and use the local test instead.

[Workspace discovery](https://github.com/ravitemer/mcphub.nvim/blob/a0032cdaa93834b0fc95b01387bf7608ce905763/doc/workspace.md) is off by default. To opt into project review across workspaces, set `workspace = { enabled = true }` in your existing `require("mcphub").setup` call. Keep any other workspace options.

In a fresh, trusted project, save this as `.mcphub/servers.json`. It takes precedence over `.vscode/mcp.json` and `.cursor/mcp.json` in the same directory and enables only `get_example` on this server.

```json
{
  "mcpServers": {
    "primitiveDocs": {
      "url": "https://primitivesystems.dev/mcp",
      "headers": { "X-Primitive-Telemetry": "off" },
      "enabled_tools": ["get_example"]
    }
  }
}
```

Open Neovim there and run `:MCPHub`. When prompted, review the whole file before choosing **Allow**. Press Enter on `primitiveDocs` (or your existing name), then on `get_example`. The four other tools can still appear disabled. Set `example` to `worker` and choose **Submit**. Look for **Run a first Node.js worker locally** and the [SQLite template](https://github.com/primitivesystemsdev/node-background-worker). The tool only returns instructions.

[Try the November template](first-worker.md#start-a-new-nodejs-project-on-github) with Node 24.24+ on 24.x. Use its two blocks in place of the returned commands so you can close the terminal before pickup and verify a 100,000-row CSV after reopening. Run the second block again to check the saved file without picking up another request.

If you added the file here, run `:MCPHubForgetWorkspace` in this project, remove that file and restart the hub to disconnect.

## Lovable

A shop owner closes the tab while a stock forecast runs. When they come back, should the app start another calculation? [Test the report panel](../examples/edge-inventory/README.md#check-a-saved-report-in-lovable) with a fake response first. It checks the original export ID after a lost reply. You can run the tests without a connector.

For a separate check of what fits in the worker, use a [personal chat connector](https://docs.lovable.dev/integrations/custom-mcp). If your workspace allows personal connections, open **Connectors** in Lovable and add a custom MCP server. Name it `Primitive Systems`, use `https://primitivesystems.dev/mcp` and choose **No authentication** and **Only me**. Keep **Direct connection** if shown, then select **Add server**.

Lovable can run read-only tools without asking. Chat can use Lovable credits. Try a synthetic question in a fresh chat.

> Use Primitive Systems to check `job_limits`. Then call `estimate_job` with `{"timeoutSeconds":120,"maxAttempts":2,"attemptSeconds":[1]}`. Can a stock forecast read Supabase directly? How much credit would this run reserve and use?

Expect a **$0.036 hold** and **$0.006 usage** before credits and tax. The one-second attempt bills for 60 seconds. Jobs have no general internet access. Keep store names and permissions in your app and pass only the stock, seed and trial count for each position. This public documentation server can’t read your database or submit a run. Adding it to chat leaves your published app unchanged. Select **Disconnect** on the connector when finished.

## Replit Agent

**Save a CSV request, close Shell, then finish it from a new Shell.** This development exercise needs no MCP connection. You can [ask Agent for a plan](https://docs.replit.com/features/agent/plan-mode) first.

> Plan a synthetic November sales export. How can I tell whether the request survived after the caller exited? Ask before downloading packages, editing files, running commands or changing settings. Don't publish anything.

Open [Shell](https://docs.replit.com/features/project-setup/dependency-management) in a private test project's root. Check `node --version` and `npm --version`. Use npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. If unavailable, switch to a supported local terminal. Leave **Run** unchanged.

Already requested the export? Skip to `status november` below in the original project. For a new trial, run this once if you approve downloading the package and creating a new `first-export/` folder. Stop if setup fails.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.63.0 --init
```

Skip the combined commands the installer prints. They finish the export immediately. Review [the worker](../examples/first-export/worker.mjs), then save one synthetic request from the project root and close Shell.

```sh
(cd ./first-export && node worker.mjs request november 2026-11)
```

In a fresh Shell at the same project root, check the saved row even if you missed the reply. Skip setup and submission on recovery.

```sh
(cd ./first-export && node worker.mjs status november)
```

Look for `november`, `2026-11` and `pending`. If the file or request is missing, the month differs or the check fails, stop and locate the original `first-export/first-export.sqlite`. For `succeeded`, the result is already saved.

If no worker is running, finish the pending November export in Shell. For a worker you already have, check `node first-export/worker.mjs --help`. If it lacks `work-checked`, [follow the older starter steps](first-worker.md#save-a-csv-from-an-older-starter). If you want a saved project task, use [Workflows](https://docs.replit.com/features/workspace-tools/workflows) → **+ New Workflow** → **Execute Shell Command** instead. Start it manually after checking status.

```sh
(cd ./first-export && node worker.mjs work-checked november 2026-11)
```

Repeat the status check. Expect `succeeded`, 100,000 rows and 2,377,880 bytes.

**Keep this demo in development.** [Published filesystems](https://docs.replit.com/learn/projects-and-artifacts/replit-deployments) can lose writes. [Autoscale can pause after the response](https://docs.replit.com/features/publishing/deployment-types#background-work-on-autoscale). A paid Reserved VM keeps compute available, but a published worker still needs a [persistent store](https://docs.replit.com/features/data-and-storage/sql-database) for the queue and results.

### Optional documentation tools

A [personal MCP connection](https://docs.replit.com/build/connect-via-mcp#add-a-custom-mcp-server) makes these tools available to Agent across **all your Replit projects**. Check your Replit permissions and usage limits. Connecting the docs starts no worker.

[Add Primitive Systems to Replit](https://replit.com/integrations?mcp=eyJkaXNwbGF5TmFtZSI6IlByaW1pdGl2ZSBTeXN0ZW1zIiwiYmFzZVVybCI6Imh0dHBzOi8vcHJpbWl0aXZlc3lzdGVtcy5kZXYvbWNwIiwiaGVhZGVycyI6W3sia2V5IjoiWC1QcmltaXRpdmUtVGVsZW1ldHJ5IiwidmFsdWUiOiJvZmYifV19). Before saving, check for personal scope, the name `Primitive Systems` and `https://primitivesystems.dev/mcp`. The [install link](https://docs.replit.com/features/mcp/overview#share-your-own-install-link) sets one header, `X-Primitive-Telemetry: off`, to opt out of [aggregate measurement](documentation-privacy.md). No Primitive sign-in, token or workspace sharing is needed.

Expect five read-only tools, `search`, `fetch`, `job_limits`, `estimate_job` and `get_example`. They receive tool arguments and connection metadata. Keep private data out of calls. Try this in Agent.

> Call `get_example` on Primitive Systems with `{"example":"worker"}`. Which command checks the saved November request without starting any work? Use synthetic data. Don’t read my files or run the commands.

Look for `node worker.mjs status november`. In Replit Shell, use the [status check above](#replit-agent) from the project root. Skip `work-next` because it can start another export.

## VS Code with Copilot or GitHub Copilot CLI

### Plan a saved report in Copilot CLI

Already tried saving? Check the original request and skip setup. Already connected? Use your existing server name and skip the command.

For [one session](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference), make sure `worker_planner` is unused. From the [verified 1.13.0 folder](../examples/worker-planner/README.md#connect-worker-planner-1130) in Bash or Zsh, run

```sh
planner="$(node connect.mjs copilot)" &&
copilot --additional-mcp-config="$planner" --deny-tool='worker_planner(compare_worker_counts)'
```

Check `/mcp list` for `worker_planner`. This blocks the planner’s sizing tool for this session. Other tools may still be available. Keep approval prompts on. Copilot may send messages and results to a model. Use synthetic facts only.

Try one [Python export or invoice match](../examples/worker-planner/README.md#try-a-python-worker-from-source), [Fastify build or overdue bills report](../examples/worker-planner/README.md#try-a-saved-report). Review the recommendation before approving any work. Exit to drop the session connection.

### Does my forecast need a background job?

**AWS Lambda behind API Gateway?** If Start timed out in the Lambda example, use only `GET /reports/{id}` as the original owner in the same app. Stop on an error, including 404 or 409. Never submit again.

If your planner lists `lambda_forecast`, [try the synthetic forecast](../examples/worker-planner/README.md#check-a-lambda-forecast-after-a-lost-reply). Otherwise, run `node examples/first-worker.mjs --where --demo lambda` from the examples checkout root without connecting a client. Read `nextCheck` for the [offline test](../examples/lambda-forecast/README.md#try-it-without-aws). The command prints a plan and starts no job.

Suppose a stock forecast takes 20 seconds and the request times out after five. Closing the tab can cancel a preview. Once the user clicks **Save**, the forecast must finish.

The app has no queue or persistent disk. A standalone TypeScript function takes 2 KiB of synthetic JSON including the wrapper and returns 1 KiB. It runs in a browser and users can see the code and data.

**Already tried saving the CLI forecast `demo-1`?** Skip setup and submission. In the original folder containing `forecast-worker/`, check the exact input before picking up work.

```sh
node forecast-worker/first-job/worker.mjs confirm demo-1 < forecast-worker/sample.json
```

Read the status before continuing. Stop on an error, a missing request or `conflict`, even with exit 0.

- `pending` and still approved? If no worker is active, replace `confirm` with `work-checked` in that command. Then confirm again.
- `succeeded`? Replace `confirm` with `result-checked` to read the matching forecast. Skip pickup.

For a new decision, use Worker Planner 1.1.0 or later with the Copilot harness in VS Code. The documentation server doesn’t offer this tool.

1. Already connected? Skip to step 3. Otherwise [review, verify and unpack the unsigned bundle](../examples/worker-planner/README.md#connect-a-coding-agent). Run `node connect.mjs copilot` in the unpacked folder and review both paths.
2. In a trusted local workspace, put the output in `.mcp.json` at the workspace root. If that file exists, merge only the `worker_planner` entry into `mcpServers`. Check for a name conflict first. Keep personal paths out of Git.
3. Start a new session and check that `worker_planner` lists `choose_worker_placement`. Version 1.0.0 only compares worker counts.

Your agent may send the prompt and replies to a model. Use only these synthetic facts.

```text
Call only choose_worker_placement on worker_planner. Don't read files or run commands.
Use these facts for the preview.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":true,"sharedPrivateDisk":false,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive"}
For the saved forecast, call it again changing only "mayRunInBrowser" to false.
Explain the difference and give me the next local check for each. Stop there.
```

Check both calls in the tool history. If your client shows structured results, look for `path` and `nextCheck`.

- **Preview** (`browser`). Try a Web Worker locally. Close the tab halfway through. Reopen it and check that starting over is acceptable.
- **Save** (`compare_hosted`). Compare a worker polling your database with a hosted Primitive calculation. Keep ownership and request IDs in the app. [Try a smaller forecast locally](../examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app). Expect 623 stockouts in 10,000 trials and `"matchesSavedResult":true` for the standalone copy. That checks one input. Review limits and price before choosing a host.

**Want the commands in chat?** On Worker Planner 1.2.0 or later, ask for the example after the `compare_hosted` decision.

> Repeat only the Save call to `choose_worker_placement` on `worker_planner` with the same seven facts and `"includeExample": true`. Show the example in order, including where to stop and how to check after closing the terminal. Don’t read files or run commands.

The example pins its own CLI version. Use its commands together in an empty private folder. Review the download and generated code before running them. Save once, reopen that folder and confirm before pickup. Stop after the local comparison.

**Would the saved forecast fit a hosted trial?** For the planner’s synthetic `demo-1` only, continue after `matchesSavedResult: true` with no `hostedTrialIssue`. If you may have submitted a hosted run, [check the original records](../examples/bring-a-job/TERMINAL.md#read-the-original-records) instead.

Review [check-answer.mjs](https://github.com/primitivesystemsdev/examples/blob/ae2432a1b9fc6d6d7e6c59286c8b613d10786ea9/examples/bring-a-job/check-answer.mjs). With permission, save the [raw file](https://raw.githubusercontent.com/primitivesystemsdev/examples/ae2432a1b9fc6d6d7e6c59286c8b613d10786ea9/examples/bring-a-job/check-answer.mjs) beside `forecast-worker/` without replacing anything. From that parent folder in Bash or Zsh, check the saved result offline with Node alone.

```sh
(
  set -o pipefail
  node forecast-worker/first-job/worker.mjs result-checked demo-1 < forecast-worker/sample.json |
    node ./check-answer.mjs forecast-worker/review forecast-worker/sample.json
)
```

Expect exit 0, `"job":"measure"`, `"inlineBytes":54` and `"timeoutSeconds":30`. Stop on any difference. This checks the saved bytes against the local comparison. It doesn't rerun the calculation or upload anything.

If your job needs live rows or private disk, keep it with your app. Otherwise [preview the forecast bundle and check a one-cent budget](../examples/bring-a-job/README.md#check-the-npm-forecast) before signing up. The estimate sets no spending cap. Get separate approval for upload and for a paid run.

For your own job, [check the seven fields](../examples/worker-planner/README.md#choose-where-a-job-runs). Keep an existing queue that meets the deadline. Leave quick, cancellable work inline. If both processes can write to the same private directory on one machine’s persistent disk, try a local worker.

Unsure whether the data is sensitive? Repeat the original **Save** call with `data` set to `unknown`. Expect a database queue. Check with a synthetic job that only its owner can read the result.

To disconnect, remove only the entry you added and start a fresh session.

### Where can a first monthly worker add a route?

Your Next.js 16 TypeScript app already serves an orders page at `/reports`. Where can customers request a monthly export?

**Already tried saving, or unsure?** Stop here and [check the original report](../examples/next-postgres/README.md#check-an-existing-report-in-your-app) with the same account, ID and month. Keep any existing `postgres-worker/` or queue that meets the deadline.

Check that `choose_worker_placement` lists `nextjs_monthly` under `inputSchema.properties.exampleFor.enum`. If absent, skip this prompt. For a new connection, use [VS Code or Cursor](../examples/worker-planner/README.md#try-a-query-in-vs-code-or-cursor) or [Copilot CLI](#plan-a-saved-report-in-copilot-cli). Use your server name. Copilot may send the prompt and result to a model, so keep these sample facts.

```text
Call only choose_worker_placement on worker_planner, once. Don't read files or run commands.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"other","jobSize":"unknown","data":"sensitive","exampleFor":"nextjs_monthly"}
Show path, nextReport.recovery and nextReport.plan, then stop.
```

Expect `database_queue`. In Worker Planner 1.11.2, 1.12.0 and 1.13.0, `nextReport.plan` ends in `first-worker@0.92.1 --plan-next-report --json`. The planner hasn’t read your app.

**Check the app separately.** If you approve downloading and running First Worker, use the [monthly report plan command](../examples/worker-planner/README.md#plan-a-monthly-report-in-nextjs) in the app package. It reads file names and writes no project files. Stop on a refusal, error or existing worker, even if the command exits successfully. For a new worker with `app/(dashboard)/reports/page.tsx` and a free `/api/reports` route, look for `PLAN_API_REPORTS`. Review `/api/reports` and keep the page. Creating templates needs separate approval.

### Size two CSV exports in Copilot CLI

Two customers request 90-second exports at the same time. Can both files be ready in two minutes? Worker Planner can estimate the wait without starting either job.

If you already have the sizing tool, skip to the prompt and use your server name. For one session, follow the [same checks](#plan-a-saved-report-in-copilot-cli) but use this sizing command in the verified folder. Check `worker_planner` in `/mcp list` and skip to the sample timings.

```sh
planner="$(node connect.mjs copilot)" &&
copilot --additional-mcp-config="$planner" --deny-tool='worker_planner(choose_worker_placement)'
```

For a project install, use an empty, disposable project with npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x.

**Check `.mcp.json` and `.github/mcp.json` first.** If either exists, save a copy. The installer can replace a `worker-planner` entry without a separate warning. Stop if that name is taken.

Review [add-mcp 2.8.0](https://www.npmjs.com/package/add-mcp/v/2.8.0) and [First Worker 0.66.0](../examples/first-worker-package/README.md#choose-a-worker-with-mcp). npm may ask to install add-mcp. The saved command uses `--yes`, so launching the server can download and run First Worker without asking. The pin matters if the project has 0.65.0, which rejects `--mcp`.

```sh
npx --ignore-scripts add-mcp@2.8.0 'npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.66.0 --mcp' -a github-copilot-cli -n worker-planner
```

Choose **Project**. Check the quoted command, server name and GitHub Copilot CLI target before you confirm. Check the file the installer reports. In an empty project that's `.mcp.json`.

For a project install, start Copilot CLI in that folder and look for `worker-planner` in `/mcp list`.

**Sample timings for either setup.** Copilot may send prompts and results to a model. If more than one server offers this tool, specify the one you checked.

```text
Call only compare_worker_counts twice on the MCP server I just checked. Don't read files, run commands or start jobs.
{"source":"timings","deadlineMs":120000,"maxWorkers":2,"jobs":[{"arrivalMs":0,"runMs":90000},{"arrivalMs":0,"runMs":90000}]}
Repeat with only deadlineMs changed to 60000.
Show firstOnTimeSlots and lateEvenWithoutWaiting for each deadline.
```

| Deadline | `firstOnTimeSlots` | `lateEvenWithoutWaiting` | What happens |
| --- | --- | --- | --- |
| Two minutes | 2 | 0 | One worker finishes the second file after 180 seconds. Two finish both in 90. |
| One minute | `null` | 2 | Each export already takes too long. Shorten the export or extend the deadline. |

The estimate leaves out startup, retries and contention. [Check it against real workers](../examples/worker-planner/README.md#test-the-answer).

To undo a project install, exit Copilot CLI. In the file the installer reported, remove only the entry you added or restore its previous value. Delete the file only if the installer created it and nothing else uses it.

### Try one worker lookup in Copilot CLI

If `/mcp search primitive-systems` finds nothing, check the [official MCP Registry entry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Catalog-AI%2Fprimitive-systems/versions/latest). Copilot [searches GitHub’s registry or your organization’s catalog](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers). The catalogs can differ.

If your organization allows this endpoint, try it for [one session](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference) in Bash or Zsh. Skip this if you already have the URL or the name `primitiveDocs` configured. This configuration requests just `get_example` from Primitive and opts out of [aggregate measurement](documentation-privacy.md). It leaves your other servers and tools in place.

```sh
copilot --additional-mcp-config='{"mcpServers":{"primitiveDocs":{"type":"http","url":"https://primitivesystems.dev/mcp","headers":{"X-Primitive-Telemetry":"off"},"tools":["get_example"]}}}'
```

Check `/mcp list` for `primitiveDocs`, then ask Copilot the [read-only November question](#find-the-csv-worker-in-vs-code-or-cursor). Look for `node worker.mjs status november` in the original `first-export/` folder. Exit the session to disconnect.

### Keep a connection for later

For a single project, merge the `primitiveDocs` entry into `mcpServers` in the workspace-root `.mcp.json`. Review the change before sharing a workspace configuration. To keep it personal, use `$COPILOT_HOME/mcp-config.json`, normally `~/.copilot/mcp-config.json`. Choose one location and preserve any other servers.

```json
{
  "mcpServers": {
    "primitiveDocs": {
      "type": "http",
      "url": "https://primitivesystems.dev/mcp",
      "tools": ["search", "fetch", "job_limits", "estimate_job", "get_example"]
    }
  }
}
```

In VS Code, open **Chat: Open Customizations**, then **MCP Servers** for the active Copilot session. In Copilot CLI, run `/mcp list`. Look for `primitiveDocs`. An older `.vscode/mcp.json` uses the editor-specific `servers` format. Copilot CLI does not read that file.

[VS Code MCP reference](https://code.visualstudio.com/docs/agents/reference/mcp-configuration) · [Copilot CLI setup](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers)

## Gemini CLI

**Lost the reply to a job?** The planner can’t see your queue. [Check the original request](https://primitivesystemsdev.github.io/examples/agent/recover.md) with the same owner and input. Never submit it again to check.

**Where should a 90-second fee report run?** Try the calculation before enabling an extension. With permission, [verify the unsigned 1.12.0 ZIP and matching script](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/v1.12.0/README.md#verify-the-release-offline). Review both and use Node 22.24 or later. These commands run the local server without Gemini, an account or a model.

```sh
node smoke-1.12.0.mjs "/absolute/path/to/unpacked folder" --fees gemini
```

A fee of 250 cents applies to orders **above** 10,000 cents. B is exactly 10,000. Only C and D count, for 500 cents. The script reads the example from a bundled guide and checks three placements for a small, non-sensitive report.

| Your app | Look for | Next step |
| --- | --- | --- |
| The queue finishes on time | `existing_queue` | Keep the queue. |
| App and worker share a private directory on one persistent disk | `local_worker` | Read the Node guide below. |
| Separate disks and no queue | `compare_hosted` | Compare a worker polling your database with a standalone TypeScript job on Primitive. |

```sh
node smoke-1.12.0.mjs "/absolute/path/to/unpacked folder" --guide node gemini
```

This prints the steps. Get separate approval before running commands from the guide.

**Connecting Gemini CLI?** [Check where the extension is enabled](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/v1.12.0/README.md#install-for-a-project) before starting a chat. Keep one copy. Run `gemini extensions list` in the project and in folders where it should stay off, including other drives. Check `/mcp` for both tools. The [1.1.0 extension](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/82195cfaa67fff044611c3f3b5786926f27185cf/README.md#install-for-a-project) supports placement and sizing. Version 1.0.0 only sizes workers. Neither tool needs the documentation server.

**Monthly Next.js orders report?** If you might have saved it, [check the original request](../examples/next-postgres/README.md#check-an-existing-report-in-your-app) as the same owner. Otherwise, when `choose_worker_placement` lists `exampleFor`, [try the synthetic monthly call](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/v1.12.0/README.md#plan-a-monthly-nextjs-report) with `"exampleFor": "nextjs_monthly"` and omit `includeExample`. Expect `database_queue`. Stop at `nextReport.plan` and ask before running it in the app.

To look up job limits and examples on the public documentation server, merge this entry into `.gemini/settings.json` for a project or `~/.gemini/settings.json` for your user. Gemini CLI uses `httpUrl` for streaming HTTP and `url` for SSE. Leave tool approvals enabled.

```json
{
  "mcpServers": {
    "primitiveDocs": {
      "httpUrl": "https://primitivesystems.dev/mcp",
      "includeTools": ["search", "fetch", "job_limits", "estimate_job", "get_example"]
    }
  }
}
```

Restart Gemini CLI and check `gemini mcp list`. See the [Gemini CLI MCP guide](https://geminicli.com/docs/tools/mcp-server/) for settings and troubleshooting.

## Kiro IDE

[Add Primitive docs to Kiro](https://kiro.dev/launch/mcp/add/?name=primitiveDocs&config=%7B%22url%22%3A%22https%3A%2F%2Fprimitivesystems.dev%2Fmcp%22%2C%22headers%22%3A%7B%22X-Primitive-Telemetry%22%3A%22off%22%7D%2C%22disabled%22%3Afalse%2C%22autoApprove%22%3A%5B%5D%7D). [Kiro’s install page](https://kiro.dev/docs/mcp/share/) receives the public settings below and may record the server name. Check the URL and scope before saving. The preset opts out of [Primitive’s aggregate measurement](documentation-privacy.md) and requests no automatic tool approvals.

For one workspace, you can instead merge just `primitiveDocs` into `mcpServers` in [`.kiro/settings/mcp.json`](https://kiro.dev/docs/mcp/configuration/). Skip setup if that name or URL is already configured.

```json
{
  "mcpServers": {
    "primitiveDocs": {
      "url": "https://primitivesystems.dev/mcp",
      "headers": { "X-Primitive-Telemetry": "off" },
      "disabled": false,
      "autoApprove": []
    }
  }
}
```

In the [MCP servers panel](https://kiro.dev/docs/mcp/usage/), expand `primitiveDocs` and look for `estimate_job`. Try the retry estimate below with synthetic numbers. To disconnect, right-click the server and select **Disable**.

## Check the answer

> Using only the public documentation tools, estimate one export with a 600-second timeout and up to two attempts. The first attempt ran for 600 seconds and the retry took 20 seconds. How much balance is held and what is the final usage? Could the job read my database directly?

Expect a **$0.132 hold** and **$0.066 usage** before credits and tax. The 20-second retry bills at the 60-second minimum. A hold reserves balance temporarily. Jobs have no general internet access. Read the source data in the app and send only a bounded, non-sensitive input. [Pricing](https://primitivesystems.dev/pricing) · [Runtime limits](https://primitivesystems.dev/limits)

To verify the API independently with Node 24, run `node examples/estimate-job.mjs` from the repository root. It checks the five tools and also prices [a 300-export batch](mcp.md). If the endpoint works and your client still cannot see the tools, check its active settings, enabled servers and organization policy. Respect policy restrictions. You can read the [Markdown guides](https://primitivesystems.dev/llms.txt) directly.

For Copilot and Gemini, remove only the `primitiveDocs` entry you added and restart the client to disconnect. [Plugin, skill and Context7 instructions](plugins.md)
