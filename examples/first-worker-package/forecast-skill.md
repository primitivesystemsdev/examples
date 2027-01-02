---
name: primitive-local-forecast
description: Use the installed First Worker package to try a Node background job on one persistent disk. Call a local Fetch handler, check a lost 202 reply with GET and finish the exact synthetic forecast after a restart.
license: MIT
---

# Recover a saved forecast

Keep quick work inline and use an existing queue if there is one. For a first
worker, the app and worker need the same persistent local disk. A disposable
serverless filesystem can lose jobs. This demo uses a synthetic account and a
Fetch handler. It opens no port and needs no network or credentials.

**Lost a reply?** Skip setup and POST. From the original app directory
use the GET below. Already inside the original trusted `forecast-worker/`?
Run `node route-demo.mjs read` there instead. Never resubmit to check a save.

## Start once

Use Bash or Zsh, Node 24.24+ on 24.x or 26.15.1+ on 26.x, and the same
app directory for every block, even if npm hoisted the package or pnpm linked it.
Review First Worker 0.104.0 and get permission
to write in this private project. Stop on any error. Do not install missing
tools or replace a worker.

For an app dependency, keep `worker_install=app`. If this skill came from
`pi install --local`, run from the trusted project containing `.pi/` and
change the first line to `worker_install=pi &&`. That uses only the reviewed
copy in `.pi/npm/node_modules/`. Stop if unsure which copy you reviewed.

```sh
worker_install=app &&
pwd -P &&
test ! -e forecast-worker && test ! -L forecast-worker &&
manifest="$(node --no-global-search-paths -e '
  const pkg = "@primitivesystemsdev/first-worker"
  const install = process.argv[2]
  if (install !== "app" && install !== "pi") throw new Error("Choose app or pi.")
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
cli="${manifest%/*}/examples/first-worker.mjs" &&
test -x "$cli" &&
"$cli" --init --forecast
```

Keep that project path. Skip the separate `demo-1` exercise. Review
`forecast.ts`, `sample.json`, `route-demo.mjs` and `first-job/` inside
`forecast-worker/` before running code with your permissions. Keep this
directory out of Git. With approval, save the sample once.

```sh
(cd ./forecast-worker && node route-demo.mjs save)
```

## Check with GET

After the POST exits, even if you missed its response, check the status.

```sh
(cd ./forecast-worker && node route-demo.mjs read)
```

For `200 succeeded`, return the result and stop. For `409 conflict`, `503 unknown`
or any other error, stop and preserve the directory and original input bytes.
Only for `202 pending`, with permission to run the calculation and no other
worker processing it, finish this exact request.

```sh
(cd ./forecast-worker &&
  node first-job/worker.mjs work-checked route-demo-1 --timeout-ms 60000 < sample.json &&
  node route-demo.mjs read)
```

Expect 623 stockouts in 10,000 trials. A timeout can race with saving the
result. Wait for the old process to stop and check with GET before deciding
whether pickup is still needed.

For a real app, keep the demo account out of the server. Use the generated
`first-job/README.md` to connect `createJobHandler`. Recheck session, owner
and approved revision on every lookup. Verify CSRF for saves. Supply a unique
server-assigned key and the exact approved bytes from your store. Only expose
validated result fields that the reader can see.
