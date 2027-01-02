# Run your first Node.js background job

**Already saved a job or lost the reply?** Skip setup and don’t send it again. For this example, go to **Check and finish**. For a different job, [check the original request](https://primitivesystemsdev.github.io/examples/agent/recover.md).

## Create the example

Use macOS or Linux, Bash or Zsh, npm 11 and Node 24.24+ (24.x) or 26.15.1+ (26.x). Use a private, persistent local disk with hard links. Stop on any error.

```sh
mkdir -m 700 fee-job && cd fee-job && pwd -P
```

Keep the printed path. Create three files.

```sh
cat > fees.mjs <<'EOF'
export function feeReport({ thresholdCents, feeCents, orders }) {
  const charged = orders.filter(({ cents }) => cents > thresholdCents);
  return { chargedOrders: charged.length, totalFeeCents: charged.length * feeCents };
}
EOF
cat > sample.json <<'EOF'
{"thresholdCents":10000,"feeCents":250,"orders":[{"id":"A","cents":9999},{"id":"B","cents":10000},{"id":"C","cents":10001},{"id":"D","cents":25000}]}
EOF
cat > expected.json <<'EOF'
{"chargedOrders":2,"totalFeeCents":500}
EOF
```

By hand, only C and D exceed 10000. Two fees of 250 make 500 cents.

## Review, then test

Get approval to download and run First Worker. This check reads `fees.mjs` without running it. Expect `"mode":"review"`.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.96.0 --try-function './fees.mjs#feeReport' < sample.json
```

Read `fees.mjs`. If you trust it, run it with your permissions. Keep the calculation free of side effects. It can repeat after an interruption.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.96.0 --try-function './fees.mjs#feeReport' --run-trusted --timing --expect-file expected.json < sample.json
```

Continue only if you see `"resultMatches":true`. This test keeps no job.

## Save once

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.96.0 --init --from './fees.mjs#feeReport'
```

Leave `fees.mjs` and `sample.json` unchanged. Save the job once.

```sh
node first-job/worker.mjs request fees-1 < sample.json
```

Expect `"status":"pending"`. Close the terminal.

## Check and finish

In a new terminal, substitute the saved path. Check the same disk, job ID and original input bytes including the newline.

```sh
cd '/saved/path/fee-job' &&
node first-job/worker.mjs confirm fees-1 < sample.json
```

**Stop on a missing or wrong ID, `conflict` (even at exit 0), error or uncertain restore.**

Only for `pending`, with approval and no other worker, run once.

```sh
node first-job/worker.mjs work-checked fees-1 < sample.json
```

Repeat `confirm` separately, even if the reply was lost. Stop if still `pending`. Once `succeeded`, read the result.

```sh
node first-job/worker.mjs result-checked fees-1 < sample.json
```

Expect the JSON in `expected.json`. You're done.
