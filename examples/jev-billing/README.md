# Did the charge settle twice?

[Jev’s offline routing example](https://github.com/agencyenterprise/jev-recipes/blob/fdaa8d5dd47c9dfd237a399c7993085253169ed1/recipes/route/README.md) sends a duplicate-charge question to billing. The next question is harder. Did the customer overpay? Use a local TypeScript worker to tell a repeated event from two separate charges. Close the terminal after saving the request, then finish it in a new one.

Already tried to save this ticket? [Check the original first](#resume-ticket-1). Keep its directory, ID and exact invoice bytes.

## Start one local check

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and Bash or Zsh. From the root of a trusted checkout, review [the handoff](handoff.mjs), [the calculation](check.mts) and [the sample](invoice.json). Only use this synthetic invoice. The two npm commands can download and run packages. No model call, sign-in, customer contact or payment is involved.

Run the local checks, then make a new private directory on persistent storage. Keep the path printed by `pwd`.

```sh
umask 077
node --test examples/jev-billing/check.test.mjs &&
app=$(mktemp -d "$HOME/jev-billing.XXXXXXXX") &&
cp examples/jev-billing/{check.mts,handoff.mjs,invoice.json} "$app/" &&
cd "$app" &&
pwd
```

Stop on any error. With permission, run Jev’s own offline route demo once in this directory. Jev uses a [hand-written response](https://github.com/agencyenterprise/jev-recipes/blob/fdaa8d5dd47c9dfd237a399c7993085253169ed1/recipes/route/demo.json) for this routing decision. The demo does not measure model accuracy.

```sh
npx --workspaces=false --ignore-scripts --yes jev-recipes@0.10.0 demo route > decision.json &&
node handoff.mjs
```

Continue only if you see `Ready for billing`. The demo must return `ready` with route `billing`. A suggestion under review, a different team or a failed response means stop. Nothing is queued yet.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.47.0 --init --from './check.mts#check'
```

Read the generated files. Allow this command to load the calculation only if you trust it.

```sh
node first-job/worker.mjs check-module
```

Expect `{"status":"loaded"}`. Skip the generated `demo-1` instructions. If you approve saving the check, run this once. Close the terminal without relying on its reply.

```sh
node handoff.mjs --save
```

## Resume ticket-1

Return to the original directory. Never save again to recover a lost reply.

```sh
node first-job/worker.mjs confirm ticket-1 < invoice.json
```

Stop on error or `conflict`, even if the command exits successfully. If `succeeded`, skip pickup. Only for `pending`, after checking no worker is processing it, run the reviewed calculation.

```sh
node first-job/worker.mjs work-checked ticket-1 < invoice.json
```

If interrupted, confirm again. After `succeeded`, read the result.

```sh
node first-job/worker.mjs result-checked ticket-1 < invoice.json
```

Expect `{"settled":2,"paidCents":2500,"review":true}`. Charge `a` appears twice but counts once, `b` is pending and `c` settled separately. The invoice was for 1,250 cents. A person should review the difference.

The calculation is tiny so you can inspect it. Keep simple sums inline. Use this handoff for slower checks that need to outlast their caller. A real app must authorize the ticket owner on every operation, validate the snapshot and keep the worker and queue together on durable storage.

## Rebuild the offline example

From this release’s checkout, use Python 3.10+ and a new output directory. The [builder](bundle.py) reads the saved Jev demo output and worker sources from the checkout. It never reads a working queue or downloads a package.

```sh
python3 -IBS examples/jev-billing/test_bundle.py &&
python3 -IBS examples/jev-billing/bundle.py billing-kit
```

The output contains `jev-billing-offline.zip` and `SHA256SUMS`. The ZIP includes [Jev’s MIT notice](offline/JEV-LICENSE) alongside the saved response, and the example and worker licenses. To reproduce the decision yourself, use the [Jev CLI steps](#start-one-local-check) above.
