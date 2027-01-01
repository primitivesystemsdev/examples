# Recover a local invoice with Factory Droid

Use this project plugin for one skill, `add-background-job`. It has no hooks or servers. If you already have the skill, skip installation. If you already tried the invoice, [check the saved request first](#read-the-saved-request).

## Install just the quickstart

From the project root, check `droid plugin marketplace list` and the Installed tab in `/plugins`. If the pinned marketplace is missing, [register it](https://docs.factory.com/harness/plugins#add-and-pin-marketplaces). This fetches the catalog. Installation is a separate step.

```sh
droid plugin marketplace add https://github.com/primitivesystemsdev/examples@08a0c1c8ed95be9e78df7c4d4ab4575988da4610
droid plugin marketplace list
```

Verify the source and registered name `examples@08a0c1c8`. If they differ, stop and check project settings. Install only [worker-quickstart 1.0.25](https://github.com/primitivesystemsdev/examples/tree/08a0c1c8ed95be9e78df7c4d4ab4575988da4610/examples/first-worker-plugin).

```sh
droid plugin install worker-quickstart@examples@08a0c1c8 --scope project
```

Check that it is enabled in `/plugins` under Installed.
The packaging and invoice steps were checked offline. Installation and skill discovery in Droid still need a live check. Ask Droid to walk through the sample in that project.

> Use add-background-job to explain how to save one sample invoice, close the terminal and check whether it saved. Show me the steps without running commands or changing files.

Follow [Try a restart in Node](https://github.com/primitivesystemsdev/examples/blob/08a0c1c8ed95be9e78df7c4d4ab4575988da4610/examples/first-worker-plugin/skills/add-background-job/SKILL.md#try-a-restart-in-node) yourself with Node 24.24+ on 24.x and npm 11. Use a fresh private folder outside the app. Record `pwd -P`. The first setup downloads First Worker 0.59.0. Review the files before approving one sample request. Close the terminal when one job is pending.

## Read the saved request

Return to the original trial folder in a new shell. If you lost the reply, skip setup and submission too. Keep the original files and input.

```sh
node ./invoice-worker/first-job/worker.mjs confirm demo-1 < ./invoice-worker/sample.json
```

Read `status` even on exit 0. For `pending`, check no worker is active before approving the guide’s `work-checked` step once. For `succeeded`, read only with `result-checked` using the same ID and input. Expect three items totaling 250 cents. Stop on any other status or error.
