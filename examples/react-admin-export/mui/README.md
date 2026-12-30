# Export all 1,001 posts from a five-row MUI grid

**Already requested a file?** Sign back into the same account. Paste the
original ID into **Saved export ID** and choose **Check export**. For
`posts-2026-11-DESC`, this restores November in descending ID order and
sends only a GET. If the reply is missing, check the same ID again.

The [Community grid](PostsGrid.jsx) receives five rows at a time. Only
the month and ID order identify a published-post export. The worker
generates the whole CSV independently. Checking a saved export never loads
the full data set into the grid or replaces a page with the CSV.

## Try the worker without installing a UI

Already saved in the ZIP demo? Run `node demo.mjs read` in its original folder.
For a fresh trial, [download the example and checksums](https://github.com/primitivesystemsdev/examples/releases/tag/react-admin-export-be95466f).
Verify the ZIP and follow its README to save once, reopen the terminal,
run the worker and check all 1,001 rows. The ZIP includes the grid source.

From a **checkout**, run this at the repository root with Node 24.24+ on 24.x or 26.15.1+ on 26.x.

```sh
node examples/react-admin-export/check.mjs
```

[The check](../check.mjs) drops a save reply, opens a fresh client,
runs a separate worker and verifies every row against the frozen example.
Expect one POST, four GETs and one completed export. It uses a disposable
local queue and tests the [grid query adapter](report.mjs) without rendering React.

## Add the grid to a signed-in app

Use the [existing server setup](../README.md#wire-it-into-an-app) through
mounting `exportHandler` at `/exports/:id`. Keep your original queue.
The web process and worker need the same persistent disk. Authorize the
account, action and month on every request and protect POST against CSRF.

For the client, keep [PostsGrid.jsx](PostsGrid.jsx), [report.mjs](report.mjs)
and [../provider.mjs](../provider.mjs) in this relative layout. Use your
app’s React and [MUI X Community](https://github.com/mui/mui-x/blob/v9.20.0/packages/x-data-grid/package.json)
install. The example targets the MIT package `@mui/x-data-grid@9.20.0`.
It uses [controlled pagination and sorting](https://github.com/mui/mui-x/blob/v9.20.0/packages/x-data-grid/src/models/props/DataGridProps.ts).
No Pro license or React-admin package is required.

```jsx
import { PostsGrid } from "./mui/PostsGrid.jsx";
import { exportMethods } from "./provider.mjs";

export function Posts({ sessionVersion, authenticatedFetch }) {
  return <PostsGrid key={sessionVersion} provider={exportMethods(authenticatedFetch)} />;
}
```

Change `sessionVersion` on every sign-in or account switch. Supply your
same-origin Fetch wrapper with CSRF protection, redirects disabled and a
live session check before and after each call. Return a raw Response and
never retry POST. For the [Express mount](../EXPRESS.md#client), pass
the provider returned by `reportMethods` instead.

1. Leave November selected and IDs descending. Try another page. Choose
   **Request all 1,001 rows** once and keep `posts-2026-11-DESC`. Close
   the tab. If the POST reply disappears, the provider checks once by GET.
2. Reopen the grid and check the saved ID. If pending and no worker is
   active, [finish the approved November export](../README.md#finish-just-the-november-export)
   once on the server. Use the owner key from the approved record.
3. Choose **Check export**, then **Download**. The file starts at ID 1001
   and ends at 1. The last grid page has just one row. Browsing October
   while you wait leaves the original November receipt selected.

This example generates fixed monthly data. A second request for the same
account, month and order identifies the same report. For changing data,
save an authorized snapshot or immutable revision at click time and use a
fresh report ID for each new snapshot. Reading live rows at pickup can
include later edits. Keep the inline JSON result under 256 KiB. For larger
files, [download separately](../EXPRESS.md#check-a-100000-row-monthly-csv).
