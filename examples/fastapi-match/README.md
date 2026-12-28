# Check a TypeScript port against your first FastAPI worker

Replay the Full Stack FastAPI Template’s completed March example in
TypeScript or [start a new local demo](#save-work-replay). The [script](compare.py)
uses the same Python calculation revision for both. The [March check](#already-have-the-125-cent-march-receipt)
also works from a small ZIP. For the checkout commands, start at the
examples repository root. Use Bash or Zsh and stop on any error.

For the local check you need macOS or Linux, Python 3.11+ with SQLite,
and Node 24.24+ on 24.x or 26.15.1+ on 26.x. You can run it offline
without installing packages or creating an account.

Using the SQLite report worker pack? [Check your saved November report
or time a 100-invoice match](WORKER.md) from the checkout.

## Download the March example

Download [`fastapi-match.zip`](https://github.com/primitivesystemsdev/examples/releases/download/fastapi-march-f2190ad4/fastapi-match.zip)
into a new private folder outside your app. Open a terminal there and
check the download before extracting it.

```sh
printf '%s  %s\n' e7a91c3e15661e1948307aeb99d616e6d526bef92afdf9bae853c31799970921 fastapi-match.zip |
  shasum -a 256 -c - &&
  python3 -ISB -m zipfile -e fastapi-match.zip .
```

Open `fastapi-match/README.md` in the extracted folder. **Try March
without an account** runs a new local job. **Check a saved receipt**
uses the file you already have. Keep that file private.
`gh fastapi-worker compare` runs a separate demo.

Already have the checkout? [Try March without an account](#try-march-without-an-account)
or check the file below.

## Already have the 125-cent March receipt?

Using the FastAPI starter? [Save the completed March receipt](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/3646f7a892179470db00db6da1d6851201538e70/README.md#compare-the-completed-march-match) from the original queue. The terminal summary leaves out the revision and input digest.

For the [template example](../../python/postgres_reports/full_stack/README.md#approve-a-payment-and-check-the-result),
check the original account and database first. The receipt identifies neither.
Save only the completed JSON body from `GET /api/v1/reports/march` (HTTP 200)
to a private file. Keep headers, keys and customer data out. Use the synthetic
50- and 75-cent invoices only.

[Use the ZIP](#download-the-march-example) or run these commands from the examples checkout.

```sh
umask 077
bring="$PWD/examples/bring-a-job"
receipt='/absolute/path/to/march.json'
scratch=$(mktemp -d "$HOME/fastapi-match.XXXXXXXX") &&
stage="$scratch/stage" &&
python3 -ISB examples/fastapi-match/compare.py march "$stage" < "$receipt" &&
cat "$stage/jobs/"*
```

The script checks the request ID, calculation revision, input digest and
result before staging the known sample. It never opens a queue or sends a
request. If the receipt is pending or different, return to the original
app and check it there. Never submit again to make a comparison.

Review the three job files, then [replay the saved answer](#replay-the-saved-answer).

## Try March without an account

Only for a new local exercise. If you have a receipt, use the saved file
instead. This demo uses the same Python worker with a fresh SQLite queue.
It does not contact your app or check anyone’s account.

From the folder containing `examples/`, review the files, then run this
block in Bash or Zsh. Stop on error. Keep the printed directory.

```sh
(
  umask 077
  scratch=$(mktemp -d "$HOME/fastapi-march.XXXXXXXX") &&
  printf 'Private demo in %s\n' "$scratch" &&
  python3 -ISB examples/fastapi-match/compare.py try-march "$scratch" &&
  stage="$scratch/stage" &&
  python3 -ISB examples/fastapi-match/compare.py march "$stage" < "$scratch/fastapi-match/march.json" &&
  node examples/bring-a-job/replay.mjs "$stage" < "$stage/input.json"
)
```

The worker saves two invoices for 50 and 75 cents and matches the
125-cent payment. Python reads the saved receipt in a fresh process.
Expect `"minimumInvoices":2` and then `"matchesSavedResult":true`.
To compare again, use the same `fastapi-match/march.json` with the
saved receipt instructions. Keep this demo separate from app downloads.

## Save, work, replay

For a fresh comparison, use a new private directory. This runs a different
payment through the [local queue](../../python/first_worker/app_jobs/jobs.py).

```sh
umask 077
bring="$PWD/examples/bring-a-job"
scratch=$(mktemp -d "$HOME/fastapi-match.XXXXXXXX") &&
stage="$scratch/stage" &&
python3 -ISB examples/fastapi-match/compare.py save "$scratch"
```

Expect `"state":"pending"`. The request is now in a new SQLite file under
`$scratch/fastapi-match`. A second process picks it up.

```sh
python3 -ISB examples/fastapi-match/compare.py work "$scratch" "$stage" &&
cat "$stage/jobs/"*
```

Expect `"state":"succeeded"` and `"result":{"minimumInvoices":2}`.
Review the three job files.

## Replay the saved answer

Use the stage from the path you chose above.

```sh
node "$bring/replay.mjs" "$stage" < "$stage/input.json"
```

Expect `"matchesSavedResult":true`. Both examples return two invoices,
so the answer alone cannot identify the batch. March uses 125 cents.
The fresh demo uses 12000 cents and invoices of 6000, 2500, 9000, 6000
and 3500. The two equal invoices cover it.
Counting 6000 just once means using 6000, 2500 and 3500 instead. Test more
than one batch before relying on a port of your own.

## Retry safely

For `march`, keep the original receipt and use a new private directory.

If `work` loses its reply, set `stage="$scratch/retry"` and run it again.
It accepts the finished request and leaves the saved result alone.
If `save` loses its reply, go on to `work`, which checks the record first.
If either step reports an unexpected queue, start over with a new `scratch`.

Run the local checks separately.

```sh
python3 -ISB examples/fastapi-match/test_compare.py
```

## If you need hosting

For a batch this small, keep it local. If a larger job needs to finish while
your machine is offline, check the TypeScript bundle and the maximum credit
for one run before deciding where to host it.

Switch to Node 24.24+ on 24.x and npm 11 for this step. Keep `scratch`,
`stage` and `bring` from this example. Follow only
[Preview the bundle](../django-match/README.md#preview-the-bundle).
The Django example shares the same three job files. Skip its queue setup.
You’ll need the verified Primitive CLI 0.2.0 and a builder download.
The preview runs locally.

For a limit of one US cent, check the two files you just saved.

```sh
node "$bring/check-preview.mjs" "$stage" "$scratch/validate.json" "$scratch/preview.json" --max-credit-micro-usd 10000
```

For this batch the CLI estimated up to 9,000 microdollars ($0.009) in
reserved credit for one run. Your final charge can differ. Use the estimate
from your own files. Stop if the comparison fails or the estimate exceeds
your limit.

If you decide to [run it on Primitive](../django-match/README.md#optional-separate-hosted-run),
you’ll need a project, credit and separate approval to spend it. Only the
TypeScript job runs there. Keep the hosted request separate from the original receipt.
A local match grants no permission to upload or spend credit.
