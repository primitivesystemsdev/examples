# Reopen a CSV export in Refine

**Already requested one?** Sign back into the same account. Paste the original ID, such as `posts-2026-11-DESC`, into **Saved export ID**. Choose **Check and download if ready**. This only sends a GET. Changing pages or reversing the sort won’t change that file. If the check fails, verify the account, ID and original queue before doing anything else.

For short exports, use Refine’s [`useExport`](https://github.com/refinedev/refine/blob/2352eb5b6539e2f39ad9aef652279ad1dcf2c467/packages/core/src/hooks/export/index.ts). It collects pages in the browser. Use a worker when generating the CSV takes longer than a request or the user needs to leave and come back.

## Try the provider without a browser

No checkout? [Download the offline example](../ZIP.md) and follow its README. No npm setup needed.

From an examples checkout with Node 24.24+ on 24.x or 26.15.1+ on 26.x, run the [provider tests](provider.test.mjs).

```sh
node --test examples/react-admin-export/refine/provider.test.mjs
```

The list shows five posts. The test drops both the save reply and the first check, changes account, then returns to the original account. A separate process finishes the saved request. The test checks all 1,001 rows in descending ID order even though the list now sorts ascending. It uses disposable SQLite, synthetic sessions and in-process requests. No Refine install or server needed for this check.

## Connect a signed-in Refine 5 app

The example uses `@refinedev/core` 5.0.12 with React 19.3.1.

1. Follow the [Express 5 setup](../EXPRESS.md#server) through the server mount. Use the original queue on one persistent disk. Keep the app’s session, permission, CSRF and rate checks.
2. In your browser code keep [PublishedPosts.jsx](PublishedPosts.jsx) and [provider.mjs](provider.mjs) under `refine/`. Copy [express-provider.mjs](../express-provider.mjs), [the shared provider](../provider.mjs) and [mui/report.mjs](../mui/report.mjs) alongside that folder, preserving `mui/`. The page helper has no MUI dependency.
3. Add the named provider to your existing `<Refine>` alongside its default provider. Add the resource to the existing list. Render the panel on a signed-in screen only. Use your [authenticated fetch and live session reader](../EXPRESS.md#client). Rebuild the provider and remount the panel when `reportView` changes. Clear the panel on sign-out.

```jsx
import { postReportsProvider } from "./refine/provider.mjs";
import { PublishedPosts } from "./refine/PublishedPosts.jsx";

// In your signed-in app
const reports = postReportsProvider(authenticatedFetch, () => sessionStore.getSnapshot()?.reportView);

<Refine
  dataProvider={{ default: appProvider, reports }}
  resources={[...resources, { name: "published-posts", meta: { dataProviderName: "reports" } }]}
>
  <PublishedPosts key={reportView} />
</Refine>
```

For a fresh November demo as owner `demo`, keep the descending order, copy `posts-2026-11-DESC`, then choose **Request CSV** once. Close the tab. Reopen and check by ID. If pending with no worker running, [finish just this request](../README.md#finish-just-the-november-export) in the original server directory. Check again to download `id,title,month`.

## What the worker reads

`getList` generates one page of a frozen synthetic month. `create` saves the month and ID order for published posts. It never uploads browser rows. The worker generates every matching row **at pickup**, independently of the list. `getOne` checks a saved ID. Only two equality filters (published and month) and one ID sort are supported. Unsupported filters and sorters stop before a request.

With live data, a saved filter alone can yield different rows later. For click-time results, pin an authorized snapshot and revision before saving. Store the receipt with the account, recheck access on download, escape CSV cells and keep the JSON result below 256 KiB. For larger files [store the CSV separately](../EXPRESS.md#check-a-100000-row-monthly-csv).
