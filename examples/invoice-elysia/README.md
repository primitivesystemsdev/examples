# Recover a background invoice report in Elysia

What if the save succeeds but Eden never gets the reply? Check the original invoice with a fresh client. The check cannot queue work.

## Try it without a server

[Download the six example files](https://github.com/primitivesystemsdev/examples/releases/download/invoice-elysia-6df74bad/invoice-elysia.zip) or use this directory in a checkout. For the download, compare the SHA-256 of `invoice-elysia.zip` with the value below before extracting it. [Check the source commit and individual file hashes](https://github.com/primitivesystemsdev/examples/releases/download/invoice-elysia-6df74bad/SOURCES.json).

```text
160c81bb67471862842bb1b5a05a7a03ac7ff59c460e8e4a0d52d644b19e8b79
```

Extract the ZIP into an empty folder and open `invoice-elysia/`.

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. From this directory run

```sh
npm ci --ignore-scripts --no-audit --no-fund
node --test invoices.test.mjs
```

[The test](invoices.test.mjs) generates a temporary First Worker project, mounts the routes on Elysia's Node adapter and drops a **202** after the save. Eden sees **503** without a response. A fresh client confirms the three original amounts. A separate process totals **250 cents** and the next pickup is idle. Everything after installation runs locally, with synthetic owners and no listening port.

## Add it to the Node starter

Start with the [node-ts preset](https://github.com/bogeychan/create-elysia#readme) from `create-elysia@0.1.0` and its existing `main.ts`. Keep a sum this small inline in a real app. Use this pattern when a longer calculation should finish after the API exits.

Use one private, persistent disk shared by the API and worker. Exclude `invoice-worker/` from source control and public files. Keep existing queues in their original directories.

Copy [invoices.ts](invoices.ts) beside `main.ts`. In that directory, create a **new** worker and review `invoice-worker/report.mts` and `invoice-worker/first-job/job.json`.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.66.0 --init --example
```

Supply your own `ownerFromSession(request)`. It must authenticate the caller and return their stable ID or `undefined`, without reading the body. The starter has no authentication. Keep the routes disabled until you can verify the session. Never trust a caller-supplied owner.

```ts
import { Elysia } from "elysia";
import { node } from "@elysiajs/node";
import { invoiceRoutes } from "./invoices";
// Import ownerFromSession from your server's authentication code.

const app = new Elysia({ adapter: node() })
  .get("/", () => ({ hello: "Node.js👋" }))
  .use(invoiceRoutes(ownerFromSession))
  .listen(3000);
```

Keep `parse: "none"` on both POSTs. A hook that reads Elysia's `body` can consume the stream before the worker handler gets it. The handler needs the original bytes to enforce the 16 KiB limit and reject duplicate fields. Do not rebuild the request with `JSON.stringify(body)`.

Once reviewed, run one worker on the same machine from the directory containing `main.ts`. This processes pending requests in that queue.

```sh
node invoice-worker/first-job/worker.mjs serve
```

## Recover with Eden

With an authenticated [Eden Treaty client](https://elysiajs.com/eden/treaty/overview) named `api`, keep the original ID and amounts. A new invoice starts with `await api.invoices.post(invoice)`. If its reply goes missing, run only the check below with the **same session owner and input**.

```ts
const invoice = { id: "november", cents: [50, 75, 125] };
const checked = await api.invoices.requests.confirm.post(invoice);
if (checked.status === 200) {
  const report = await api.invoices({ id: invoice.id }).get();
  console.log(report.status, report.data);
}
```

Confirmation compares the original amounts in order. **409** means the input or report definition differs. **503** means the check is inconclusive. Keep the ID and original input and resolve the discrepancy before any new submission. After confirmation, GET returns **202** while pending or **200** with the result. A GET alone cannot tell you which amounts were saved.
