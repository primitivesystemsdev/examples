# Can a Piscina job survive a process restart?

A conveyor feeds [ten parcels](sample.json) into boxes. When the next parcel won't fit,
the packer seals the current box and opens another. How often will the
packer need more than five boxes if the parcels arrive in a random order?

[The report](report.mjs) tries all 3,628,800 orders. Each Piscina task
takes a different first parcel. At most two threads work at once, and the
pool closes before the function returns. For a small one-off calculation,
you can just call `packingReport` and await it.

If the caller needs to exit, save the request first. Primitive Systems
First Worker keeps the input and final result in SQLite on one machine.
Piscina's task queue lives in memory. If the process dies halfway through,
a fresh pickup can repeat the whole calculation. No partial counts survive.

**Already tried to save this report?** [Check the original copy](#check-after-either-reply-goes-missing)
before setup or another pickup.

## Set up a private copy

Use macOS or Linux, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x.
Start in `examples/piscina-report` in this checkout. Review the code
before running it. The following commands download two packages and
create a directory on your local disk. Stop on any error.

```sh
recipe=$(pwd -P) &&
mkdir -m 700 "$HOME/piscina-packing" &&
cd "$HOME/piscina-packing" &&
cp "$recipe/report.mjs" "$recipe/sample.json" "$recipe/check.mjs" "$recipe/preview.mjs" . &&
printf '%s\n' '{"private":true}' > package.json &&
npm install --workspaces=false --ignore-scripts --omit=optional --no-audit --no-fund --save-exact piscina@5.1.1 @primitivesystemsdev/first-worker@0.86.0
```

Keep the folder, dependencies, worker and exact input unchanged.
The worker checks the entry file's digest. Dependencies have to stay
fixed separately. The example caps the input at eleven parcels because
each added parcel multiplies the number of orders to try.

## Try just the thread pool

```sh
node preview.mjs
```

Expect `{"orders":3628800,"overLimit":3168000}`. This call keeps the
process open and prints the answer once. It creates no queue or database.
If you can wait for the answer and start over after a restart, stop here.

## Save one report and leave

```sh
./node_modules/.bin/primitive-first-worker --init --from './report.mjs#packingReport' &&
node first-job/worker.mjs check-module
```

After `loaded`, save the request once. Ignore the separate `demo-1`
commands printed by setup.

```sh
node first-job/worker.mjs request packing-1 --input-file sample.json
```

Expect `pending`. Close the terminal. The report can wait until you
start a worker.

## Check after either reply goes missing

In a new terminal, check the original ID and input before doing any work.

```sh
cd "$HOME/piscina-packing" &&
node first-job/worker.mjs confirm packing-1 --input-file sample.json
```

- For `succeeded`, go straight to the saved result.
- For `pending`, make sure no other pickup is still running before you
  proceed. An active calculation also shows up as pending.
- For `conflict` (even with exit code 0), an error or no status, stop.
  Check the directory, worker, ID and original input bytes.

Only for an approved pending report with no active pickup, run this once.

```sh
node first-job/worker.mjs work-checked packing-1 --timeout-ms 120000 --input-file sample.json
```

After a timeout, error or lost reply, repeat `confirm`. A result may
already be saved. Keep the calculation free of external effects so it
can run again safely.

## Read the saved result

After `succeeded`, read the answer from any new terminal on the same machine.

```sh
cd "$HOME/piscina-packing" &&
node first-job/worker.mjs result-checked packing-1 --input-file sample.json
```

Expect `{"orders":3628800,"overLimit":3168000}`. Five boxes work only
when each holds a six and a four. The five sixes can appear in any order,
as can the five fours. Each pair can face either way. That leaves
`5! × 5! × 2⁵ = 460,800` orders that fit.

## Verify both lost replies

From the private copy, run `node check.mjs`. It creates a temporary queue
and discards the replies from the save and pickup processes. It also
checks that changing one newline causes a conflict. To test the checkout
instead, pass the absolute path to its `examples/first-worker.mjs` as the
argument to `node check.mjs`.
