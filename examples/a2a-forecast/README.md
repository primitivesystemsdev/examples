# Read one saved forecast with A2A GetTask

An agent asked for the stock forecast and the caller closed. Give the next
client the same task and context IDs. It can check a pending job and, after
the worker finishes, retrieve **6.23%** as an A2A artifact. It cannot submit,
run or cancel work.

This is one A2A 1.0 HTTP+JSON operation on a local SQLite queue. The example
uses a synthetic owner and in-memory Web Requests. No listener, account,
model, package install or hosted job is required.

**Already saved the sample here or unsure?** Keep the original folder and
skip to [Read the task](#read-the-task). This example uses `route-demo-1`,
a different request from the CLI's `demo-1`.

## Start once

Use Bash or Zsh, Node 24.24+ on 24.x or 26.15.1+ on 26.x and a private
persistent disk shared with your worker. From the root of this checkout,
review [the task reader](task.mts) and [local client](client.mjs), then run

```sh
repo=$PWD &&
app=$(mktemp -d "${HOME:?}/a2a-forecast.XXXXXXXX") &&
cp "$repo/examples/a2a-forecast/task.mts" "$repo/examples/a2a-forecast/client.mjs" "$app/" &&
cd "$app" && pwd -P &&
node "$repo/examples/first-worker.mjs" --init --forecast
```

Keep the printed folder. Ignore the separate CLI sample instructions.
Inside `forecast-worker/`, review `forecast.ts`, `sample.json`,
`route-demo.mjs` and `first-job/job.json`. If you approve saving this synthetic
request, run once and deliberately discard the HTTP reply.

```sh
(cd forecast-worker && node route-demo.mjs save >/dev/null)
```

## Read the task

Reopen the printed folder beside `client.mjs`. All remaining commands
start there. Repeat this read whenever you lose a reply.

```sh
node client.mjs
```

- `TASK_STATE_SUBMITTED` means saved. The calculation may already be running.
- `TASK_STATE_COMPLETED` includes the artifact. Skip the worker step.
- On error, stop. Check the original disk, owner, approval and exact sample
  bytes. Run `(cd forecast-worker && node route-demo.mjs read)` for a direct
  check. A failed lookup doesn't prove a save was lost. Don't save again.

Only if submitted, no worker is active and you approve running the calculation,
run the exact request. Check again after any interruption.

```sh
(cd forecast-worker && node first-job/worker.mjs work-checked route-demo-1 < sample.json) &&
node client.mjs
```

Both reads return `id: forecast-1` and `contextId: restock-1`. The completed
task's first artifact has `parts[0].data.stockoutPercent` equal to `6.23`.

## Connect an A2A client

If the [JavaScript SDK](https://github.com/a2aproject/a2a-js/tree/v1.0.1)
is already available to the client, run `node client.mjs --sdk` instead of
the plain read. The example uses `@a2a-js/sdk` 1.0.1's `RestTransportFactory`
with a local `fetchImpl` to issue the same `GET /tasks/forecast-1` and decode
the response. No discovery or network request is needed.

In your server, mount `forecastTask(lookup)` on `GET /tasks/:id` with
`A2A-Version: 1.0`. Omit the query or use `?historyLength=0`. The fixture
in `client.mjs` simulates an owner. Do not expose it as a server.
For every lookup, verify the session, approval and permission to share the
percentage. Return `null` on denial. Supply the verified viewer, job owner,
stable task and context IDs, unique worker key and original approved bytes
from server records. Keep the mapping across restarts. The reader checks
it again before responding. Adapt the fixed sample's result check to
your calculation. Never expose the worker key or input to the agent.

No shared disk in production? After completion, [compare the same
forecast locally](../bring-a-job/README.md#compare-a-forecast-saved-through-http)
before deciding on a hosted trial. Upload and spend require separate approval.
