# A paid order, a lost 202 and one saved report

Your webhook receiver saves a job and exits before the sender sees its
status. The sender retries. This exercise uses a real local SQLite queue and
synthetic deliveries. A quick check for mixed payment methods stands in
for a slower report. The default exercise runs without a server. To see
the connection break, [try it over HTTP](#try-it-over-http). To send a retry before the
first receiver responds, [start two deliveries together](#try-two-deliveries-together).

Already sent a delivery? [Inspect the original](#inspect-your-own-delivery)
in the same directory before retrying or starting a worker.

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
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.61.5 --init --from './review.mjs#review' &&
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

## Try two deliveries together

For a fresh run only, use the setup above and replace the final `node try.mjs`
with `node overlap.mjs`. If you’re copying the files by hand, include
[overlap.mjs](overlap.mjs) and keep `try.mjs` for recovery. No server is needed.

Two Node processes load the same delivery ID and bytes. Neither can save
until both are ready. The script then releases both, with no worker running.
Either process can reach SQLite first. They may still write one after
the other. When both receivers acknowledge the save, expect this output.

```text
{"replies":[202,202]}
{"pending":0,"completed":1,"report":{"orderId":"o17","tenders":["CARD","CASH"],"mixed":true}}
```

Either reply can be 503, which means uncertain. The script never resends.
After both processes exit, it reads the queue with the original ID and bytes.
It continues only if that delivery is `pending` and is the only job. It then
runs `work-checked` once for that ID and checks the report and counts.
Otherwise it stops with an error. In production, a sender that gets a 503
may retry. It must use the same ID and bytes.

One completed job means one saved result. Keep the calculation safe
to repeat. The script refuses to start over an existing queue.

## Recover after a restart

Use this for any of these exercises. If you restored only SQLite journal or WAL files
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

## Inspect your own delivery

An authorized operator can use [inspect.mjs](inspect.mjs) to check one
delivery after a lost reply. Use it with the original `receiver.mjs`,
`first-job/` and queue. Confirm the subscription and delivery ID with the
sender first. Use a private terminal. The ID is a command argument.

```sh
node inspect.mjs "$delivery_id" < original-body.json
```

Pass the original verified body, up to 256 KiB. Reformatting the JSON or
adding a newline changes the bytes. The command prints one JSON status
without the ID, body or report. It never submits work or starts the
calculation. A report status cannot tell you whether a customer was charged.

| Status | Exit | What to do |
| --- | --- | --- |
| `pending` | 0 | This exact delivery is saved. Leave it to the worker. |
| `succeeded` | 0 | The saved report checked out. No retry needed. |
| `unknown` | 1 | Stop. Check the original directory, queue and worker. The save might have succeeded. |
| `invalid` | 2 | Check the delivery ID and original paid order body. |
| `conflict` | 3 | Stop. Compare the original delivery and job definition. Keep the ID. |

### Try the inspection

Start a fresh trial in the examples repository root. Use Bash or Zsh on
macOS or Linux with Node 24.24+ on 24.x or 26.15.1+ on 26.x.
If you’ve tried this save already, skip straight to the read below.

```sh
cli="$PWD/examples/first-worker.mjs" &&
demo="$HOME/paid-order-inspect" &&
mkdir -m 700 "$demo" &&
cp examples/paid-order-retry/*.mjs "$demo/" &&
cd "$demo" &&
node "$cli" --init --from './review.mjs#review' &&
node try.mjs drop
```

Stop on any error. The last command saves a synthetic delivery and drops
the reply. In a new terminal, read it with the same bytes. `printf '%s'`
adds no newline.

```sh
cd "$HOME/paid-order-inspect" &&
printf '%s' '{"event":"order.paid","data":{"orderId":"o17","payments":[{"method":"CASH","cents":300},{"method":"CARD","cents":700}]}}' |
  node inspect.mjs delivery-7
```

If you see `{"status":"pending"}` and no worker is running, run
`node try.mjs finish` once. Repeat the read. Expect `{"status":"succeeded"}`.
