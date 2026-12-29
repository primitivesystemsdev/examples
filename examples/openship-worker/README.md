# Add a first TypeScript worker to an Openship web app

Five reports arrive at one worker. Which ones miss an 18-second deadline?
This app queues a small simulation and reads the result from a separate web process.
Replace the worker container and the saved request stays on the same private disk.

Use a **private development project** on one self-hosted Docker server with
[Openship runtime roles](https://github.com/oblien/openship/blob/v2.1.5/apps/web/content/docs/reference/openship-json.mdx#runtime-roles).
This example uses one local SQLite queue, a single worker and a fixed synthetic input.
Keep it off public networks. Anyone who can reach the app can read the sample result.
There is no HTTP endpoint for submitting work.

## Run the check locally

Copy this directory to a fresh folder on macOS or Linux. Use Node 24.24.0.
Read `report.ts` first, then generate the worker beside it.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.67.0 --init --from './report.ts#estimate' --separate-state &&
  node check.mjs
```

The check uses temporary copies of the code. It saves the same input twice, moves
just the state directory to a fresh copy, runs one pickup and reads the result.
It also checks that changing a byte of the input returns a conflict. It opens no
ports and requires no Openship connection.

## Deploy the web app first

Start with a new project on one server. Keep the web process, the worker and
the volume on that server. Both processes must use the same image and mount.
If your setup gives each replica its own disk, stop here.

Use this folder as the project root with the supplied Dockerfile and generated
`first-job` code. Leave the state directory empty. Keep the generated `job.json`,
TypeScript source and sample bytes together. The Dockerfile copies only code,
the job definition, license and sample. Leave the web start command unchanged.

Check that Openship has port `3000` and the [persistent path](https://github.com/oblien/openship/blob/v2.1.5/apps/web/content/docs/guides/persistent-storage.mdx)
`first-job/state` from `openship.json`. The mount must end at `/app/first-job/state`.
Mounting all of `first-job` would hide the executable code. This first deployment
has no role. `GET /` should return 200 and `GET /report` should return 503.

In the web container, from `/app` as the `node` user, check the job and the mount.

```sh
node first-job/worker.mjs check-module
id -un
grep ' /app/first-job/state ' /proc/self/mountinfo
ls -la first-job/state
test -w first-job/state
```

Stop unless the module loaded, the user is `node` and you verified the intended
new, empty, writable volume. A directory alone cannot prove that a disk is mounted.

**Only for this new volume**, initialize once, then save the fixed request.

```sh
node first-job/worker.mjs prepare-state
node first-job/worker.mjs request burst-1 < sample.json
node first-job/worker.mjs summary
```

Expect one pending job and `GET /report` to return 202. Never put `prepare-state`
in a start command, health check or redeploy step.

## Start one worker from the same image

Back on your machine, use the Openship CLI connected to your development project.
Set `PROJECT_ID` to its ID. The following reads the active revision and writes a
local plan. It refuses to replace existing roles or overwrite a plan.

```sh
plan=$(mktemp -d) &&
  openship project role-config "${PROJECT_ID:?}" > "$plan/current.json" &&
  node roles.mjs "$plan/change.json" < "$plan/current.json" &&
  cat "$plan/change.json"
```

Check the target, deployment ID, revision and role. Applying the plan replaces
the whole role list. It starts a configuration deployment using the running
image. If the revision changes, inspect the new state and prepare a fresh plan.

```sh
openship project configure-roles "${PROJECT_ID:?}" "${plan:?}/change.json"
openship project roles "$PROJECT_ID"
openship project logs "$PROJECT_ID" --role reports --replica 1 --follow
```

Look for one running `reports` replica. `serve` stays up between jobs. After
the default 15-second startup window, the one-time `summary` check reads the
same queue. `exec` lets Node receive the stop signal. A 120-second grace period
allows time for the 90-second calculation limit. The singleton setting gives
the worker a stop-first handover. Calculations must still be safe to repeat.

## Read the result

`GET /report` should now return 200.

```json
{"status":"succeeded","result":{"jobs":5,"maxWaitMs":17000,"late":2,"lastFinishMs":46000}}
```

With the worker stopped, replace the web container using the same image and
volume. Read `/report` again. The same result should still be there. You
don’t need to run `request` or `prepare-state` again.

The third and fourth reports finish more than 18 seconds after arrival. The
second takes exactly 18 seconds and counts as on time. These times come from the
sample, so they say nothing about the speed of your server.

If the reply was lost, read `/report` again. On 202, inspect worker logs and
`node first-job/worker.mjs pending`. On 409 the saved request differs. On 503
the app cannot confirm the request or result. Check the original image, exact
input bytes and mount before doing anything else. Never recreate a missing queue.
To finish the exercise, remove the `reports` role in **Apps & Services → Configure roles**
and verify the role list before retiring the development project.
