---
name: primitive-period-report
description: Use the installed First Worker package to move a slow TypeScript report on a fixed date range out of a Node request. Compare two months of approved orders offline, recover a lost reply and check the saved result.
license: MIT
---

# Compare approved orders across two months

Use this for fixed JSON input on one persistent private disk shared by the app
and worker. Keep quick calculations inline. If you already have a queue, use it.
For live orders, use your database and check who can read the report.

**Lost a reply?** Skip setup and submission. [Check the original](#check-the-original)
on the same machine and disk, even if you closed the terminal.

## Save once

Start in the trusted app directory with First Worker 0.102.0 installed,
even if npm hoisted it or pnpm linked it. Use Bash or Zsh
and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Review `orders.mts` and
`november.json` beside this installed guide. The sample counts approved orders
in whole cents. October and November each include the first day and exclude
the start of the next month.

Get permission to create a new private folder on that disk. Stop on any error.
Never replace an existing folder or install a missing tool to recover a request.

Keep `worker_install=app` for an app dependency. Change it to
`worker_install=pi` only for an explicitly reviewed `pi install --local` in
this trusted project. In `pi` mode, run from the folder containing `.pi/`.

```sh
worker_install=app &&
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
' 0.102.0 "$worker_install")" &&
cli="${manifest%/*}/examples/first-worker.mjs" &&
test -x "$cli" &&
skill="${manifest%/*}/skills/primitive-period-report" &&
test -f "$skill/orders.mts" && test -f "$skill/november.json" &&
mkdir -m 700 "${HOME:?}/november-orders" &&
cd "$HOME/november-orders" &&
cp "$skill/orders.mts" "$skill/november.json" . &&
"$cli" --init --from './orders.mts#compareOrders'
```

Review `first-job/`. Skip its generic demo. With approval, save the sample once.

```sh
cd "${HOME:?}/november-orders" &&
node first-job/worker.mjs request november < november.json
```

## Check the original

Use the original worker and input file, including its final newline.
This checks the saved request without running the calculation.

```sh
cd "${HOME:?}/november-orders" &&
node first-job/worker.mjs confirm november < november.json
```

Read the status even on exit code zero. For `succeeded`, go straight to the
result. For `conflict`, a missing receipt or an error, stop and check the
folder and original bytes. Never resubmit to check acceptance.

Only for `pending`, make sure no worker is processing it and get approval to run
this calculation. If interrupted, wait for the process to stop and confirm again.

```sh
cd "${HOME:?}/november-orders" &&
node first-job/worker.mjs work-checked november < november.json
```

Once `succeeded`, read the saved result.

```sh
cd "${HOME:?}/november-orders" &&
node first-job/worker.mjs result-checked november < november.json
```

Expect `{"cents":1250,"previousCents":1000,"changeCents":250}`. The unapproved
November order and the December 1 order contribute nothing.

For your own report, use a new directory, export, input file and ID. Compare
the saved answer with your inline calculation before changing the request.
