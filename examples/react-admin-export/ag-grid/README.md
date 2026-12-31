# Export all rows from AG Grid with infinite scrolling

**Already requested a CSV?** Sign back in to the original account. Paste the saved ID into **Original export ID** and choose **Check**. This sends one GET. It works even if you reversed the grid sort. If the answer is uncertain, keep the original ID and queue. Don’t request another export.

If all the rows fit on the client, use [AG Grid’s CSV export](https://www.ag-grid.com/react-data-grid/csv-export/). With the [Infinite Row Model](https://www.ag-grid.com/react-data-grid/infinite-scrolling/), the grid asks for blocks as you scroll. In a Community 37.0.0 test with only the first block loaded, `getDataAsCsv` returned the header and five rows. The November report had 1,001.

For a fast export, a regular server route can return the file. If users need to leave before it finishes, save a request and give them its ID. The worker here reads the approved month and sort. It never reads the grid cache.

## Try a lost reply

No checkout? [Download the offline example](../ZIP.md) and follow its README. No npm setup needed.

In a reviewed checkout with Node 24.24+ on 24.x or 26.15.1+ on 26.x, run this from the repository root.

```sh
node --test examples/react-admin-export/ag-grid/infinite.test.mjs
```

The [test](infinite.test.mjs) drops the POST reply and the first status check, switches accounts and runs one worker against disposable SQLite. It recovers all 1,001 rows in their original order. It uses synthetic sessions, Fetch requests in memory and grid callbacks. No browser, installation or cloud account needed.

## Add the grid to an existing React app

1. Set up the [Express 5 server](../EXPRESS.md#server) on a persistent disk shared with the worker. Keep the session, permission, CSRF and rate checks.
2. Use matching versions of `ag-grid-community` and `ag-grid-react`. This example uses 37.0.0 with React 19.3.1. The [component](PostsGrid.jsx) provides the Community module. It needs no enterprise features.
3. Keep [PostsGrid.jsx](PostsGrid.jsx) and [infinite.mjs](infinite.mjs) in `ag-grid/`. Next to the directory, copy [express-provider.mjs](../express-provider.mjs), [provider.mjs](../provider.mjs) and [mui/report.mjs](../mui/report.mjs), keeping the `mui/` folder. That file has no MUI dependency.
4. Render only while signed in. Use the app’s [authenticated fetch and live view label](../EXPRESS.md#client). Rebuild the provider and remount the grid on account changes. Unmount on sign-out.

```jsx
import { PostsGrid } from "./ag-grid/PostsGrid.jsx";
import { reportMethods } from "./express-provider.mjs";

function PublishedPosts({ reportView }) {
  if (!reportView) return null;
  const reports = reportMethods(authenticatedFetch, () => sessionStore.getSnapshot()?.reportView);
  return <PostsGrid key={reportView} reports={reports} />;
}
```

For a new demo as owner `demo`, keep the descending ID sort. Save `posts-2026-11-DESC` and choose **Export all rows** once. Sort the grid the other way or close the tab. If the request is pending and no worker is running, [finish just that export](../README.md#finish-just-the-november-export). Check by the original ID. The CSV starts with Post 1001 and ends with Post 1.

## Which rows go in the file?

The example uses a frozen month, five-row blocks and one ID sort. It exports all published posts, regardless of selection or scroll position. It rejects filters, extra sorts and grouping. The server derives the owner from the session.

For changing data, decide whether the export should include edits made after the click. If it must match click time, save an authorized snapshot and bind its revision to the request. Use a separate ID for each revision. Recheck access before download and escape spreadsheet formulas in untrusted text. This example keeps the JSON result below 256 KiB. For [larger files](../EXPRESS.md#check-a-100000-row-monthly-csv), save the CSV separately.
