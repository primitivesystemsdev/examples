# Save a local worker request from Pi

Choose **/first-job** to queue a request for an existing TypeScript or
JavaScript function. Exit Pi before running your code. **/first-export**
runs a complete synthetic CSV example instead.

**Already tried to save a request?** Keep the original project, sample and
extension version. [Check the saved job](#check-the-save-after-reopening-pi)
or [look up November](#check-an-interrupted-csv-export) before setting anything up.

- **Just want advice?** [Choose a project guide for Pi](https://primitivesystemsdev.github.io/examples/skills/#first-node-csv-worker/pi).
  This installs Markdown. The three local commands require an extension.
- **Want to run it?** [Install First Worker in this project](../first-worker-package/README.md#try-a-local-worker-in-pi).
  It includes all three commands and six skills. Load only one copy of the extension.

[Watch the 24-second invoice walkthrough](https://primitivesystemsdev.github.io/examples/skills/pi-first-worker-0851.mp4).
In this offline replay, Pi 1.11.0 runs the First Worker 0.85.1 commands
with scripted prompts and approvals. The demo hides the save notice.
To follow along with the [npm invoice sample](../first-worker-package/README.md#try-a-local-worker-in-pi),
select **/first-job** and enter `./invoice.mts#total`. After you approve,
quit Pi normally. You can [check the save](#check-the-save-after-reopening-pi)
even if you saw the notice. Expect `report-1` to be pending. After a
separate worker runs it, the total is `250` cents.

You can also load the extension from a pinned Git commit or from
[a checkout of this repository](#try-it-in-an-empty-project). The pinned
commit uses npm `first-worker` 0.54.0. The checkout uses its own
`first-worker.mjs`.

## Use the pinned Git extension

Choose this if your app already has a trusted local function and a small,
synthetic `sample.json`. Use the npm build of Pi 1.11.0 and Node 24.24.0+ on
the 24.x line. [Review the extension at this commit](https://github.com/primitivesystemsdev/pi-first-worker/tree/cc245ec70cf798257cb01345ff607dc3d102d4d1)
first. Replace the path below with the package directory that owns the
function and contains `sample.json`. Run the block in Bash or Zsh with Git and npm 11.

```sh
cd "/path/to/your-app" &&
npm_config_ignore_scripts=true pi --no-session --no-tools --no-mcp --no-extensions --no-skills --no-prompt-templates --no-context-files -e git:github.com/primitivesystemsdev/pi-first-worker@cc245ec70cf798257cb01345ff607dc3d102d4d1
```

The first load fetches the Git repository and installs its one npm
dependency. npm install scripts are off, but the extension still runs with
your permissions as soon as Pi loads it. Pi can also make its own network
requests. If Pi is offline and the extension isn't cached, the commands
won't appear. If the pinned commit fails to load, stop. Keep the commit
in the command.

Trust the project in Pi only if you trust its files. The commands require
that trust, then ask before creating a worker in your project. Select **/first-job** in the
slash menu. If it's missing, quit. Mistyped commands and other text can reach
a model. Follow [Queue your function](#queue-your-function) when prompted.

## Try it in an empty project

Use a reviewed checkout named `examples`, the npm build of [Pi](https://pi.dev/)
1.11.0 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Review [the extension](index.js)
and the [local CLI](../first-worker.mjs) first. Pi extensions run with your
permissions. These commands use the checked-in
[`first-worker`](../first-worker-package/README.md). They register no
model tools and make no downloads, model calls or hosted requests.

For the sample, start in the directory **containing** the checkout.
Run this in Bash or Zsh to make a private sibling outside any workspace
package patterns. Skip this block if you already have your own app.

```sh
mkdir -m 700 pi-worker-trial &&
cd ./pi-worker-trial &&
mkdir src &&
cp ../examples/examples/own-function/src/report.ts src/report.mts &&
cp ../examples/examples/own-function/sample.json .
```

For your own app, start in the trusted package that owns the function.
On macOS and Linux, use a directory you own that only you can write to.
A plain `mkdir` under `umask 002` can create a group-writable directory.
Prepare a small, synthetic `sample.json` in that directory. Adjust the
extension path below for the location of the checkout.

```sh
pi --offline --no-session --no-tools --no-mcp --no-extensions \
  --no-skills --no-prompt-templates --no-context-files \
  -e ../examples/examples/pi-first-export
```

Pi still loads the explicit `-e` path. Review any trust prompts. Select the
command in the slash menu. If it's missing, quit. Unrecognized text can
reach a model. `--offline` limits startup traffic and `--no-session` disables
saving the session.

## Queue your function

Select **/first-job** with no arguments. Enter `./src/report.mts#buildReport`
for the [sample](../own-function/README.md), or a project-relative file
and named export. Use forward slashes and omit shell quotes, even for
paths containing spaces. Choose a pure ESM function in an `.mjs` file, or
an `.mts` or `.ts` file that Node can load with type stripping.

If the nearest `package.json` sets `"type": "commonjs"`, Node loads `.ts`
files as CommonJS. Keep that setting and put the function in a new `.mts`
file before queueing. Check any TypeScript helpers under the same
CommonJS setting too. Leave files used by an existing queue unchanged.

Check the destination before confirming. Pi checks the original UTF-8
bytes of `sample.json`, creates `first-job` and saves `report-1` in SQLite.
Keep `first-job/requests.sqlite` private. A fresh process verifies `pending`
without importing your code. The command leaves the caller and any
existing `first-job` directory alone.

## Check the save after reopening Pi

Quit Pi. Start it again in the same project with the same extension.
Skip the setup and save steps. Select **/check-first-job** in the slash
menu. If it isn't there, quit and use the terminal check below.

Review `first-job/job.json` and [the worker](../function-worker.mjs) first.
Pi checks the worker and its input parser against the installed copies.
It compares the job definition and the exact bytes in `sample.json`
with the saved request without running your function. Keep the files
private and unchanged during the check.

If Pi refuses the folder permissions, stop. Keep the original files and
ask the project owner to verify access. Don’t move the queue, repeat
setup or save again.

To make the comparison in a terminal, use the same Node version
in the original project. Keep all spaces and line endings.

```sh
node first-job/worker.mjs confirm report-1 < sample.json
```

Read the status. Stop on `conflict` even when the comparison exits
successfully. If the check fails, keep the original queue and don't
resubmit. A missing queue leaves the save unconfirmed.

**Using an older extension?** Keep the worker that created the queue.
For [the 0.11.0 example](https://github.com/primitivesystemsdev/pi-first-worker/tree/e1be504de35d2b9a6e2b7a60efe47f63cc183ebd#pick-up-the-same-request-after-leaving-pi),
use its original terminal commands. Workers generated before 0.11.0
only have `node first-job/worker.mjs status report-1` to check the ID.
Stop if you can't establish that the input matches.

**Did Pi show a warning about `first-job/_serve.mjs`?** The request
can be pending even when a restore left out part of the worker. Stop
before running the pickup command. Keep the queue, restore the original
helper and matching extension, then run **/check-first-job** again.
First Worker 0.87.0 checks this helper before suggesting a timed run.
A completed job needs no rerun.

**Pending.** Review your module and imports. Only if no worker is active,
pick up this request. This runs your code with your normal permissions.
The timeout is two minutes.

```sh
node first-job/worker.mjs work-checked report-1 --timeout-ms 120000 < sample.json &&
node first-job/worker.mjs confirm report-1 < sample.json
```

**Succeeded.** Skip pickup. Check the input again while reading
the result, then count the whole queue.

```sh
node first-job/worker.mjs result-checked report-1 < sample.json &&
node first-job/worker.mjs summary
```

With one new request, expect `{"pending":1,"completed":0}` before
pickup and `{"pending":0,"completed":1}` after it succeeds.

The npm invoice trial returns `250` cents. The checkout sample has 20
requests, a p95 of 260 ms and two over budget. Compare your own result
with the expected answer. A pending calculation can repeat. Keep the code
and input unchanged. See [how to check a lost reply](../first-job.md#did-my-request-save).

## Compare the Pi invoice before choosing a host

No persistent worker host for a longer calculation? Use the saved
invoice to check the hosted job format offline. In a real app, keep
this tiny sum inline. Keep your own worker for live database queries,
network calls or a queue that already meets the deadline.

Continue only if the npm invoice’s `report-1` succeeded above and Pi’s
project install of First Worker 0.94.0 is still in place. Leave Pi closed.
Keep the original `first-job/`, `./invoice.mts#total` and `sample.json`, including
the newline after `[50,75,125]`. With permission to make a private copy,
run this in Bash or Zsh from the original project.

```sh
review= &&
pkg=./.pi/npm/node_modules/@primitivesystemsdev/first-worker &&
cli="$pkg/examples/first-worker.mjs" &&
[ "$(node -p "require('$pkg/package.json').version")" = 0.94.0 ] &&
[ "$(node -p 'require("./first-job/job.json").spec')" = './invoice.mts#total' ] &&
saved=$(node first-job/worker.mjs result-checked report-1 < sample.json) &&
[ "$saved" = 250 ] &&
scratch=$(mktemp -d "${TMPDIR:-/tmp}/pi-invoice.XXXXXXXX") &&
node "$cli" --stage-job report-1 invoice "$scratch/review" < sample.json &&
cat "$scratch/review/"*.json "$scratch/review/jobs/"* &&
review="$scratch/review"
```

Stop if any check fails or you don't see all five files. Don't reinstall
or resubmit. Review each file. The wrapper takes `{"items":[50,75,125]}`
and passes the list to `total`. Keep the original list as input. Only if you
approve running that copy once with your permissions, continue in the
same shell. The first command checks the files against the saved job.

```sh
node "${cli:?}" --check-stage report-1 invoice "${review:?}" < sample.json &&
node "$cli" --compare-job "$review" < sample.json
```

Require exit 0 and `{"mode":"local","matchesSavedResult":true,"job":"invoice"}`.
Stop on a mismatch, error or `hostedTrialIssue`. A match confirms only
that the copy returned the same 250 cents locally. Neither step queues
a request, needs an account, uploads anything or spends credit.

## Run the CSV example

Select **/first-export** and confirm the destination. The command creates
`first-export`, saves November and starts a [worker](../first-export/worker.mjs).
It checks the ID and month on each attempt. The retry returns the same
SHA-256. Expect 100,000 rows and 2,377,880 bytes in SQLite.

## Check an interrupted CSV export

Don't resubmit. Stop the app and workers. Check that the original private
`first-export/` folder and database belong together. If the folder is a
link, a restore is uncertain or you find a SQLite journal, WAL or SHM file,
stop and keep the files together.

**Removed the extension?** Pi's printed command needs the installed package.
First Worker 0.91.1 also leaves a checker in each new `first-export/`.
If you trust that unchanged copy, run this from the original folder.

```sh
node check-csv.mjs november 2026-11
```

**Still installed?** Use the check Pi printed after the demo. If you lost
the message, **only with the original folder in place**, select
**/first-export** in the same project. Cancel if asked to create one.
Review both paths before running the command in a terminal (PowerShell 7
on Windows). Pi's command never runs code from the worker folder.

If neither checker is available or an older extension only suggests
`status`, use the [offline check for older folders](../first-export/README.md#older-workers).

- `succeeded` verifies the CSV in SQLite. Already tried saving a file?
  [Check that copy](../first-export/README.md#did-the-file-save) first.
  For the 0.91.1 sample, run `node save-csv.mjs --check november 2026-11 november.csv`
  with the original filename. Expect `verified`. If you never tried saving,
  [save the finished CSV](../first-export/README.md#save-the-finished-csv).
- `pending` means there's no stored result. Only if the queue was never
  restored, no worker is running and the original worker supports
  `work-checked`, run `node worker.mjs work-checked november 2026-11`
  from the original worker directory. Then repeat the same check.
- On error or uncertainty, stop. Don't fall back to `work` or `work-next`.
  The 0.54.0 Git extension lacks `work-checked`.

## Keep the commands in this project

These steps are for the checkout. From `pi-worker-trial`, use `pi install --local ../examples/examples/pi-first-export`
if you want Pi to remember the path in `.pi/settings.json`. Keep the reviewed
checkout available. Start Pi normally in the trusted project to load the
installed extension. Use `pi remove --local ../examples/examples/pi-first-export`
to remove the reference. Your worker and database stay in place.

The [first-worker guide](../../skills/first-node-csv-worker/SKILL.md)
covers adapting this single-user example. Web apps also need durable
storage, dispatch and access checks.
