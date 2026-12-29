# Estimate a month of background jobs from one finished report

If a report cost $0.006 once, 300 runs at that rate would cost $1.80.
Four queued or running jobs with an approved maximum of $0.018 each
could hold up to $0.072 at once. Keep that reservation separate from
the monthly charge. Each hold ends when that run settles.

[Open the calculator in your browser](https://primitivesystemsdev.github.io/examples/cost/).
Leave the sample `verifiedCostMicroUsd` at 6000 and `maxCreditMicroUsd`
at 18000, then change **Most holds at once** from 4 to 1. The maximum held
drops from $0.072 to $0.018. The estimated monthly charge stays at $1.80.

## Use your own numbers

1. [Read the original records](../../examples/bring-a-job/TERMINAL.md#read-the-original-records)
   for a matched development run. Keep the receipt and keys private.
   Don't launch a new job to find the price.
2. Enter `verifiedCostMicroUsd` and `maxCreditMicroUsd` from that run
   and its one-attempt review. Use whole micro-USD. One dollar is 1,000,000.
3. Set the monthly run count. Then change just the number of overlapping
   holds. The estimated charge stays the same. Check the
   [time your queue needs](../../docs/mcp.md#can-300-exports-finish-overnight)
   separately.

The sample assumes every run costs the same. Try a slower run too.
The page can't check your receipt or balance, verify a provider quote
or cap spending. It reads the four fields without sending or saving them.

## Run offline

From a checkout on macOS or Linux, use Node 24.24+ on 24.x or 26.15.1+
on 26.x. Build the page without downloading dependencies.

```sh
page=$(mktemp -d) &&
node worker-pilot/cost/build.mjs > "$page/index.html" &&
printf '%s\n' "$page/index.html"
```

Open the file it prints. The calculator works without a server.
The links to guides, pricing and source code need a connection.

[Use the same calculation from Node](../../docs/compare.md#compare-a-month-of-charges-with-overlapping-holds)
or run the checks with
`node --test examples/compare-cost.test.mjs worker-pilot/cost/amounts.test.mjs`.
