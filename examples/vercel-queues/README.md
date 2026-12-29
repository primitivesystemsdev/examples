# Check a saved CSV after the request ends with Vercel Queues

[Compare inline and queued work](#does-this-need-a-queue) or [reopen a result in Next.js](#reopen-the-result-in-nextjs).
For the integration, use an existing Vercel queue and an approved
[CSV export](../first-export/jobs/csv-export.ts) running on Primitive.
The callback checks that run once per delivery. It saves a private summary
of the verified file, never submits another run and never sends CSV bytes to
the queue.

## Does this need a queue?

If the export fits your request budget and can stop when the caller leaves,
return the CSV inline. If a run is already in progress and nobody needs a
verified summary until the customer comes back, [check it then](../first-export/check-result.mjs).
A queue helps when the app must check the file even if the tab stays closed.

Try the same synthetic month both ways. From the root of a [full checkout](../../)
with Node 24.24+ on 24.x, run

```sh
node examples/vercel-queues/compare.mjs 2026-11
node --test examples/vercel-queues/compare.test.mjs examples/vercel-queues/status.test.mjs
```

The [comparison](compare.mjs) needs no install, credentials or network. The
inline calculation builds **100,000 rows** and **2,377,880 bytes**. For the
queue example, those same bytes stand in for the output of an already approved
Primitive run. The queue gets only the ticket. It never starts the export.

1. The app has saved the approval and sent the ticket. It can return **202**.
   The caller closes the tab.
2. The callback finds the run unfinished and asks for a retry in 30 seconds.
   Even after the run finishes, the app still shows **202** until it checks the file.
3. The retry verifies the CSV. A duplicate delivery leaves one download and
   one saved summary. The owner sees **200**, another user sees **404**, and
   the saved SHA-256 matches the inline CSV.

The command calls the [queue callback](consumer.mjs) and [GET handler](status.mjs)
in process. It simulates the session, storage, clients and delivery schedule.
It starts no HTTP server and skips the wait.
Measure both generation and verification in your runtime. The checker builds
the expected CSV again, so the full comparison must fit one delivery.

## Try the handoff offline

From a checkout with Node 24.20+ on 24.x and npm 11, install the two SDKs
in this example, then run the tests.

```sh
cd examples/vercel-queues
npm ci --ignore-scripts --no-audit --no-fund
npm test
```

Only the install needs network access. The [integration test](consumer.test.mjs) passes
a synthetic delivery through the real callback. Both SDKs receive in-memory
HTTP responses. No Vercel project, credentials or hosted job is needed.

- A pending run requests a 30-second delay. The next delivery verifies the
  selected file against 100,000 synthetic rows for November 2026.
- The app saves the summary, then the acknowledgement fails. Redelivery
  acknowledges without another download or write. A competing update
  using the old approval changes zero rows. The owner can already read the
  saved summary while the acknowledgement is missing.
- A different version, a truncated file and an owner change during download
  all leave the summary empty.

## Connect an existing app

Use a Node server. Keep [consumer.mjs](consumer.mjs) in its folder relative to
`../first-export/check-result.mjs` and `../first-export/worker.mjs`. Supply
a Vercel `QueueClient`, a server-side Primitive `Jobs` client with only
`read` access to the approved development project, and a shared app store.
The test's in-memory SQLite database is disposable. Keep the consumer on
the server and separate from any user-facing route.

1. Commit the approval with a fresh opaque ticket (such as a UUID), owner,
   month, workspace, project, reviewed version and saved run ID.
   Call `await scheduleCheck(queue, ticket)` after commit. Recover a lost
   publish reply with the same ticket. Use an outbox if a crash could
   leave the publish unsent.
2. In `app/api/queues/results/route.js` use
   `export const POST = resultCallback({ queue, jobs, store });`.
   Register its matching [queue trigger](https://vercel.com/docs/queues/sdk)
   in `vercel.json`.

```json
{
  "functions": {
    "app/api/queues/results/route.js": {
      "experimentalTriggers": [{ "type": "queue/v2beta", "topic": "csv-results" }]
    }
  }
}
```

Implement `store.open(ticket)` as an authoritative lookup of an approved,
unfinished report for the current owner. Return null for a missing, stale
or completed ticket. Throw on storage errors. In
`store.finishIfCurrent(row, summary)`, recheck the approval, owner and
empty summary in one conditional write. See the SQL in the test.
Check ownership again before showing a summary to a user.

Delivery is at least once. Two consumers can both read the file. Only the
conditional write makes one summary visible. The consumer asks for a retry
after 30 seconds for pending runs and five minutes for errors, including
verification failures. Messages expire one hour after publishing.
Monitor unfinished tickets and reconcile the original run before its data
expires. A callback HTTP 200 can mean a retry was scheduled. The summary
contains the row count, byte count and digest, so it cannot restore expired
CSV bytes. Live queues and functions can incur charges.

## Reopen the result in Next.js

Return the status URL with your app’s **202** after saving the approval and
arranging delivery. Keep the ticket on the owner’s report page, so they can
reopen it from another tab. A GET must never publish a message or start a run.

Copy [status.mjs](status.mjs) to `lib/report-status.mjs`. In an App Router app
with `app/` at the root, add `app/api/exports/[ticket]/route.js`. Adapt the two
app imports to your server-side [session](https://nextjs.org/docs/app/guides/authentication#route-handlers)
and shared database. Here `auth()` verifies the current session and exposes the
same stable user ID stored at approval. Never take the owner from the URL.

```js
import { auth } from "../../../../auth";
import { store } from "../../../../lib/reports";
import { resultStatus } from "../../../../lib/report-status.mjs";

export const GET = resultStatus({
  currentUserId: async () => (await auth())?.user?.id,
  store,
});
```

Add `readForOwner` to your store. The callback’s `open` skips completed rows.
This read must include them. With a PostgreSQL primary and a nullable JSONB
summary, adapt the table and column names in this method.

```js
async function readForOwner(ticket, owner) {
  const { rows } = await primary.query(
    `SELECT ticket, owner, approved_owner AS "approvedOwner", summary
       FROM reports WHERE ticket = $1 AND owner = $2 AND approved_owner = owner`,
    [ticket, owner],
  );
  return rows[0] ?? null;
}
```

Return one current row or null. Throw on database errors. Revoke old tickets
on transfer or replacement. Keep ownership and access checks in the query.

After signing in, GET `/api/exports/<ticket>` again. **202** means no verified
summary yet. **200** returns only status, rows, bytes and SHA-256. **401**
requires sign-in. A missing or inaccessible ticket gives **404**. On **503**,
retry the same read later. The [status test](status.test.mjs) reopens a
temporary database and checks access after an ownership change. Use shared
storage on Vercel.
