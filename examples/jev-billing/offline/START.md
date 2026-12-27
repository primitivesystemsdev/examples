# Did the charge settle twice?

This local example starts with a saved answer from [jev-recipes 0.10.0](https://github.com/agencyenterprise/jev-recipes/blob/fdaa8d5dd47c9dfd237a399c7993085253169ed1/recipes/route/demo.json). It routes a duplicate-charge question to billing. A separate calculation checks whether two events describe one payment. No provider, installer, payment or network request is needed.

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. Extract into a new private directory on persistent storage. From the directory containing this file, review the code and run the disposable check.

```sh
node verify.mjs
```

This creates one synthetic ticket in a fresh temporary directory. It discards two replies, checks a changed invoice is refused, reads the original result and removes its temporary copy. Expect one completion and `{"settled":2,"paidCents":2500,"review":true}`. Charge `a` counts once, `b` is pending and `c` settled separately. A person should review the 1,250 cents overpaid.

## Keep your own copy of the synthetic ticket

**Already saved or unsure?** Return to the original extracted directory and [check the receipt](#check-the-receipt). Another extraction cannot recover your queue.

For a fresh ticket, use Bash or Zsh. Keep the path printed by `pwd`.

```sh
umask 077
pwd
node handoff.mjs &&
node first-job/worker.mjs check-module
```

Continue only for `Ready for billing` and `{"status":"loaded"}`. If you approve saving this example to `first-job/requests.sqlite`, run this once, then close the terminal without relying on the reply.

```sh
node handoff.mjs --save
```

## Check the receipt

Return to that same directory. Keep the original files and ID unchanged. Never save again to recover a reply.

```sh
node first-job/worker.mjs confirm ticket-1 < invoice.json
```

Stop on error, missing, conflict or an unexpected result. For `succeeded`, skip pickup. Only if `pending` and no worker is processing the ticket, run the calculation.

```sh
node first-job/worker.mjs work-checked ticket-1 < invoice.json
```

If interrupted, confirm again. After `succeeded`, read the result.

```sh
node first-job/worker.mjs result-checked ticket-1 < invoice.json
```

## Source

Primitive Systems maintains [this independent example](https://github.com/primitivesystemsdev/examples/tree/d0ec515f7b09fe51e2b106689050c4b4f43f32cb/examples/jev-billing). The handoff, calculation, tests and invoice come from that revision. The local worker files come from [First Worker 0.48.0](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.48.0) generated for `./check.mts#check`. The first-party MIT notices are in `LICENSE` and `first-job/LICENSE`.

`decision.json` is the output of [the hand-written route demo](https://github.com/agencyenterprise/jev-recipes/blob/fdaa8d5dd47c9dfd237a399c7993085253169ed1/cli/index.ts#L129-L140), reproduced with `node dist/cli/index.js demo route`. Its MIT notice is in `JEV-LICENSE`. The check replays that answer. It does not run a model or measure routing accuracy. Use only these synthetic inputs.
