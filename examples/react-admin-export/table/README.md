# Export every matching post from a TanStack Table v8 page

The browser holds five or ten rows. The server worker exports all 1,001. This adapter reads the filters and sort from `table.getState()` and passes them to the existing provider. It never reads or uploads rows.

## Before you connect it

1. Follow [the Express 5 server setup](../EXPRESS.md#server). Your app must check the session, access to the month and rate limits on every call, plus CSRF on writes.
2. Know the demo limits. The posts are synthetic and frozen. Only October and November 2026 published posts sorted by ID are supported. The CSV always contains `id,title,month`.
3. Before using live data, add an authorized snapshot, safe CSV escaping and permission checks on every download. Keep the JSON result below 256 KiB.

## Connect your table

Keep [provider.mjs](../provider.mjs), [express-provider.mjs](../express-provider.mjs) and [table/export.mjs](export.mjs) in the same relative layout. No server change is needed beyond the mount.

Your table needs column IDs `id`, `month` and `published`. Set `manualPagination`, `manualFiltering` and `manualSorting` to `true` and use the same state for your list request. A supported state looks like this.

```js
{
  columnFilters: [{ id: "month", value: "2026-11" }, { id: "published", value: true }],
  sorting: [{ id: "id", desc: true }],
}
```

Extra filters, a search, grouping or another sort stop the export before anything is saved or sent. Page, row selection and column visibility don't affect it.

Add this component beside your table in a browser-only view with local storage enabled. The example tracks one export per account. Use one tab at a time. For concurrent exports, keep the receipts in the app’s account history.

```jsx
import { useState } from "react";
import { requestTableExport, tableExport } from "./table/export.mjs";

function downloadCsv(csv, id) {
  const href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  Object.assign(document.createElement("a"), { href, download: `${id}.csv` }).click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export function ExportPosts({ table, provider, account }) {
  const key = `posts-export:${account}`;
  const [savedId, setSavedId] = useState(() => localStorage.getItem(key));
  const [downloaded, setDownloaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function run(action) {
    setBusy(true);
    try {
      setMessage(await action());
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function request() {
    setDownloaded(false);
    const id = await requestTableExport(table, provider, id => {
      const previous = localStorage.getItem(key);
      if (previous) {
        setSavedId(previous);
        throw new Error("Check the saved export first.");
      }
      localStorage.setItem(key, id);
      setSavedId(id);
    });
    return `Requested ${id}.`;
  }

  async function check() {
    const id = savedId ?? tableExport(table).id;
    const job = await provider.getExport(id); // GET only.
    if (job.status === "pending") return `Preparing ${id}.`;
    downloadCsv(job.csv, id);
    setDownloaded(true);
    return `Download requested for ${id}.csv. Check the file before clearing its ID.`;
  }

  function clear() {
    if (savedId && localStorage.getItem(key) === savedId) localStorage.removeItem(key);
    setSavedId(localStorage.getItem(key));
    setDownloaded(false);
    return "Check the saved ID before starting another export.";
  }

  return (
    <>
      <button type="button" disabled={busy || !!savedId} onClick={() => run(request)}>
        Request all matching posts
      </button>
      <button type="button" disabled={busy} onClick={() => run(check)}>Check export</button>
      {savedId && <code>{savedId}</code>}
      {savedId && downloaded && (
        <button type="button" disabled={busy} onClick={() => run(clear)}>
          I saved the CSV
        </button>
      )}
      <span role="status">{message}</span>
    </>
  );
}
```

Build the provider with your app's Fetch wrapper and live session reader, as described in [the client setup](../EXPRESS.md#client).

```jsx
const provider = useMemo(
  () => reportMethods(authenticatedFetch, () => sessionStore.getSnapshot()?.reportView),
  [reportView, authenticatedFetch, sessionStore],
);

<ExportPosts key={JSON.stringify([accountLabel, reportView])} table={table} provider={provider} account={accountLabel} />
```

Import `useMemo` from React and `reportMethods` from `express-provider.mjs`. `reportView` changes on every sign-in. `accountLabel` is a stable, unique, non-secret account ID. Never use a session token for either.

## Recover after a dropped reply

The component saves the ID before the POST. If the reply is lost, the provider checks once with GET and never repeats the POST. You can close the page even if that check fails.

Sign back into the same account in the same browser and choose **Check export**. The new session builds a new provider and reads the original ID, whatever the table shows now.

```js
const provider = reportMethods(authenticatedFetch, () => sessionStore.getSnapshot()?.reportView);
const job = await provider.getExport("posts-2026-11-DESC");
```

After a download, check the CSV and choose **I saved the CSV**. If the browser blocked it, choose **Check export** again. Clearing this ID leaves the server record intact.

On another device with no saved ID, restore the original month and sort, then choose **Check export**.

- **Pending** means the worker hasn't finished. If no worker is running, use [the exact-job steps](../README.md#finish-just-the-november-export).
- **An error** doesn't prove the request was lost. Keep the ID and check the original account and queue. Remove only this account’s `posts-export:${accountLabel}` entry from local storage and reload only after the server record confirms nothing was saved.

## Check the adapter

Run this from the repository root. It needs no packages, server or account.

```sh
node --test examples/react-admin-export/table/export.test.mjs
```

The tests use the real provider and CSV calculation with fixed table states and an in-memory transport. They don't cover React, your HTTP mount or the worker queue.
