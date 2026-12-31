# Generate an Orval client for an invoice worker

A lost reply leaves you unsure which amounts were saved. Use an
[Orval fetch client](https://orval.dev/docs/guides/fetch/) to check the
original invoice without resubmitting it. A GET by ID alone can return
an older invoice.

## Try it locally

No checkout? Use the [package contract](#without-a-checkout) instead.

Start at the repository root in Bash or Zsh on macOS or Linux. Use Node 24.24.0+
on 24.x or 26.15.1+ on 26.x and npm 11. Review the [config](orval.config.mjs)
and [demo](orval-demo.mts) first. Use this checkout for both the contract
and the [worker CLI](../first-worker.mjs). The demo generates a fresh invoice
worker with `work-checked`. An older 0.12.0 worker supports confirmation
but lacks this command.

These commands download the client tools into a fresh directory with install
scripts disabled, then run Orval and TypeScript there.

```sh
repo="$PWD" &&
  demo=$(mktemp -d "${TMPDIR:-/tmp}/orval-invoice.XXXXXXXX") &&
  cp examples/invoice-openapi/{openapi.json,orval.config.mjs,orval-demo.mts} "$demo/" &&
  cd "$demo" &&
  printf '%s\n' '{"private":true,"type":"module"}' > package.json &&
  npm install --workspaces=false --ignore-scripts --no-audit --no-fund --save-exact \
    orval@8.55.0 typescript@7.1.2 @types/node@24.19.5 &&
  ./node_modules/.bin/orval --config ./orval.config.mjs &&
  ./node_modules/.bin/tsc --noEmit --strict --target es2023 --module nodenext \
    --types node --allowImportingTsExtensions orval-demo.mts
```

Stop on error. Review the generated `invoice.ts`. In the same shell and
directory, run the demo. It creates a fresh temporary queue each time and
removes it on exit.

```sh
node orval-demo.mts "$repo"
```

Expect `Lost reply recovered. Conflict stopped before GET. Alice 250 cents, Bob 7 cents. Carol still pending.`

Carol saves `november` first. Alice saves the same ID and amounts under her
own account, then loses the 202 reply. Reordered amounts and a different
account both stop before GET. A fresh client confirms Alice's invoice
without submitting again. Bob later saves his own seven-cent invoice.
The clients call the local handler directly. No server or account is needed.

Only a confirmed pending invoice goes to the worker process. The demo
uses the [handler's queue key](../invoice-job/route.mjs) and the same
ordered amounts with `work-checked`. Plain `work-next` would finish Carol's
invoice first. Her request stays pending until the demo deletes its queue.

The demo also changes one of Carol's confirmations to `succeeded` while GET
still says `pending`. It checks that recovery stops after those two requests
and that her job was not picked up.

## Without a checkout

First Worker 0.61.6 writes the [OpenAPI contract](openapi.json) next to the
invoice handler. Use the shell, Node and npm versions above in a trusted
parent folder. Stop on any error.

```sh
demo=$(mktemp -d "${TMPDIR:-/tmp}/orval-invoice.XXXXXXXX") &&
  cd "$demo" &&
  printf '%s\n' '{"private":true,"type":"module"}' > package.json &&
  npm install --workspaces=false --ignore-scripts --no-audit --no-fund --save-exact \
    @primitivesystemsdev/first-worker@0.61.6 orval@8.55.0 typescript@7.1.2 @types/node@24.19.5 &&
  ./node_modules/.bin/primitive-first-worker --init --example &&
  cp invoice-worker/openapi.json . && pwd
```

Save the raw [config](orval.config.mjs) and [demo](orval-demo.mts) in the
printed directory, keeping their names. Review both, then run the following
commands in the same shell.

```sh
./node_modules/.bin/orval --config ./orval.config.mjs &&
  ./node_modules/.bin/tsc --noEmit --strict --target es2023 --module nodenext \
    --types node --allowImportingTsExtensions orval-demo.mts &&
  node orval-demo.mts --local
```

Expect the same output. `--local` checks the contract before saving a job and
uses only the installed CLI. Both modes create a fresh temporary queue and
remove it on exit. The first `invoice-worker/` supplied the contract and
has no saved jobs.

Want to check the response before displaying the total? [Generate the Zod
schemas from this same contract](ORVAL-ZOD.md#without-a-checkout).

## In your app

Use `saveAndRead` when you intend to create a job. Keep the account, ID
and ordered amounts. A save can return 202 even after the worker finishes.

If the save reply is lost or returns 503, call `confirmAndRead` with that
original input under the same account. It checks the 200 response,
`Location` and `statusUrl`. A pending job needs no immediate GET. If it
succeeded, GET retrieves the result.

Stop on 409. A confirmation 503, missing route or unexpected reply leaves
the save unconfirmed. Check the original account and queue. Repeating the
submission could create a job.

If confirmation says `succeeded` but GET says `pending`, `confirmAndRead`
throws after that one GET. Don't start a worker, resubmit or retry
automatically. Keep the original account, ID and ordered amounts. Check that
the API and worker use the same original queue, then call `confirmAndRead`
again by hand. Use the result if it returns `succeeded`. If it throws or
returns `pending`, keep pickup stopped and investigate the queue. A later
`pending` doesn't cancel the earlier success.

After a pending confirmation, poll with `getInvoice`. A 202 means pending,
a 200 carries the result and a 503 leaves it unknown. Wait between checks
and set a deadline.

Run pickup only on the worker host. After an interruption, check the
original queue with `confirmAndRead` first. Rerunning the demo starts a new
queue. Derive the owner from the authenticated session on every request.
Keep the app and worker on the same persistent disk. See the
[contract limits](README.md#use-the-contract) before accepting real input.
TypeScript alone cannot enforce them.
