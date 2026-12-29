# Recover a tRPC mutation after the reply is lost

An invoice request reached the server. The client disconnected before it saw
the reply. Can it retry without creating another job? What if the same HTTP
batch includes a second mutation with different amounts?

Run the [tRPC v11 client](router.test.mts) against the [Fetch adapter](router.mts)
and a separate Node worker. The test uses synthetic invoices and a temporary
SQLite queue. It needs no account, server or API key.

## Try it

From this directory, use Node 24.24+ on 24.x or 26.15.1+ on 26.x with npm 11.
Review the [locked dependencies](package-lock.json) before downloading them.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
```

Look for three passing tests. The [runner](check.mjs) generates the
[Primitive invoice example](../invoice-job/README.md) in a fresh directory,
type-checks the router and client, runs the tests and removes the directory.
It never picks up work from an existing queue.

- Alice submits `november` with 50, 75 and 125 cents. The test drops the
  successful reply before the client can read it.
- A fresh client retries the same mutation and submits a different amount
  for `november` in the same batch. The HTTP response is **207**. The retry
  resolves with the ID. The changed mutation rejects with `CONFLICT`.
  `Promise.allSettled` keeps both outcomes available to the caller.
- A status query returns `pending`. A separate process saves the total of 250.
  The next pickup is idle. Bob can use the same ID for his own 99-cent invoice.
- The second test loses the `submit` reply for `december`. Alice calls
  `confirm` with the same ID and amounts and gets only `pending`, then
  `succeeded` after the worker runs. Changed amounts reject with `CONFLICT`
  after completion. Bob gets `SERVICE_UNAVAILABLE`, as for a missing invoice.
- A fresh client gets January’s saved report in one `result` call. Reversing
  the two amounts gives `CONFLICT` even though the total is unchanged.

## Use the pattern in an app

Keep short sums inline. Use a worker for a calculation that can safely run
again and needs to finish after the request ends. This setup needs a Node
server with child processes and private persistent disk shared with the worker.

To keep a local copy, run this once in this directory after installation,
with no existing `invoice-worker/`. Review the generated report and worker
before starting it. Skip its printed demo commands for this exercise.

```sh
npm exec --offline --ignore-scripts -- primitive-first-worker --init --example
```

### Reopen the same report in a fresh process

Use Bash or Zsh in this directory with the fresh, private queue above and no
other worker running. This calls the router directly with a synthetic session.
Save once, then let the process exit without keeping its reply.

```sh
node --input-type=module <<'JS'
import { router } from "./router.mts";
await router.createCaller({ owner: "alice" }).submit({ id: "january", cents: ["40", "60"] });
JS
```

After a successful save, run one pickup. Only do this on the disposable
queue because `work-next` picks the oldest pending request.

```sh
node invoice-worker/first-job/worker.mjs work-next
```

Reopen the directory in a new terminal and run just this read. Expect
`{"status":"succeeded","count":2,"total":100}`. You can also use this
read after a lost reply. Before pickup it returns `{"status":"pending"}`.

```sh
node --input-type=module <<'JS'
import { router } from "./router.mts";
const api = router.createCaller({ owner: "alice" });
console.log(JSON.stringify(await api.result({ id: "january", cents: ["40", "60"] })));
JS
```

### Connect your client

To keep picking up work, run `node invoice-worker/first-job/worker.mjs serve --timeout-ms 120000`
instead of `work-next`. This serves every pending job in the queue.

Mount `handle(request, owner)` at `/trpc`. Derive a stable account ID from
your server session and pass `null` if signed out. The test supplies the owner
directly. Use one client per session. Set body and rate limits before tRPC
parses a batch. The client uses POST for queries to keep IDs out of URLs.

Keep the same ID and ordered array of whole-cent strings across retries.
After a lost reply, use `await api.result.mutate({ id, cents })` to get
`pending` or the verified report. If you only need the state, use `confirm`.
Both use POST to keep amounts out of URLs and neither writes to the queue.
If either rejects with `SERVICE_UNAVAILABLE`, check the original queue.
A missing request, unreadable queue or invalid result can look alike.
Never submit again to recover an answer. Only poll `status` after `confirm`
or `submit` resolves for that input. An ID alone could show a previous input.
Stop on `CONFLICT`. Use a new ID only for new work. Limit polling and back off.

The test uses the real tRPC HTTP encoder and decoder with an in-process
`fetch`. Replace the test transport with your app's authenticated fetch.
[HTTP batching](https://trpc.io/docs/client/links/httpBatchLink) combines
requests for transport. Each mutation can succeed or fail independently.
