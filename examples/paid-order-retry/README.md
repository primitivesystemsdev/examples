# A paid order, a lost 202 and one saved report

Your webhook receiver saves a job and exits before the sender sees its
status. The sender retries. This exercise uses a real local SQLite queue and
synthetic deliveries. A quick check for mixed payment methods stands in
for a slower report. The default exercise runs without a server. To see
the connection break, [try it over HTTP](#try-it-over-http).

## Try it

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. From the examples repository
root in Bash or Zsh, run in a fresh private directory. Keep the printed path.

```sh
cli="$PWD/examples/first-worker.mjs" &&
demo=$(mktemp -d "$HOME/paid-order.XXXXXXXX") &&
cp examples/paid-order-retry/*.mjs "$demo/" &&
cd "$demo" && pwd &&
node "$cli" --init --from './review.mjs#review' &&
node try.mjs
```

Without a checkout, save [review.mjs](review.mjs), [receiver.mjs](receiver.mjs)
and [try.mjs](try.mjs) in a new private directory. From there, if you
approve downloading the CLI with npm 11, use this instead.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.51.0 --init --from './review.mjs#review' &&
node try.mjs
```

Each delivery runs in a new process. After the lost status, the same
delivery gets 202. Changing the cash amount by one cent gets 409, even
though the report would still say mixed. After the report finishes,
the same retries get 202 and 409 again. Only one job completes.

## Try it over HTTP

For a fresh run only, use the setup above and replace the final `node try.mjs`
with `node http.mjs`. If you’re copying the files by hand, include
[http.mjs](http.mjs) alongside the other three. Use a private machine.
The demo listens briefly on 127.0.0.1. It accepts two fixed synthetic
bodies and skips authentication. Keep it off a public network.

The first receiver saves the request, drops the connection and exits.
A new process receives the same delivery while the worker is still stopped.
The retry gets a 202 with an empty body. A one-cent change gets a 409.
The script runs the original job and retries both deliveries after completion.
Expect this summary.

```json
{"lostReply":true,"retry":202,"changedBody":409,"completed":1,"report":{"orderId":"o17","tenders":["CARD","CASH"],"mixed":true}}
```

## Recover after a restart

Use this for either exercise. If you restored only SQLite journal or WAL files
without their database, stop and find a consistent backup first.
In the same directory run `node try.mjs check`. This only reads. Expect
`{"status":"succeeded","report":{"orderId":"o17","tenders":["CARD","CASH"],"mixed":true}}`.

If the check says `pending` and the first process has stopped, run
`node try.mjs finish` to work only that ID with the original input. For unknown or conflict, stop and check the
original directory, queue and bytes. Never create a new ID for a retry.

## Connect your receiver

Start **after** you verify the sender, timestamp, subscription, delivery ID
and exact body. Pass that stable ID and body Buffer to `acknowledge` and
return just the status. A 202 means saved. A 503 leaves the outcome
uncertain. Authorize the operator separately before calling `check` with
the same ID and bytes. The demo recreates them from a fixed fixture.

Use one trusted subscription per private, persistent disk queue. The job
stores the order ID, methods and a digest of the original body. Keep the
original bytes available securely for recovery. This assumes retries keep
the same body. A worker can run more than once. Keep its work repeatable.
