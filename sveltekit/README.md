# Start a worker from a SvelteKit form without losing the receipt

Two tabs submit a stock plan. The first request reaches the worker, but
the reply is lost. Can a refresh, a stale tab or an application restart
accidentally start the work again?

This example runs the [reorder calculation](../worker-pilot/reorder/policy.mjs)
in a local process separate from SvelteKit. For the form demo, keep both
directories in the checkout. The published Primitive SDK talks only to a loopback test service.
No account, API key or hosted job is needed.

App at the repository root? [Run the app and worker from one repository](#run-the-app-and-worker-from-one-repository)
with a shared module and a queue that survives stopping both processes.

Starting with `sv create`? [Add a local invoice worker to a fresh SvelteKit app](../examples/own-function/sv/README.md#start-a-fresh-app)
to save from a form, stop Vite and finish the job in another process.

## Try it

Use Node 24.20+ on the 24.x line and npm 11. From this directory, run

```sh
npm ci --ignore-scripts
npm run build
npm test
npm start
```

1. Open the printed URL. Sign in as a new demo user. Duplicate the tab
   while the demand selector is visible.
2. Choose **Mixed demand** in the first tab. Select **Compare rules**.
   The local service accepts the request and deliberately drops its reply.
3. Submit **Only 16 items selling** from the other tab. The action returns
   HTTP 409 and leaves the original choice intact.
4. Press Enter in the terminal to restart SvelteKit. Reload the first
   tab and select **Recover the saved request**. The worker compared 768
   rules over 192 days for 256 items. Its winning rule orders 22 units
   when stock reaches 10 or less.
5. Press Enter again and reload. The app reads the saved run ID. Ctrl+C
   stops the entire demo and removes its temporary database.

A separate browser session gets its own demo user. For the second snapshot
the winning rule orders 30 units at zero stock.

## What to copy

- [The form](src/routes/+page.svelte) works with plain HTML. SvelteKit 3's
  `{@attach enhance()}` adds progressive enhancement.
- [Named actions](src/routes/+page.server.js) validate the choice and
  redirect with HTTP 303 after a successful POST. A GET only reads state.
- [Server code](src/lib/server/reorder.js) uses SQLite to reserve one plan
  per demo user before submitting. Duplicate submissions reuse that record.
  Only the recovery action can resend an unresolved request, with the
  original key and input. The browser never chooses an owner or run ID.
- [The test](demo/restart.test.mjs) exercises the built Node adapter, both
  form response formats, conflicting tabs and two application process
  restarts. [The launcher](demo/local.mjs) keeps the simulated worker alive
  while the app restarts.

Keep this demo on loopback. Its sign-in only creates synthetic users.
The launcher and worker are test fixtures. For a real app, use your own
authenticated session, durable storage, a project key held on the server
and a deployed job. Scope each unique reservation to the owner and
approved revision. Distinguish a definitive rejection from a lost reply
and check the provider's replay window before retrying. Restarting the
entire demo discards its state.

## Run the app and worker from one repository

Save a weekly stock report, stop SvelteKit, finish the report in Node and
read it after a restart. The example is small so you can check the result
quickly. Use this pattern for work that needs to outlive the request.

**Already tried to save?** Skip setup and POST. [Check the report](#check-the-weekly-report)
using the original folder and disk.

From `sveltekit/` in this checkout, try the route without installing dependencies
or starting a server. Use Node 24.24+ on 24.x. The [test](demo/weekly-stock.test.mjs)
uses a temporary app, loses the POST reply and checks the result in a new process.

```sh
node --test demo/weekly-stock.test.mjs
```

### Set up one new queue

Use this project or a trusted SvelteKit 3 app with adapter-node, ESM and
a private persistent disk on one machine. For your own app copy these two
files to the same unused paths. Review both before running them.

- [src/lib/server/demand.mjs](src/lib/server/demand.mjs) has no framework imports.
  The stock form and the worker share the demand generator. The route and
  worker share the result check. Only the worker calls `weeklyStock`.
- [src/routes/weekly-stock/+server.js](src/routes/weekly-stock/+server.js)
  loads the generated handler from the app root at runtime. The route stays
  disabled until you opt in.

At the app root, stop if `first-job-stock/` exists. Use npm 11. Install
your app dependencies if needed (`npm ci --ignore-scripts` in `sveltekit/`
for this checkout). With permission to download First Worker, run

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.54.0 --init --from './src/lib/server/demand.mjs#weeklyStock' --name stock --separate-state
```

Skip the printed `demo-1` commands. The route uses `stock-week-1`. Review
`first-job-stock/job.json` and the generated files. Stop unless the module
check prints `{"status":"loaded"}` and the build succeeds.

```sh
node first-job-stock/worker.mjs check-module &&
npm run build
```

Keep `src/lib/server/demand.mjs` and `first-job-stock/` beside the build.
Both processes need the same private `first-job-stock/state/` directory.
Keep it out of Git, static files, build artifacts and container images.
If using a volume, mount it there first. Keep Vite's dev server off while
the queue is present.

Only for a new, empty queue, run this once. Expect `prepared`.

```sh
node first-job-stock/worker.mjs prepare-state
```

Start the built app on loopback from the same root. This route has one
synthetic request for one developer. Keep it off shared hosts and proxies.

```sh
HOST=127.0.0.1 PORT=4175 ORIGIN=http://127.0.0.1:4175 LOCAL_WEEKLY_STOCK=1 node build
```

In another terminal, save the report once. The bodyless POST should return
202. If the reply goes missing, continue with GET.

```sh
curl -qi -X POST -H 'Origin: http://127.0.0.1:4175' http://127.0.0.1:4175/weekly-stock
```

### Check the weekly report

With the original built app running, use GET. It never creates work.

```sh
curl -qi http://127.0.0.1:4175/weekly-stock
```

For 202 `pending`, stop the app with Ctrl+C. With no other worker running
and approval to run the code, finish this one request from the app root.
Keep the exact input bytes, including the newline.

```sh
printf '%s\n' '{"snapshot":"mixed"}' | node first-job-stock/worker.mjs work-checked stock-week-1
```

Restart only the built app with the same settings and repeat GET. Expect
200 and `{"status":"succeeded","result":{"units":18491}}`. The worker finds
the 95th percentile of seven-day demand for each of 256 items and adds
those quantities.

On 409, 503 or any other unexpected reply, stop and check the original
worker, revision and state directory. Never prepare a replacement queue
to recover a request. For real users, authenticate each request and look
up the approved input and unique key by owner and revision on the server.
