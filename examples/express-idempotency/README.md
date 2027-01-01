# An Express retry still says 202 after the invoice is ready

An HTTP retry can replay the original acceptance even after a worker has
finished. Read the invoice at the returned `Location` for its current state.
If you missed the first response, the same URL works because your app
already knows the approved report ID.

## Try a lost reply

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. The test starts
Express on loopback, generates a temporary invoice worker, and removes
the synthetic queue afterwards. Review [the routes](reports.mts) and
[the test](replay.check.mjs) first.

Start in this example directory. In Bash or Zsh, copy the two files to a
new private folder and install the exact versions there. Only the install
needs network access.

```sh
umask 077
demo=$(mktemp -d "${TMPDIR:-/tmp}/invoice-replay.XXXXXXXX") &&
cp reports.mts replay.check.mjs "$demo/" &&
cd "$demo" &&
printf '%s\n' '{"private":true,"type":"module"}' > package.json &&
npm install --workspaces=false --ignore-scripts --no-save --package-lock=false --no-audit --no-fund \
  express@5.3.0 express-idempotency-middleware@3.0.0 @primitivesystemsdev/first-worker@0.88.0 &&
node --test replay.check.mjs
```

The first POST saves November. The middleware store commits its reply,
then loses the acknowledgement. Expect a 503. GET finds a pending job.
A separate worker finishes it. Repeating the POST returns the cached
202, while GET returns 250 cents. Advancing the store clock by a day
lets the HTTP handler run again. The queue still has one completed row.

## Use your own approved invoice

For a new app with these packages, put `reports.mts` at its root. Generate
the invoice worker there once. Review its code and mount a private
persistent disk at `invoice-worker/first-job/state/` on the same host
for Express and the worker.

```sh
./node_modules/.bin/primitive-first-worker --init --example --separate-state
```

Only on a verified new empty volume, run
`node invoice-worker/first-job/worker.mjs prepare-state` once. After a
restart, check `summary` and a known ID on the original volume. If that
volume is missing, stop and restore it.

- Pass your lookup and v3 store to `reports(lookup, store)`. The test's
  session and MemoryStore are disposable. Authenticate and recheck access
  on every request, including cached retries. For saves verify CSRF and
  current approval. Return null on denial. Load tenant, owner, approver and
  exact approved JSON bytes from your own records. The invoice function
  accepts a nonempty array of whole, nonnegative amounts in cents.
- Send an empty `POST /reports/november` with a stable `Idempotency-Key`.
  Use a separate report ID for each immutable revision. The queue key
  includes tenant, owner and report ID. A new HTTP key cannot replace a
  saved input. A 409 means stop and compare the approved records.
- Run `work-checked` separately with the server's `jobKey(tenant, owner, id)`
  and original input on stdin, as in the test. Keep the calculation
  repeatable. For a sum this small, calculate inline in a real app.
- Read `GET /reports/november` after a missing reply or 503. A 503 on GET
  means the state is unknown. Check the original queue and approval before
  retrying. Never use another ID to discover whether the save succeeded.
