# Compare a Django invoice match before hosting it

Start with the [completed local Django task](../../python/django_invoice/README.md#try-the-handoff).
Keep the queue from the manual steps. The automated check deletes its copy.
The 125-cent sample is small enough to run inline. If a larger calculation
must finish while your machine is offline, check a TypeScript port first.
The hosted worker runs TypeScript. Your Python queue and admin permissions
stay on your machine.

## Reuse the saved answer

Use the original private demo queue only. Direct file access bypasses
Django permissions. From the examples repository root with Django 6.1.4
in your Python 3.12–3.14 virtual environment and Node 24.24+ on 24.x,
set `queue` to the absolute file path you saved. A queue created with the
Django ZIP works too. These steps need no account or network.

```sh
umask 077
bring="$PWD/examples/bring-a-job"
scratch=$(mktemp -d "$HOME/payment-match.XXXXXXXX") &&
stage="$scratch/stage" &&
python -IB examples/django-match/stage.py "$queue" "$stage" &&
cat "$stage/jobs/"* &&
printf '\nKeep this private stage path: %s\n' "$stage"
```

[The script](stage.py) checks the saved batch and revision through Django
with new submissions disabled. It accepts only the completed `march-close`
sample and saves its input, result and comparison in the new directory.
Review all three job files before running them locally.

```sh
node --test examples/django-match/payment-match.test.mjs &&
node "$bring/replay.mjs" "$stage" < "$stage/input.json"
```

Expect `"matchesSavedResult":true` for `{"minimumInvoices":2}`.
Each invoice can count once. Two 50-cent invoices can cover 100 cents,
but a single 50-cent invoice gives `{"minimumInvoices":null}` for that payment.
The port accepts 1–100 invoices and whole amounts from 1 to 250,000 cents.

### What happens if a reply gets lost?

On macOS or Linux, use the saved files to simulate two hosted submissions
in separate temporary ledgers. This runs offline without an account, SDK
download or credit.

```sh
(unset JOBS_API_KEY && node "${bring:?}/check-answer.mjs" "${stage:?}" \
  "$stage/input.json" --rehearse < "$stage/result.json")
```

Expect `"simulationOnly":true` and one simulated run per case. A saved
receipt reopens as `unverified` until the result is checked. A lost reply
reopens as `unknown`. Never submit again to recover a missing receipt.

## Preview the bundle

With approval to download the builder, follow the [CLI prerequisites](../bring-a-job/README.md#check-the-bundle).
Use a clean shell without service credentials. Set `cli` to the absolute
path of the verified 0.2.0 executable and keep the variables above.

```sh
npm install --prefix "$stage" --workspaces=false --ignore-scripts --include=optional --no-save --package-lock=false esbuild@0.28.2 &&
(cd "$stage" && "$cli" validate jobs/payment-match.ts --json > "$scratch/validate.json") &&
(cd "$stage" && "$cli" deploy --dry-run jobs/payment-match.ts --json > "$scratch/preview.json") &&
node "$bring/check-preview.mjs" "$stage" "$scratch/validate.json" "$scratch/preview.json"
```

Stop here for the comparison. Neither preview uploads code. Discard the
offline plan IDs.

## Optional separate hosted run

Get separate approval to deploy and to spend credit. Choose one path.

**For one operator on private persistent disk**, keep `scratch`, `stage`
and `cli`. In Bash or Zsh, [use the invoice files in a terminal](../fastapi-match/README.md#use-the-invoice-files-in-a-terminal).
For Django’s `march-close`, change `invoice=measure` to `invoice=march` in
that block. The checker compares the 125-cent sample and job files without
opening the Python queue. Skip the server steps.

**For an app server**, follow only steps 1 and 2 of
[Connect the app](../bring-a-job/README.md#connect-the-app)
with `jobs/payment-match.ts`, 30 seconds and one attempt. Stop if the name
is taken. Use a new server-owned request ID and a separate hosted ledger.
Authorize the owner before every call.

After deployment, use the [server receipt helper](../bring-a-job/README.md#did-the-deployed-calculation-match)
with the reviewed target, digest and name `payment-match`. Replace the
`trial.prepare` line in that example with this block. Set `stage` on the
server to the exact absolute directory you replayed. A FastAPI retry can
use `$scratch/retry`. Never take the path from a client.

```js
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"

const originalBytes = readFileSync(join(stage, "input.json"))
const savedResult = JSON.parse(readFileSync(join(stage, "result.json")))
const comparison = JSON.parse(readFileSync(join(stage, "comparison.json")))
const preview = JSON.parse(readFileSync(join(dirname(stage), "preview.json")))
const sample = { comparison, preview, originalBytes, savedResult }
const review = await trial.prepare(sample)
```

If you lost the preparation reply **before approval**, replace the last
line with `const review = await trial.recover(sample)` on the same request.
Only submit after approval of `review.reviewSha256`. A version change can
still cost credit. After a possible submission, use only
`await trial.check(readKey, savedResult)` on the same request. Investigate
`unknown` without resubmitting. Only `matched` confirms the hosted answer.
