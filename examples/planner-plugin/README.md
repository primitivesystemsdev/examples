# Can the customer close the tab?

A report takes 90 seconds. The request ends after ten. Could a worker on the same machine finish the report, or do you need somewhere else to save the input?

This [Agent Plugin](https://agent-plugins.org/) gives your editor one guide and two local tools. It runs Worker Planner 1.11.1 with Node, without npm or a Primitive account. It doesn't run your report or inspect the project. Your editor and model provider may still see the conversation.

**Already submitted something?** Check that request in the original app as its owner. Use the same ID and approved input. Never resubmit to check. **Already connected to Worker Planner?** Skip installation and try the question below.

## Check the download

Use [the assembled ZIP and its SHA-256](https://github.com/primitivesystemsdev/examples/releases/tag/worker-planner-local-v1.0.0). The source directory alone lacks the built server. Verify the unsigned ZIP before extracting into a fresh private directory. For macOS with Bash or Zsh, run

```sh
shasum -a 256 worker-planner-local.zip
```

Stop on a mismatch. Inside `worker-planner-trial/worker-planner-local/`, review `plugin.json`, `mcp.json`, [the guide](skills/plan-first-worker/SKILL.md) and the bundled code. See the [server source](https://github.com/primitivesystemsdev/examples/tree/a56cfe5bb2a358627ec6331cf3e48b22a8beb754/examples/worker-planner) for the readable version. The editor must find a trusted Node 22.24 or newer on its PATH. Loading the plugin can start the server. Keep workspace trust, tool approvals and organization policies in place.

## Pick one client

- **[VS Code](https://code.visualstudio.com/docs/agent-customization/agent-plugins#install-a-plugin-from-source)**. In a local project using the Copilot harness, run `Chat: Install Plugin from Source` and select the extracted `worker-planner-local` folder containing `plugin.json`. Open `Chat: Open Customizations` to check the plugin, skill and server. Start a fresh chat. To remove it, open its details under Plugins and choose Uninstall.
- **[Copilot CLI](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/plugins-creating#test-your-plugin-with-github-copilot-cli)**. For one session, run `copilot --plugin-dir "/absolute/path/to/worker-planner-trial/worker-planner-local"` from your project. Check `/skills list` and `/mcp list`. Exit and launch without the flag to unload.
- **Codex CLI**. Use the local catalog below. This changes your user's plugin settings.

### Codex CLI

From the extracted **parent** folder `worker-planner-trial/`, review `.agents/plugins/marketplace.json`. Keep this folder in place. Check `codex plugin marketplace list` first. If `primitive-local-trial` is already present, check its source and installed plugins before proceeding. For a new catalog in Bash or Zsh, run

```sh
codex plugin marketplace add "$PWD"
codex plugin list --marketplace primitive-local-trial --available --json
```

Check that the source points to the folder you just reviewed. With your approval, install and check the result.

```sh
codex plugin add worker-planner-local@primitive-local-trial
codex plugin list --marketplace primitive-local-trial --json
```

Check that the plugin is enabled. Start a new session and check `/mcp`. To undo this install, run `codex plugin remove worker-planner-local@primitive-local-trial`. If you added the catalog solely for this test, remove it with `codex plugin marketplace remove primitive-local-trial`.

## Ask about a report

Look for `plan-first-worker`, `choose_worker_placement` and `compare_worker_counts`. If a tool is missing, check that the plugin folder contains `server.mjs` and `comparison.html`, that Node is available to the editor and that the server is allowed. Stop before duplicating a connection.

> Use only the local planner. This is a new, synthetic Python report that must finish after I close the tab. It takes 90 seconds, the request limit is ten seconds and I have no queue. Both processes can write to one private directory on persistent disk on the same machine. The input including wrappers is 2 KiB and the result is 1 KiB. Both are non-sensitive. Call choose_worker_placement with exampleFor python_function and show the decision and the first recovery check. Don't read files, download anything or start a job.

Expect `local_worker`. If the two processes run on separate machines without shared local disk, expect `database_queue`. Keep an existing queue that meets the deadline.

> Use compare_worker_counts with source example, deadlineMs 60000 and maxWorkers 4. How many workers finish all six jobs on time? What's the longest wait with two?

Expect three workers. With two, one job is late and the longest wait is 47 seconds. The replay leaves out startup, retries and contention. No jobs run.
