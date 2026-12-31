# Check an invoice receipt and result with Orval and Zod

A GET can succeed with **202 pending** or **200 succeeded**. With this contract
and Orval 8.55.0, enabling fetch runtime validation checked the POST receipt
but let a GET return the string `"250"` where TypeScript promised a number.
Generate [Zod schemas](https://orval.dev/docs/guides/zod/) for each HTTP
status alongside the [fetch client](ORVAL.md). The
[adapter](checked-invoice.mts) checks the reply before returning a result.

Already generated the [npm example](ORVAL.md#without-a-checkout)? [Keep using that folder](#without-a-checkout).

## Try it locally

From the repository root, use Bash or Zsh on macOS or Linux, npm 11 and Node
24.24.0+ on 24.x or 26.15.1+ on 26.x. Review the [config](orval-zod.config.mjs)
and [test](checked-invoice.test.mts) first. This installs packages in a new
temporary directory and runs the generators with install scripts disabled.

```sh
demo=$(mktemp -d "${TMPDIR:-/tmp}/invoice-zod.XXXXXXXX") &&
  cp examples/invoice-openapi/{openapi.json,orval.config.mjs,orval-zod.config.mjs,checked-invoice.mts,checked-invoice.test.mts} "$demo/" &&
  cd "$demo" &&
  printf '%s\n' '{"private":true,"type":"module"}' > package.json &&
  npm install --workspaces=false --ignore-scripts --no-audit --no-fund --save-exact \
    orval@8.55.0 zod@4.6.7 typescript@7.1.2 @types/node@24.19.5 @primitivesystemsdev/first-worker@0.61.6 &&
  ./node_modules/.bin/orval --config ./orval-zod.config.mjs &&
  ./node_modules/.bin/tsc --noEmit --strict --target es2023 --module nodenext \
    --types node --allowImportingTsExtensions checked-invoice.test.mts &&
  node --test checked-invoice.test.mts
```

Expect four passing tests. The first drops a 202 after saving the invoice.
A fresh client confirms it without submitting again. A separate process
runs `work-checked` with the [handler's key](../invoice-job/route.mjs) and
ordered amounts. The owner recovers 250 cents. Even after an intentional
repeat, another owner's older invoice with the same ID and amounts stays
pending. The test checks that only those two jobs exist before cleanup.
The other tests inject bad replies. No server or account is needed.

## Without a checkout

Start in the directory where you ran [the Orval demo with `--local`](ORVAL.md#without-a-checkout).
Keep its `openapi.json`, `orval.config.mjs` and dependencies. Save the raw
[validator config](orval-zod.config.mjs), [adapter](checked-invoice.mts) and
[tests](checked-invoice.test.mts) alongside them. Review those files first.
The generator replaces `invoice.ts` and writes `invoice.zod.ts`.

```sh
npm install --workspaces=false --ignore-scripts --no-audit --no-fund --save-exact zod@4.6.7 &&
  ./node_modules/.bin/orval --config ./orval-zod.config.mjs &&
  ./node_modules/.bin/tsc --noEmit --strict --target es2023 --module nodenext \
    --types node --allowImportingTsExtensions checked-invoice.test.mts &&
  node --test checked-invoice.test.mts
```

Expect the same four passing tests. The first checks the local contract
against the installed worker before it saves an invoice.

## In your app

Call `const job = await submitChecked(client, draft)` with the generated client
and a draft like `{ id: "november", cents: [50, 75, 125] }`. Save the original
draft privately before you submit. After a lost reply or restart, call
`confirmChecked(client, draft)` with the same draft and account. It makes one
check and never submits. Both functions return the same statuses.

- Only `accepted` gives you `await job.read()`. Both the receipt and `Location`
  must match the requested invoice. Each call makes one GET. Wait between
  checks for `pending` or `unknown` and set a deadline.
- `unconfirmed` does not mean the invoice is missing. Check again, or call
  `submitChecked` with the same ID and amounts **in order** if you still want it
  saved. A repeat finds the existing job or saves a new one.
- Stop on `conflict`. Two drafts can have the same total and count but
  different inputs.
- Display a result only for `succeeded`. Treat `invalid-response` or `mismatch`
  as errors. Never show a cached total in their place.
- Once confirmation or a read says `succeeded`, a later `pending` on the
  same handle returns `invalid-response`. Stop pickup. Check that the API
  and worker share the original queue. Do not submit again.

Use a same-origin client or expose `Location` to your trusted web origin.
Authenticate every request on the server. On account changes, discard the
client and ignore any outstanding reads. Validation cannot establish ownership.
Keep the worker and API on one persistent disk and check the
[contract limits](README.md#use-the-contract).
