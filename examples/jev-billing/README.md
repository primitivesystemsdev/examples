# Did the charge settle twice?

[Jev’s offline routing example](https://github.com/agencyenterprise/jev-recipes/blob/fdaa8d5dd47c9dfd237a399c7993085253169ed1/recipes/route/README.md) sends a duplicate-charge question to billing. The next question is harder. Did the customer overpay? Use a local TypeScript worker to tell a repeated event from two separate charges. Close the terminal after saving the request, then finish it in a new one.

Already tried to save this ticket? [Check the original first](#resume-ticket-1). Keep its directory, ID and exact invoice bytes.

## Try it without installing packages

[Download the offline billing ZIP](https://github.com/primitivesystemsdev/examples/releases/download/jev-billing-f4d31f1d/jev-billing-offline.zip). It replays Jev’s saved demo decision and runs the invoice check locally. No API key, model or payment is involved.

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. From the download directory, verify the ZIP before extracting it into a fresh private folder. Stop on any error.

```sh
printf '%s  %s\n' 1e22efa1789e7ee39d80278fc028faaa90c72ce116aa781d9e0398aa24d8ac9d jev-billing-offline.zip | shasum -a 256 -c - &&
app=$(mktemp -d "$HOME/jev-billing.XXXXXXXX") &&
unzip -q jev-billing-offline.zip -d "$app" &&
cd "$app/jev-billing" && pwd
```

Review `START.md` and the code. With permission, run the disposable check.

```sh
node verify.mjs
```

Expect one completed ticket after two lost replies and `{"settled":2,"paidCents":2500,"review":true}`. This removes its temporary queue. To keep a ticket across terminals, follow `START.md` in the extracted folder.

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

## Which routes reach billing?

Preview three hand-written cases without creating a ticket or calling a model. From the checkout root, review [the preview](preview-routes.mjs) and [the handoff](handoff.mjs). Run this only with permission to download and run Jev through npm.

```sh
npx --workspaces=false --ignore-scripts --yes jev-recipes@0.10.0 demo route --compare |
  node examples/jev-billing/preview-routes.mjs
```

The comparison returns `cases[]`. The single-ticket handoff looks for `result`, so feeding it the whole comparison skips even the clear billing match. The preview passes each case’s `status` and `route` to the handoff in a fresh temporary directory. Only the clear match prints `Ready for billing`. Both review cases print `No billing check`. One suggests technical support. The other has confidence 0.95 but no matching route. Never use `suggestedRoute` as approval or replace your original `decision.json` with the comparison.

You can check the mapping without Jev or npm. Run `node --test examples/jev-billing/preview-routes.test.mjs` from the checkout root.

## Rebuild the offline example

From this release’s checkout, use Python 3.10+ and a new output directory. The [builder](bundle.py) reads the saved Jev demo output and worker sources from the checkout. It never reads a working queue or downloads a package.

```sh
python3 -IBS examples/jev-billing/test_bundle.py &&
python3 -IBS examples/jev-billing/bundle.py billing-kit
```

The output contains `jev-billing-offline.zip` and `SHA256SUMS`. The ZIP includes [Jev’s MIT notice](offline/JEV-LICENSE) alongside the saved response, and the example and worker licenses. To reproduce the decision yourself, use the [Jev CLI steps](#start-one-local-check) above.
