# Run a packing planner after a Turborepo task exits

Five orders take 8, 7, 6, 5 and 4 minutes to pack. Can two identical
stations finish in 15 minutes? Save the inputs, close the submitting
terminal and let a separate Node process work out the split. The saved
answer stays on the same private disk.

**Already tried to save?** Skip setup. [Check the original request](#check-the-original-request)
in the existing project, even if the save command printed nothing.

## Create a workspace

Use macOS or Linux with Bash or Zsh, npm 11 and Node 24.24+ on 24.x or
26.15.1+ on 26.x. Start outside an existing workspace. The command runs
[create-turbo](https://turborepo.dev/docs/reference/create-turbo#use-a-community-example)
and downloads this example into a new folder. It skips Git initialization
and dependency installation. Skip the suggested Turbo login too.

```sh
npx --ignore-scripts create-turbo@2.11.19 packing-demo \
  --example https://github.com/primitivesystemsdev/examples/tree/main/turborepo \
  --package-manager npm --skip-install --no-git &&
  cd packing-demo
```

Review the two package manifests and [the calculation](apps/dispatch/plan.mts).
From the new workspace root, install the development tools and run the
offline tests. The tests run Primitive First Worker 0.87.0 in a temporary
folder. The last command creates `apps/dispatch/first-job/`. Stop if
that directory already exists.

```sh
npm install --include=dev --include=optional --ignore-scripts --no-audit --no-fund &&
  npm test &&
  npm run setup
```

Skip the generated `demo-1` walkthrough. Review the generated worker and
check that `first-job/job.json` inside `apps/dispatch` selects
`./plan.mts#splitOrders`. The worker runs with your local permissions.

## Save once and lose the reply

Check `pwd -P` so you can return to this workspace. The redirect discards
the reply on purpose. The save process exits without running the planner.
Turbo may warn that `no caches are enabled`. Each check needs to read
the current queue, so leave caching off for these tasks.

```sh
npm run save > /dev/null
```

## Check the original request

In a new terminal at the same workspace root, run the following command.
It checks the original ID, input bytes and saved job definition.

```sh
npm run status
```

- **`shift-1 pending`** means the request was saved. If no other worker is
  active, run `npm run work` once and wait for it to exit.
- **`shift-1 succeeded`** means the assignment is ready. Skip the worker.
- On any error, stop. Check the original folder, `orders.json`, code and
  SQLite files. Never rerun setup or submit again to discover what happened.

Run the same status task again. Expect `shift-1 succeeded` before reading.

```sh
npm run status
npm run result
```

The first station gets orders 1 and 2. The second gets 3, 4 and 5.
Both take 15 minutes. Run `npm run result` again to read the same plan.

## Why these tasks skip the cache

The input and code stayed the same between status checks. The SQLite
queue changed. [turbo.json](turbo.json) turns off caching for all three
tasks and gives them no dependencies. Reading status cannot trigger a
save or start a worker. [The task wrapper](apps/dispatch/job.mjs) prints
only the sample ID and state on success. The result goes straight to your
terminal through npm, outside Turbo.

Five orders are small enough to plan inline. Use this pattern for a
repeatable calculation that should survive the caller leaving. Keep
`apps/dispatch/first-job/` on one persistent local disk. This single-job
demo uses tracked synthetic input. Keep customer data out of the project.
