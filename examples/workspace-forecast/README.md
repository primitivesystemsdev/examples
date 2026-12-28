# Recover a forecast from a workspace

How often will demand exceed 350 units in a 30-day month? Simulate 10,000
months. Compare a saved answer before choosing a host, or add a local
Fetch route. Both exercises run on one development machine with synthetic
data. They open no port and need no account or key.

**Already tried to save?** Go straight to [Read the original request](#read-the-original-request).
Keep the original directory on a private, persistent disk. Skip installation
and setup, even if the terminal closed before you saw a receipt.

## Set up once

Use macOS or Linux and Node 24.24+ on 24.x or 26.15.1+ on 26.x.
Review both manifests and [the demo](apps/web/demo.mjs). Already installed?
[Choose one guide](#choose-one-guide) from `apps/web`.
For a new install, choose one setup below.
Get permission to download both pinned tools and stop on any error.

**Fresh copy with npm 11.** Start in `workspace-forecast/` outside any other project.

```sh
npm install --include=dev --ignore-scripts --no-audit --no-fund &&
cd apps/web &&
node demo.mjs guides
```

**Existing pnpm workspace.** Use a trusted app at `apps/web` on a private disk.
Stop if `demo.mjs` or `forecast-worker/` already exists there. With approval
to change the app and workspace lockfile, copy just [demo.mjs](apps/web/demo.mjs)
into that app. Merge the two exact `devDependencies` and the permitted
`intent.skills` entry for your chosen guide from [the example](apps/web/package.json)
into the app’s manifest. Keep its other entries and workspace settings.
Keep `apps/web/forecast-worker/` out of Git. From the workspace root, run

```sh
pnpm --filter ./apps/web install --ignore-scripts &&
cd apps/web &&
node demo.mjs guides
```

## Choose one guide

In `apps/web`, run `node demo.mjs guides`. It lists the permitted choices
for this app without configuring an agent. Both use `forecast-worker/`.
Pick one per fresh copy. Stop if the guide you want is missing. Check the
app’s declarations and the workspace install. A root-only dependency or a
one-off `npx` can leave a working CLI invisible to Intent.

| What do you need? | Read the installed guide | Saved ID |
| --- | --- | --- |
| Compare the job locally before picking a host | `node demo.mjs guide compare` | `demo-1` |
| Add a Fetch route on one persistent disk | `node demo.mjs guide route` | `route-demo-1` |

The helper checks the app’s permissions, Intent 0.5.7, First Worker 0.58.0
and the reviewed guide bytes. It checks that Node and Intent found the
same package, even for a hoisted install or a pnpm link.

### Compare before choosing a host

Follow the printed `primitive-compare-forecast` guide from `apps/web`.
Keep the absolute path it prints. Use only the guide’s `demo-1` commands.
Ask before setup, saving, running, staging and comparing. Stop at the
local match. It covers one synthetic input and uploads nothing. It cannot
show whether a hosted run will finish in time.

## Review and save

For the route only, review `primitive-local-forecast` and use the commands
below once. Skip the CLI’s separate `demo-1` example.

With approval, generate the files in `apps/web`. Setup marks this folder
for the route. The save command refuses a comparison folder.

```sh
node demo.mjs setup
```

Review the generated `forecast.ts`, `sample.json`, `route-demo.mjs` and
`first-job/` in `forecast-worker/`. With permission, save once and
deliberately miss the POST reply.

```sh
node demo.mjs save >/dev/null
```

## Read the original request

Return to the original `apps/web` and wait for any old process to stop.
Both checks work without `node_modules` and never submit or run the job.
Keep the original worker and every byte of `sample.json`. If unsure which
request you approved, stop. Both forecasts have the same answer.

**Chose the comparison (`demo-1`)?** Run `node demo.mjs read compare`.
Stop on conflict, missing state or any error. Use only the matching step.

- For `pending`, confirm no worker is active and ask before running the
  calculation. Then check the same ID again.

  ```sh
  (cd ./forecast-worker && node first-job/worker.mjs work-checked demo-1 --timeout-ms 60000 < sample.json)
  ```

- For `succeeded`, read the saved answer. Expect 623 stockouts and 9,774
  missing units. Return to the comparison guide only if you need to stage
  or compare. Skip the route commands below.

  ```sh
  (cd ./forecast-worker && node first-job/worker.mjs result-checked demo-1 < sample.json)
  ```

**Used the Fetch route (`route-demo-1`)?** This includes the earlier
0.49.0 workspace download. Keep that copy and send only a GET.

```sh
node demo.mjs read
```

- **200 succeeded** means the result is ready. Stop.
- **202 pending** means the request was saved. If no other worker is running
  and you want to run the calculation, finish only `route-demo-1` below.
- On any other response or error, stop and keep the folder intact.
  `save-attempt` blocks a second attempt even if the first caller died before
  POST. The marker alone cannot confirm a save.

```sh
node demo.mjs work &&
node demo.mjs read
```

Expect **623 stockouts** and a total shortfall of **9,774 units**.
The worker checks the saved ID and input bytes. After an interruption, wait
for the old process to exit, then use `read` again.

This uses local SQLite. The app and worker must share the same durable
disk. A serverless app with disposable storage needs another queue.
For a real route, replace the fixed demo account with session, ownership,
revision, save-approval and CSRF checks. See `createJobHandler` in the
generated `forecast-worker/first-job/README.md`.
