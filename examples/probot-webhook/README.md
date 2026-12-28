# Queue a report from a Probot webhook

A Probot `issues.closed` handler saves a small job in a local SQLite queue. A separate worker process computes the issue's age in seconds, standing in for a slow report. Keep math this simple inline in a real app.

Use this for one trusted installation on one host. The app and worker must share a private disk that survives restarts. The queue has no access control or separation between installations.

## Try a redelivery

From the examples repository root, use Bash or Zsh, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Setup downloads the worker CLI into npm’s cache. The trial calls the registered handler with synthetic events. It needs no GitHub account or Probot installation.

```sh
demo=$(mktemp -d "$HOME/probot-report.XXXXXX") &&
  cp examples/probot-webhook/{age.mjs,app.js,report.js,trial.js,replay.mjs} "$demo/" &&
  cd "$demo" &&
  printf '%s\n' '{"private":true,"type":"module"}' > package.json &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.40.0 --init --from './age.mjs#age' &&
  pwd
```

Stop on setup errors. Keep the printed path and use it in every terminal. Review `age.mjs` and `first-job/job.json`. The trial checks that the module loads before it saves either event.

```sh
node trial.js save &&
  node trial.js inspect
```

Expect two `pending` IDs. If the save process exited without a reply or either status is unexpected, [inspect the same queue](#if-save-gives-no-reply) before continuing.

On macOS or Linux, open another terminal in the printed directory. Keep the
trial private with no other worker or writer. Run the same worker loop you'll
use for Probot.

```sh
node trial.js work
```

The trial checks both deliveries and refuses a queue with extra jobs. It runs
`serve` with a two-minute limit per report, stops after the pending jobs or two
idle seconds, then checks both job statuses. Expect two `succeeded` IDs. If your
trial predates `work` or you want to select each ID, use the
[manual commands](#process-one-delivery-at-a-time) instead.

From a new process, deliberately redeliver the events and read both results.

```sh
node trial.js check
```

Expect **3600 and 7200 seconds**, with the completed count still at 2. The trial also tests invalid inputs, conflicting redeliveries and a lost response before or after a save.

### If `save` gives no reply

Once the save process exits, return to the printed directory. Every copy uses the same synthetic IDs. Keep the original queue. Check status without redelivering either event.

```sh
node trial.js inspect
```

It checks each ID and the exact input bytes without saving, running or redelivering anything. Before the first save, both IDs show `unknown` and no queue is created.

- **Exit 0** means both jobs match. If either is still `pending`, run `node trial.js work` or select just the pending ID [by hand](#process-one-delivery-at-a-time). When both show `succeeded`, use `node trial.js check` to test redelivery.
- **Exit 1** means at least one job could not be confirmed. Stop and keep the directory. A `conflict` means different input or a different job definition. An `unknown` result can mean a missing ID, an unreadable queue or a timeout. Don't repeat `save` or assume the job never arrived.

### Process one delivery at a time

For the two small sample reports, run only the lines for IDs that
`node trial.js inspect` confirmed as `pending`. The IDs represent separate
closes of the same issue.

```sh
node first-job/worker.mjs work-next --id 11111111-1111-4111-8111-111111111111
node first-job/worker.mjs work-next --id 22222222-2222-4222-8222-222222222222
```

## Replay through Octokit

How do you tell a redelivery from a second close of the same issue? GitHub
[keeps the delivery ID on redelivery](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks#use-the-x-github-delivery-header).
Use that ID within your installation. A proxy request ID can change between attempts.
An issue ID is the same for both closes.

For an optional check in the trial directory, stop the worker. Run `node trial.js inspect`
first. Continue only if both IDs match the original inputs.

```sh
npm install --workspaces=false --ignore-scripts --no-save --no-audit --no-fund @octokit/webhooks@14.2.0 &&
  node replay.mjs
```

[The replay](replay.mjs) uses a fictional signing key and sends three synthetic
events through [Octokit](https://github.com/octokit/webhooks.js#local-development)
in memory. Both attempts at the first close use the same `X-GitHub-Delivery`.
The second close uses a new one. The handler runs three times. The worker
still has two jobs, whether you replay before or after processing.

## Add it to your app

In a single-installation [Probot app](https://probot.github.io/docs/development/), subscribe to `Issues` and use the framework’s verified webhook events. Keep the existing app entry point and any handlers. Copy just `age.mjs`, `app.js` and `report.js` into a new `issue-age/` folder beside the entry point. Review the function, then run this in that new directory.

```sh
test ! -e first-job && test ! -L first-job &&
  test ! -e package.json && test ! -L package.json &&
  printf '%s\n' '{"private":true,"type":"module"}' > package.json &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.40.0 --init --from './age.mjs#age' &&
  node first-job/worker.mjs check-module
```

Stop unless the check reports `loaded`. Keep any existing worker with its original queue. Initializing a new folder cannot recover old jobs.

Register the handler once in your existing ESM app. Leave the trial files and queue in the disposable directory.

```js
import issueAge from './issue-age/app.js';

export default (app) => {
  issueAge(app);
  // Your existing handlers stay here.
};
```

### Run a 90-second report

Run one worker from `issue-age/`, separately from Probot, on macOS or Linux.
By default, `serve` allows **30 seconds per job**. If the first report
needs 90 seconds, the worker exits before it can pick up the second delivery.
Give each job enough time to load the module, calculate and save the answer.

```sh
node first-job/worker.mjs serve --timeout-ms 120000
```

This keeps listening between deliveries. Adjust the limit in milliseconds
for your report, up to 3,600,000. If the worker stops at the limit, check
`node first-job/worker.mjs status DELIVERY_ID` before restarting. The result
might already be saved. Keep the calculation safe to repeat.

From the same folder, read a finished report with `node first-job/worker.mjs result DELIVERY_ID`. Use the ID of a confirmed save. Keep `first-job/` between deploys and its `*.sqlite*` files out of version control. Finish pending jobs before editing `age.mjs`, then [create a named worker](../first-worker-package/README.md#when-you-edit-your-function) and update the import in `report.js`.

## Deliveries and failures

`context.id` is the GitHub delivery ID and the job's request ID. A redelivery reuses it, so the same input returns the saved receipt. Closing the issue again after reopening creates a new delivery and a new job.

The job stores only the issue ID, `created_at` and `closed_at`. The handler leaves the issue title and body out of the queue. Check what your own Probot logging records.

The [default Node middleware](https://github.com/octokit/webhooks.js/blob/b47e4b0049f8353d4ad796a5d0af26c4e568d732/src/middleware/create-middleware.ts#L129-L200) can return HTTP 202 before the handler finishes. A 202 alone cannot confirm that the job reached the queue. Monitor handler errors as well as deliveries. GitHub [reuses the delivery ID on redelivery](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks#use-the-x-github-delivery-header). It does not retry failed deliveries automatically.

- On `conflict`, the ID is already saved with different input or a different job definition. The handler fails and returns no receipt. Investigate instead of redelivering.
- On `unknown`, the handler checked the original ID and bytes once, without resubmitting, and could not confirm the save. Make sure the original `first-job/` queue is present and readable before you redeliver. An empty replacement queue would accept the same ID as new work.
