---
name: primitive-compare-forecast
description: Use the installed First Worker package to compare a saved TypeScript stock forecast with a standalone copy before choosing a serverless host. Recover the local request or check a staged copy after a restart. No upload or account.
license: MIT
---

# Can a forecast run outside a serverless request?

Keep quick work inline and keep an existing queue that meets the deadline.
Use this synthetic example when the app and worker cannot share a disk.
Run the comparison on one private, persistent development machine. It
cannot make a disposable serverless filesystem durable.

Use Bash or Zsh on macOS or Linux, Node 24.24+ on 24.x or 26.15.1+ on
26.x and a trusted app directory. Keep the original directory path,
worker and input together, outside Git and app builds. Ask before
running commands. Stop on errors or unexpected output.

## Check for earlier work first

**First attempt?** Skip to [locate the installed CLI](#locate-the-installed-cli).

**Already saved or unsure?** Skip setup and submission. Never create a new
worker, approve a request or submit again to check an earlier attempt.

- For this local sample, return to the original app and review the worker.
  Wait for any timed-out process to stop. To check a staged copy,
  [locate the CLI](#locate-the-installed-cli), then [check the copy](#check-the-copy)
  and stop. Already inside the original trusted `forecast-worker/`? Run
  `node first-job/worker.mjs confirm demo-1 < sample.json` there for status.
  From its parent, use the block below instead.
- For the HTTP sample, use the GET in `primitive-local-forecast` with the
  original `route-demo-1`. Stop there. It has a different ID.
- In an app, look up the original approval and receipt under the same owner.
  For an upload or hosted run, preserve the original files and follow
  [read the original records](https://github.com/primitivesystemsdev/examples/blob/211f1fe287877d9e85f8ccaf41822f2eef92ef2a/examples/bring-a-job/TERMINAL.md#read-the-original-records).

```sh
(cd ./forecast-worker && node first-job/worker.mjs confirm demo-1 < sample.json)
```

For a status check alone, report the status and stop.
For `succeeded`, [read the saved answer](#read-the-saved-answer).
For `pending`, [finish that request](#finish-that-request) only after approval.
**A conflict can exit 0.** Stop on `conflict`, missing state or any other
outcome. Keep the files, including any SQLite sidecars. Whitespace counts.

## Locate the installed CLI

Run this block from the same app before setup or staging and in each
new shell that needs `cli`. Check the printed directory against the one
you kept. Use the reviewed First Worker 0.104.0. Do not install missing tools.
Keep `worker_install=app` for an app dependency. Change it to
`worker_install=pi` only for an explicitly reviewed `pi install --local` in
this trusted project. In `pi` mode, run from the folder containing `.pi/`.
Keep the same choice in each new shell.

```sh
worker_install=app &&
unset cli && pwd -P &&
manifest="$(node --no-global-search-paths -e '
  const pkg = "@primitivesystemsdev/first-worker"
  const install = process.argv[2]
  if (install !== "app" && install !== "pi") throw new Error("Set worker_install to app or pi.")
  const file = install === "pi"
    ? require("node:path").resolve(".pi/npm/node_modules", pkg, "package.json")
    : require.resolve(pkg + "/package.json")
  const { name, version } = require(file)
  const expected = process.argv[1]
  if (name !== pkg || version !== expected) {
    console.error(`This guide needs First Worker ${expected}. Found ${name}@${version} at ${file}.`)
    console.error(install === "pi"
      ? "Stop setup. Check pi list and use the guide for the installed version."
      : "Stop setup. Use list --json with the approved Intent CLI here. Choose a listed guide for the installed version.")
    process.exitCode = 1
  } else console.log(file)
' 0.104.0 "$worker_install")" &&
test -x "${manifest%/*}/examples/first-worker.mjs" &&
cli="${manifest%/*}/examples/first-worker.mjs"
```

## Start a fresh sample

Only on a confirmed first attempt, get permission to create `forecast-worker/`.

```sh
test ! -e forecast-worker && test ! -L forecast-worker && "${cli:?}" --init --forecast
```

Review `forecast.ts`, `package.json`, `sample.json` and `first-job/` inside
that folder. Expect seed 2026, stock 350 and 10000 trials. Leave the input
bytes unchanged. With approval, save once. Expect `demo-1` and `pending`.

```sh
(cd ./forecast-worker && node first-job/worker.mjs request demo-1 < sample.json)
```

## Finish that request

Only for `pending`, confirm no worker is active. Get permission to run
`forecast.ts` with your privileges. Expect `succeeded`. If either the save
or the worker loses its reply, go back to the read-only `confirm` check.

```sh
(cd ./forecast-worker && node first-job/worker.mjs work-checked demo-1 --timeout-ms 60000 < sample.json)
```

## Read the saved answer

```sh
(cd ./forecast-worker && node first-job/worker.mjs result-checked demo-1 < sample.json)
```

Expect `{"trials":10000,"stockouts":623,"totalShortfall":9774}`.
Demand exceeded 350 units in 6.23% of simulated months. The combined
shortfall was 9,774 units. Stop if any field differs.

## Stage and compare

[Locate the installed CLI](#locate-the-installed-cli) in this shell.
If staging or comparison may have started, skip to [check the copy](#check-the-copy).
Only for a new stage, get permission to write `forecast-worker/review/` once.
Never overwrite a partial stage.

```sh
(cd ./forecast-worker && test ! -e review && test ! -L review &&
  "${cli:?}" --stage-job demo-1 measure review < sample.json)
```

### Check the copy

Stay with `forecast-worker/first-job/` even if `./first-job/` also has a
`demo-1`. Use the original input. This read runs no staged code.

```sh
(cd ./forecast-worker && "${cli:?}" --check-stage demo-1 measure review < sample.json)
```

Require exit 0 and `Match. All 5 files`. On failure, preserve the copy and
stop. A match proves identical contents only. If asked whether the copy
matches, report the answer and stop here.

**Stop and review** all five files inside `forecast-worker/review/`.
Read `package.json`, the private `comparison.json` and all three files
in `jobs/`. Confirm `calculation.ts` matches the reviewed `forecast.ts`.
Ask separately before each comparison. It runs the staged copy locally
with your permissions and creates no new request.

```sh
(cd ./forecast-worker && "${cli:?}" --compare-job review < sample.json)
```

Require exit 0 and `{"mode":"local","matchesSavedResult":true,"job":"measure"}`.
Stop on any warning such as `hostedTrialIssue`, even with a local match.
A clean match means the input survived parsing and the serialized answer matched the saved
digest. Nothing was uploaded. This tests only the sample on this machine.

**Stop here.** For the user's own calculation, ask whether a single
import-free TypeScript function can use a small JSON snapshot with no
secrets, network, files or side effects. Live lookups need a different
design. For a later [bundle check](https://github.com/primitivesystemsdev/examples/blob/211f1fe287877d9e85f8ccaf41822f2eef92ef2a/examples/bring-a-job/README.md#check-the-npm-forecast),
keep the absolute path to `forecast-worker/`. Downloads, deployment and
paid runs each need separate approval.
