# Recover a forecast from a workspace

How often will demand exceed 350 units in a 30-day month? Simulate 10,000
months. Save the request in `apps/web`, let the caller exit, then finish
it in a separate process. The sample calls a real Fetch handler in memory
with a synthetic account. It opens no port and needs no service or key.

**Already tried to save?** Go straight to [Read the original request](#read-the-original-request).
Keep the original directory on a private, persistent disk.

## Set up once

Use macOS or Linux and Node 24.24+ on 24.x or 26.15.1+ on 26.x.
Review both manifests and [the demo](apps/web/demo.mjs). Choose one setup.
Get permission to download both pinned tools and stop on any error.

**Fresh copy with npm 11.** Start in `workspace-forecast/` outside any other project.

```sh
npm install --include=dev --ignore-scripts --no-audit --no-fund &&
cd apps/web &&
node demo.mjs guide
```

**Existing pnpm workspace.** Use a trusted app at `apps/web` on a private disk.
Stop if `demo.mjs` or `forecast-worker/` already exists there. With approval
to change the app and workspace lockfile, copy just [demo.mjs](apps/web/demo.mjs)
into that app. Merge the two exact `devDependencies` and the permitted
`intent.skills` entry from [the example](apps/web/package.json) into the app’s
manifest. Keep its other entries and leave the workspace settings alone.
Keep `apps/web/forecast-worker/` out of Git. From the workspace root, run

```sh
pnpm --filter ./apps/web install --ignore-scripts &&
cd apps/web &&
node demo.mjs guide
```

## Review and save

This prints the installed `primitive-local-forecast` guide. Follow the
commands here once. Skip the separate `demo-1` request. If the guide is
missing, stop. Check [the app's declarations](apps/web/package.json) and
the install from the workspace root. A one-off `npx` run or a root install
with no app dependency can leave the guide out of Intent’s list.

From `apps/web`, generate the files. Setup checks that Intent lists the
guide and resolves the same First Worker version and directory as Node,
even when npm hoists the package or pnpm links it into the app.

```sh
node demo.mjs setup
```

Review the generated `forecast.ts`, `sample.json`, `route-demo.mjs` and
`first-job/` in `forecast-worker/`. Still in `apps/web`, save once and
deliberately miss the POST reply.

```sh
node demo.mjs save >/dev/null
```

## Read the original request

In a new terminal, return to the original `apps/web`. This GET works even
without `node_modules`. It never submits or starts a job.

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
