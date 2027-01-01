# Watch a saved order report in Next.js

Use the same signed-in account, saved ID and month. If you lost the reply, [check the existing report](../README.md#check-an-existing-report-in-your-app). Keep the worker and database. This panel only reads.

This optional panel checks once when it appears. Only a confirmed `pending` report opens an `EventSource`. A `check` event asks the panel to confirm again. It can mean the report finished, access changed or the status read failed. Only `confirm()` compares the month and returns the result.

## Try a lost reply offline

Use Node 24.24 or 26.15 from the examples root. No install or account needed.

```sh
node examples/next-postgres/watch/try-report.mjs
node examples/next-postgres/watch/try-report.mjs --switch-account
```

Both runs start with the same five sample orders. The route saves a request, the reply disappears and a new page checks the original ID and month. Once the event changes from `pending` to `check`, who is signed in?

- Stay signed in as Alice and the report shows a double charge of 2,599 cents and a short payment of 2,500 cents.
- Switch to Bob before confirmation and the result is `missing`. The event carries no amounts.

The [walkthrough](try-report.mjs) calls the client, route and report function. It keeps one row in memory, supplies sample orders in place of a database and passes requests directly to the handler. It skips browser timers and worker leases. The row disappears when the process exits.

## Copy the two helpers

Start with the [monthly route, client and manual panel](../README.md#check-an-existing-report-in-your-app) already working, without a base path, rewrites or trailing slash. Use a checkout that contains [report-event.ts](report-event.ts) and [watch-report.ts](watch-report.ts). From the app package root in Bash or Zsh, set the source folder and run this once. Stop on any error or existing destination.

```sh
(
  set -eu
  from="/absolute/path/to/checkout/examples/next-postgres/watch"
  root=.
  if test -d src/app; then test ! -d app; root=src; fi
  test -f "$root/app/SavedOrderReport.tsx"
  test -f "$root/lib/order-report.ts"
  for file in report-event.ts watch-report.ts; do
    test ! -e "$root/lib/$file"
    test ! -L "$root/lib/$file"
  done
  cp -n "$from/report-event.ts" "$from/watch-report.ts" "$root/lib/"
)
```

For `src/app/`, put **both** `app/` and `lib/` paths below under `src/`. All relative imports stay the same. Replace the first line of the app's `lib/watch-report.ts` so it uses your existing client.

```ts
import { orderReport, reportPath, type ReportState } from "./order-report";
```

## Extend the existing GET

In `app/reports/[[...path]]/route.ts`, add this import and replace the final `export { reports as GET, reports as POST };` line with the exports below. Keep `reports`, the Node runtime and all session, permission and origin checks intact.

```ts
import { reportEvent } from "../../../lib/report-event";

export { reports as POST };
export function GET(request: Request) {
  return new URL(request.url).searchParams.has("watch")
    ? reportEvent(request, reports, "/reports")
    : reports(request);
}
```

**Already using `/api/reports`?** Edit `app/api/reports/[[...path]]/route.ts` instead. Import from `"../../../../lib/report-event"` and pass `"/api/reports"` as the third argument. Keep the same path in your client and `handleReportRequest`. Use `/api/reports` in place of `/reports` throughout.

Each `GET /reports/next-november?watch=1` goes through the original handler. It sends one hint and closes. While pending, the browser reconnects after the requested delay (at least two seconds). Keep this path uncached, same-origin and free of redirects. Use a non-secret ID because it appears in the URL.

## Show the last confirmed state

Create `app/WatchedOrderReport.tsx` at a free path.

```tsx
"use client";

import { useEffect, useState } from "react";
import { orderReport } from "../lib/order-report";
import { watchReport, type WatchState } from "../lib/watch-report";
import { SavedOrderReport } from "./SavedOrderReport";

type Props = { viewKey: string | null; id: string; month: string };

export function WatchedOrderReport(props: Props) {
  const { viewKey, id, month } = props;
  if (typeof viewKey !== "string" || !viewKey.trim()) return null;
  try {
    orderReport(id, month); // Validate the pair without starting a request.
  } catch {
    return <p role="status">Check the saved report ID and month.</p>;
  }
  return <CurrentReport key={JSON.stringify([viewKey, id, month])} {...props} />;
}

function CurrentReport(props: Props) {
  const { id, month } = props;
  const [state, setState] = useState<WatchState | null>(null);
  useEffect(() => watchReport(id, month, setState), [id, month]);

  if (!state) return <p role="status">Checking report…</p>;
  if (state.watching) return <p role="status">Pending. Watching for changes…</p>;
  const { report } = state;
  if (report.status === "pending" || report.status === "unknown") {
    return <SavedOrderReport {...props} />;
  }
  if (report.status === "succeeded") {
    const { ordersChecked, exceptions } = report.result;
    return <p role="status">{ordersChecked} checked, {exceptions.length} to review</p>;
  }
  return <p role="status">Report check stopped ({report.status}).</p>;
}
```

In a signed-in `app/page.tsx`, replace the manual panel where you already have the saved request.

```tsx
import { WatchedOrderReport } from "./WatchedOrderReport";

// Inside the page
<WatchedOrderReport viewKey={viewKey} id={saved.id} month={saved.month} />
```

Use the live, non-secret `viewKey` from your app. Set it to `null` on sign-out, revoked access or while switching accounts. Change it with the session, account or membership. The key clears the old view and the effect returns the cleanup that aborts reads and closes the stream.

If your app restores pages from the back/forward cache, clear the live view key before leaving and recheck access on return.

The one-minute limit includes both confirmations. If watching stops with `pending` or `unknown`, use **Check report** manually. The same check in your client is `await orderReport(saved.id, saved.month).confirm()`. It sends a read-only POST to `/reports/requests/confirm`. For `missing`, check the account and saved details first. Stop on `rejected`, `conflict` or `failed`.

In the [November demo](../README.md#lose-the-reply-on-purpose), return to the saved `next-november` request for `2026-11`. When the separate worker finishes, expect **5 checked, 2 to review** after confirmation. If the job takes 90 seconds, the watch may end first.
