# Will a worker return the same shipping quote?

Four items weigh 400, 200, 400 and 200 grams, in that order. A 600 g box
costs 89 cents. A 1,000 g box costs 150 cents. Filling a large box first
leaves one item for a small box and costs 239 cents. Two small boxes cost
**178 cents**.

The [quote function](quote.mts) keeps items in order. It tries each box
size as the last box for every prefix of the order. It breaks ties by
choosing fewer boxes, then the earliest previous cut. In the [expected answer](expected.json), `[2,4]` means close a box after item 2 and another
after item 4.

## Check a known answer

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x with npm 11 on macOS or Linux.
For a new trial, copy [quote.mts](quote.mts), [order.json](order.json)
and [expected.json](expected.json) to a new private directory and open a
terminal there. If you already saved a request, [check it first](#check-the-original-quote).

With approval to download First Worker, check the entry and input.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.96.0 \
  --try-function './quote.mts#quote' < order.json
```

Expect `"mode":"review"`. Keep `entrySha256`. This step hashes the file
without loading the function. Review it yourself. The next step runs
trusted code with your local permissions in a temporary queue. Use
synthetic data only.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.96.0 \
  --try-function './quote.mts#quote' --run-trusted --timing \
  --expect-file expected.json < order.json
```

Check for `"resultMatches":true`, `"resultBytes":31` and a measured
`calculationMs`. The CLI omits the quote itself. Changing the expected
price by one cent in a separate fixture makes the command exit 1 with
empty stdout. Stop and compare the numbers locally on a mismatch.
This trial discards its queue and can’t recover a saved request.

Four items are cheap to price inline. Before adding a worker, check
[representative timings](../first-worker-package/README.md#can-two-customers-run-this-report-at-once)
and decide whether the job must finish if the customer closes the tab.
Keep an existing queue if it already meets those needs.

**Will the next order fit?** [Check the same staged job with two known answers](../staged-cases/README.md).
One extra item can push an order past the staged list limit, even if the
calculation could handle it locally.

## Finish a quote after a restart

To try the handoff, use the same directory on a private persistent
local disk with hard links. Only for a new job, with permission to
create files, run

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.96.0 \
  --init --from './quote.mts#quote'
```

Review the generated worker. Check that `first-job/job.json` has the
same `sha256` as the entry you reviewed and the same export. Stop if
either changed. Skip the demo commands. Save the order once.

```sh
node first-job/worker.mjs request parcel-4 --input-file order.json
```

Close the terminal, even if you missed the reply.

## Check the original quote

Return to the same directory with the same worker, SQLite file and
exact order bytes. Check the receipt before doing more work.

```sh
node first-job/worker.mjs confirm parcel-4 --input-file order.json
```

Read the JSON status. A conflict can exit zero. Stop on errors,
conflicts or an uncertain outcome. If it says `succeeded`, skip pickup.
Only for `pending` with no active worker, run

```sh
node first-job/worker.mjs work-checked parcel-4 --input-file order.json
```

After success, read the quote as often as needed.

```sh
node first-job/worker.mjs result-checked parcel-4 --input-file order.json
```

Expect `{"totalCents":178,"ends":[2,4]}`. A production route should
check access before saving or returning a quote and preserve the
original rates with the request. [See the Node route](../first-worker-package/README.md#return-202-for-your-own-function).

To check ties, bad inputs and a 20,000-item order from a reviewed checkout,
run `node --test examples/shipping-quote/quote.test.mjs` at the repository root.
