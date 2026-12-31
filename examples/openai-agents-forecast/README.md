# Check a forecast after an OpenAI Agents SDK run ends

Say you approved a stock forecast and closed the chat. How do you find out
if it finished? Give a new agent a single read tool. It can look up the job
without the first agent’s conversation, checkpoint or tool call ID.

**Already saved a TypeScript forecast or lost the reply?** Go to [Check the original job](#check-the-original-job).
Do not generate another worker.

Using Python? [Check your local forecast or try a new one](#python-tools-for-a-local-forecast).

Already using the Responses API? [Replay a completion and a lost save reply](#queue-one-forecast-after-a-responses-api-completion) without an account.

[The TypeScript example](forecast.mts) uses the OpenAI Agents SDK with a
scripted model and tracing off. It needs no provider or API key. The SDK
pauses for approval, serializes the run and restores it with a fresh agent.
That happens in memory. Only the queued job needs to survive the process.

To read a forecast saved by a different SDK, [download the example](../agent-job/README.md#download-the-example).
TanStack AI saves the job and a fresh OpenAI agent reads the result.

## Set up

Use Bash or Zsh, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. The app
and worker must share a persistent local disk. If you already have a queue,
keep using it.

Starting from the root of this repository, review [forecast.mts](forecast.mts)
and the optional [approval test](withdraw.mts).
Create a private directory outside your app and install the packages there.
Save the printed path. Stop on any setup error.

```sh
project=$(mktemp -d "$HOME/agent-forecast.XXXXXXXX") &&
  cp examples/openai-agents-forecast/{forecast,withdraw}.mts "$project" &&
  cd "$project" &&
  printf '%s\n' '{"private":true,"type":"module"}' > package.json &&
  npm install --workspaces=false --ignore-scripts --save-exact @openai/agents@0.25.0 zod@4.6.7 @primitivesystemsdev/first-worker@0.23.0 &&
  pwd -P
```

From that directory, generate the worker once.

```sh
test ! -e forecast-worker && test ! -L forecast-worker &&
./node_modules/.bin/primitive-first-worker --init --forecast
```

Read `forecast.ts`, `sample.json` and `first-job/` in `forecast-worker/`
before running them. Keep that folder out of Git. Skip the separate
`demo-1` exercise.

For a new project, choose [the approval pause](#see-the-approval-pause) or
[withdraw approval](#withdraw-approval-while-the-tool-is-paused). Both use the same job ID.

## See the approval pause

```sh
(cd ./forecast-worker && node ../forecast.mts save)
```

Expect `{"status":"approval_required"}` and exit code 1. No job was saved.
Only continue if you saw that response and want to save this sample.

```sh
(cd ./forecast-worker && node ../forecast.mts save --approve-save)
```

This starts a new run, pauses it and restores the checkpoint. The flag
simulates approval in the app and confirms that one SDK call. Expect
`{"status":"pending"}`. The save agent has exited. Close the terminal.

## Check the original job

Open the saved project directory in a new terminal. This command starts
an agent with only `check_forecast`. It calls the local handler once with GET.

```sh
(cd ./forecast-worker && node ../forecast.mts read)
```

| Reply | Next step |
| --- | --- |
| `succeeded` | Read the percentage and stop. |
| `pending` | The job was saved. Continue if no worker is processing it. |
| `not_found` | Stop and check access. This can also mean permission was denied. |
| `conflict`, `unknown` or any error | Keep the original directory and bytes. Investigate before doing anything else. |

A separate process does the calculation. Run this only after a pending read.

```sh
(cd ./forecast-worker &&
  node first-job/worker.mjs work-checked route-demo-1 --timeout-ms 60000 < sample.json)
```

If it times out, wait for it to stop, then check before deciding whether to
run it again. After it finishes, check with a new agent.

```sh
(cd ./forecast-worker && node ../forecast.mts read)
```

Expect `{"status":"succeeded","result":{"stockoutPercent":6.23}}` for the sample.

### Already using another example?

The [TanStack AI walkthrough](../tanstack-ai-forecast/README.md) and
[packaged Intent exercise](../first-worker-package/README.md#try-the-packaged-guide-with-tanstack-intent)
use the same `route-demo-1` and exact bytes. If you already have that job,
keep the directory. To try the status agent, put `forecast.mts` beside
`forecast-worker/` and use the SDK and Zod versions above. Skip setup and save.
Or check the original job without installing an agent at all.

```sh
(cd ./forecast-worker && node route-demo.mjs read)
```

That prints the HTTP status and raw sample counts. The agent only gets the
status and calculated percentage. This shortcut is for the synthetic demo.

## Withdraw approval while the tool is paused

Can the SDK still save a job if your app withdraws approval during the pause?
Use a fresh project from [Set up](#set-up). Run this once, only if you
approve saving the sample `route-demo-1`. It starts no calculation.

```sh
(cd ./forecast-worker && node ../withdraw.mts --approve-save)
```

The test resumes both SDK calls with approval. Your app checks its own
permission at that moment. The owner keeps read access.

- **Approval withdrawn after the save.** A fresh agent sees `route-demo-1`
  as `pending`. Removing permission to save doesn’t cancel existing work.
- **Approval withdrawn during the pause.** The app refuses to save
  `withdraw-gone-1` (`not_found`). A fresh read says `unknown`, which can
  also mean a failed lookup. The worker counts just one job in the queue.

```json
{"savedRead":"pending","withdrawnSave":"not_found","withdrawnRead":"unknown","queue":{"pending":1,"completed":0}}
```

Close the terminal. Even if you lost the reply, [check the original job](#check-the-original-job)
in the same project. Don’t repeat the test. If `route-demo-1` is pending and
you still want the sample result, follow the worker step there. Expect 6.23%.

## Queue one forecast after a Responses API completion

A shop approves a forecast after reviewing an assistant’s restocking note.
Your poller and a webhook can both report the same completion. [The adapter](after-response.mjs)
uses one saved request key for the approved revision, even after the app exits.

Try the [offline replay](after-response.test.mjs) from the checkout root. Use Node
24.24+ on 24.x or 26.15.1+ on 26.x. No SDK or API key is needed. The replay
creates a temporary SQLite worker and deletes its own files on exit.

```sh
node --test examples/openai-agents-forecast/after-response.test.mjs
```

Expect three passing tests and `{"recovered":"pending","pending":0,"completed":1,"stockouts":623}`.
The first app process saves the job and exits without a usable reply. A read
finds it pending. A poll and webhook redelivery find the same job. A separate
worker runs the calculation. Even removing a newline from the approved input
produces a conflict under that key.

### Connect a stored response

Copy `after-response.mjs` beside your generated `forecast-worker/` folder.
On your server, load the stored [Response](https://github.com/openai/openai-node/blob/v7.82.1/src/resources/responses/responses.ts#L1603)
and its owner from your app. For a [completion webhook](https://github.com/openai/openai-node/blob/v7.82.1/src/resources/webhooks/webhooks.ts#L1536),
verify the delivery first and use `event.data.id` to look up that response.
Omit `event` for a poll or when the owner approves later. The helper makes no API calls.

```js
import { queueForecast } from "./after-response.mjs";
import * as worker from "./forecast-worker/first-job/client.mjs";

const saved = await queueForecast({ owner, response, event, loadApproval, worker });
```

Your `loadApproval(owner, responseId)` checks current permission and returns
`null` or `{ owner, responseId, approved: true, key, input }`. Save the unique
key and exact validated input bytes (`Buffer`) with that approval. Never let
model text or delivery IDs choose either. Only a completed response with a
matching approval can queue work. On success, `saved.receipt.status` is
`pending` or `succeeded`. Run the worker separately for pending work.

Lost the reply or restarted the app? Load the same stored response and owner
on your server, then check the original job on the same disk.

```js
import { recoverForecast } from "./after-response.mjs";
import * as worker from "./forecast-worker/first-job/client.mjs";

const found = await recoverForecast({ owner, response, loadApproval, worker });
```

`loadApproval` supplies the saved key and bytes, so the browser and agent never
carry them. This call only reads and still requires current approval. It returns
the worker’s status reply unchanged. Stop on any `!ok` result. An unknown
outcome can hide a successful save. For a succeeded receipt use
`worker.readJobResult(found.receipt)`. One saved job can still be
calculated more than once after a crash. Use a repeatable calculation.

## Connect your own app

Use the server’s authenticated user and one immutable forecast revision.
The model supplies an empty object. The demo uses one fixed key for a private
sample. Never reuse that key across users or revisions.

```ts
import { forecastTools } from "./forecast.mts";

const tools = forecastTools({
  owner: session.userId,
  resolve: (action) => loadCurrentForecastGrant(request, revision, action),
});
```

Your `loadCurrentForecastGrant` has to do three things on every call.

1. Check the session and permission for this revision. Return `null` if either
   fails. The handler checks again before returning a finished result.
2. For `save`, verify CSRF and check the app’s own approval for this user
   and revision. SDK approval only resumes the tool call.
3. Return `{ owner, key, input, saveApproved }` with the current owner, the
   server’s unique key for this revision and the exact validated JSON bytes.
   Changing the input requires a fresh key and approval.

Keep pending SDK checkpoints private on the server. Authenticate the approver,
match the pending call, owner and revision and check CSRF before calling
`state.approve()`. Never accept serialized state from the browser.

Give a status agent only `tools.check`. Run the worker separately. The local
handler needs Node subprocesses and the same durable directory. If you use a
real model, it receives tool output. Display the validated result from the
tool to the user.

For a serverless app with temporary disk, [compare the saved answer and check
a hosted estimate](../bring-a-job/README.md#compare-a-forecast-saved-through-http)
before uploading anything.

## Python tools for a local forecast

A forecast can outlive the chat. The app keeps the selected shop and stock
revision. A new agent needs just one tool, `forecast_status`, to check it.
This uses a separate SQLite worker. Keep existing TypeScript jobs with
their [original reader](#check-the-original-job). After a lost Python reply,
use the original selection and only the read tool below. Never run setup
or grant approval to recover a result.

For a **new trial**, run from the repository root with Python 3.11+ and
SQLite. Review [the callbacks](../../python/openai_forecast.py) and
[the exercise](../../python/check_openai_forecast.py) first.

```sh
python3 -EBS python/check_openai_forecast.py
```

This calls the Python handlers directly. In an environment that already
has [openai-agents 0.30.0](https://github.com/openai/openai-agents-python/tree/v0.30.0),
run `python3 -EsB python/check_openai_forecast.py --sdk` to invoke the
SDK's `FunctionTool` objects instead. Both simulate approval, discard
the reply and check the receipt before starting a separate worker.
Expect `pending`, then `succeeded` with 49,415 stockouts in 100,000
simulated months. Each run removes its temporary queue. Neither uses a
model, account or SDK approval screen. The SDK check ran offline with
CPython 3.14.5 and tracing disabled.

**Can approval outlive access to a shop?** In the same SDK environment,
[run the approval check](../../python/check_openai_approval.py) from the repository root.

```sh
python3 -EsB python/check_openai_approval.py
```

The SDK pauses before saving. Try three decisions with a scripted tool
call and a disposable database. Rejection leaves the forecast `ready`.
Approving after the app has revoked permission also leaves it `ready`.
With both approvals in place, the forecast becomes `pending`. The script
simulates the decisions locally, disables tracing and makes no model calls.
It removes each database when the check ends.

For an existing Python agent, keep this example's `python/` modules
together. Bind one selection per signed-in session on the application
side. The local exercise uses owner 1 and a synthetic stock revision.
The synchronous `authorize(selection, action)` runs on a worker
thread and must recheck `read` access on every call. Require a grant for
`start` and separate consent for sharing `counts`. Deny by default.

```python
from agents import Agent
from openai_forecast import ForecastTools, Selection

selected = Selection(database, owner, revision)
binding = ForecastTools(selected, authorize)
reader = Agent(name="Forecast reader", tools=binding.tools())
```

Use the original absolute database `Path` on persistent local disk. Never
rebind an approved call to a different selection. For a separate
request agent only, `binding.tools(allow_request=True)` also includes
`request_forecast` with SDK approval required. Keep IDs, paths and the
approved selection outside model inputs. The model can see tool replies.

Only the operator runs [work and refresh](../../python/local_chat.py)
for a confirmed local job. Until refresh, the reader sees the last saved
state. For `unconfirmed` or `unavailable`, stop and check the original
store and permissions. Never submit again to check.
