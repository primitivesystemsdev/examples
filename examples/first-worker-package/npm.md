# First Worker · Background jobs for Node.js

A customer starts a 90-second report and closes the tab. Save the request, finish the work in a separate process and show the result when they return.

**Already submitted a job?** Don't submit again. Go back to the original account, job ID and folder, then check the [local job](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#did-my-request-save), [hosted terminal trial](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#recover-a-saved-run-id-after-a-lost-reply) or [free hosted sample](https://github.com/primitivesystemsdev/examples/blob/main/docs/hosted-export.md#recover-a-command-line-or-api-request).

## See a crash and retry locally

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x, with npm 11. Run this in an empty private folder after approving the package download.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.91.0 --local-sample
```

The sample exports 200 synthetic rows to CSV using a temporary SQLite file. It needs no account and submits no hosted job. Check the output for these values.

- `"attempts":[42,0]` shows the first worker exited after saving and the second picked up the same request.
- `"writes":1` means the retry did not add a second write.
- `"bytes":1593` is the size of the CSV.
- `"hosted":false` means it ran on your machine.

The demo removes its temporary database.

## Check your own function

Choose a pure TypeScript function that takes one JSON value and returns JSON. After the demo, use the same npm cache. From your app package, save a small synthetic input as `sample.json`. Replace the path and export name below, then run it in Bash or Zsh.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.91.0 --try-function './src/report.mts#buildReport' < sample.json
```

Expect `"mode":"review"`. This checks the path and input without importing the module or creating a queue. Check the export and review the code and its imports, then [create a worker and keep the result](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#keep-a-result-from-your-own-function).

A worker can repeat a calculation after an interruption. Keep emails, payments and other side effects out of the function.

## Choose where it runs

- **Your queue already meets the deadline.** Keep it.
- **The app and worker share a private, persistent disk.** Use the local SQLite worker.
- **The job reads live or private PostgreSQL data.** Use a [PostgreSQL worker](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#start-a-postgresql-worker). The app and worker must reach the same primary.
- **The app is serverless with no shared disk.** For a small, standalone, non-sensitive calculation, [check it locally before comparing a hosted job](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app). Uploading code and spending credit each need separate approval.

For a coding agent, replace `--local-sample` in the first command with `--where --schema`. It prints the seven facts to supply and two examples. Run `--where` with your answers on standard input to get a recommendation.

## Use it with your tools

- [Pi](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#try-a-local-worker-in-pi) adds commands to create and check a local job.
- [Worker Planner for MCP](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#choose-a-worker-with-mcp) compares placement and worker counts without starting jobs.
- [OpenCode V2](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#choose-a-worker-in-opencode) has an optional plugin for the same placement choice.

For the complete commands and recovery steps, open `node_modules/@primitivesystemsdev/first-worker/GUIDE.md` in a local install or read the [full guide on GitHub](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md).
