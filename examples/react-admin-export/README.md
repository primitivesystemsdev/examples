# Export all matching posts from a React-admin list

If the export fits in one short request, keep React-admin's [built-in export](https://marmelab.com/react-admin/List.html#exporter). Raise `maxResults` to go past its default of 1,000 records. Use this example when making the CSV takes longer than the HTTP request and the user needs to come back for it.

**Closed the tab or lost the reply?** Sign back into the same account, restore the original month and ID sort order, then choose **Check export**. For November 2026 in descending order this calls `dataProvider.getExport("posts-2026-11-DESC")`. The button only sends a GET. If you can't confirm the save, check the original account and queue before requesting anything else.

**Using another grid?** The same server and worker can export all 1,001 posts from a paginated list.

- [AG Grid Community](ag-grid/README.md) with infinite scrolling and a partial cache
- [Refine](refine/README.md) with a named provider and a saved export ID
- [MUI X Community](mui/README.md) with five rows per page
- [TanStack Table v8](table/README.md) with server-side pagination and changing filters

Need the visible columns in the user's order? [Export matching orders with MUI X selectors](../order-grid-export/README.md). This separate example saves the chosen fields, filters and sort order before the worker starts.

## Try it in a checkout

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. Review [the synthetic calculation](posts.mjs) and [the check](check.mjs), then run from the repository root.

```sh
node examples/react-admin-export/check.mjs
```

Expect `1 POST, 4 checks, 1 completed export. Recovered 1,001 rows after a lost reply.` The test drops the POST response and creates a fresh client. It checks that reversing the sort can't retrieve the original export, restores the original sort and starts one worker in another process. The final read gets every row in descending ID order. October and another account’s November export stay pending. It uses Fetch requests in memory and a new SQLite queue that it removes on exit. No listener, React app or account is needed.

### Download two months in one ZIP

Need a single download after the caller leaves? With the same Node version and Python 3.11+ as `python3`, run this separate check from the checkout root.

```sh
node examples/react-admin-export/archive/check.mjs
```

It drops a 202 reply, checks the original request and runs one worker in a fresh temporary directory. The [worker](archive/build.mjs) uses the same frozen posts for October and November. [Python’s standard library](archive/pack.py) packs both CSVs and a manifest in memory. The check reopens the ZIP and verifies both 1,001-row files, byte counts and SHA-256 hashes. It removes the queue on exit.

In the browser, call `archiveClient(send).request()` on an explicit click. The [client](archive/client.mjs) sends one POST. It checks once with GET if the reply is lost. Use the same authenticated Fetch wrapper for `send` as for a single CSV, including your CSRF header on POST.

After a reload, call `archiveClient(send).check()` from the same account. It returns a `blob` only for a completed ZIP. Offer that file as `posts.zip`. Wait on 202. Only GET 200 returns a ZIP. Stop on other responses. The [check](archive/check.mjs) simulates losing access during a read. The download is refused and the saved bytes stay on disk.

To adapt it, keep `archive/` beside `posts.mjs`. Set up the archive’s **own** queue in `archive/` with `--init --from './build.mjs#buildArchive'` once. Mount [archiveRoute](archive/route.mjs) at `/exports/posts.zip`. Your `authorize(request, action)` checks the session, access to both months and expiry on every lookup plus CSRF on save. Return the same account key as the [single export](route.mjs) or `null` on refusal.

Use a trusted Python executable on the worker. Keep the posts module and packer unchanged with the reviewed entry file. Only the entry file is pinned. Use this only for small snapshots. The base64 result must fit the 256 KiB JSON limit.

## Try it without a checkout

**Already ran the ZIP’s save step?** Run `node demo.mjs read` in the original folder. Keep `first-job/` on the same disk.

For AG Grid or Refine, [try the offline ZIP](ZIP.md). For React-admin or MUI, [download the earlier ZIP and checksums](https://github.com/primitivesystemsdev/examples/releases/tag/react-admin-export-be95466f). Verify the download and follow its README. Both demos recover all 1,001 matching posts after a lost reply.

Already saved `posts.csv`? [Compare all 21,824 bytes with a standalone job](../bring-a-job/POSTS.md) before considering a hosted run. The comparison runs locally and leaves the first queue in place.

## Wire it into an app

**Already using Express 5?** [Mount the reports alongside your existing routes](EXPRESS.md). Keep the same queue. The adapter checks for an account switch before it returns a pending receipt or a finished CSV.

Keep [route.mjs](route.mjs) and [posts.mjs](posts.mjs) together in a new private server directory. The app and worker need the same persistent disk. With permission, generate the local queue once from that directory.

```sh
npx --ignore-scripts @primitivesystemsdev/first-worker@0.54.0 --init --from './posts.mjs#exportPosts'
```

Alternatively, use `node /path/to/examples/first-worker.mjs` from a reviewed checkout in place of the npm command. Keep the generated `first-job/` outside the public web root.

Mount `exportHandler(authorizedOwner)` on `/exports/:id` for POST and GET in a Fetch-compatible Node server. Implement `authorizedOwner(request, action, month)` in your app. Authenticate each call, check access to this month's published posts for `"save"` or `"read"`, enforce CSRF protection on POST and apply rate limits. Return a stable server-owned account key (1–32 letters, digits, underscores or hyphens) or `null`. Never use the test's fixed owner for a live route.

Merge [provider.mjs](provider.mjs) into your data provider with `{ ...baseProvider, ...exportMethods(send) }`. Supply your same-origin authenticated Fetch function as `send`, including your app's CSRF header. It must return a Fetch `Response`, including for HTTP errors. The provider checks once by GET if a POST response is lost. It never retries the POST.

Use a custom [list action](https://marmelab.com/react-admin/List.html#actions) in the posts list. The only supported filters are `published: true` and month `2026-10` or `2026-11`, sorted by ID. Unsupported filters stop before a request. No page number or page size goes to the worker.

```jsx
import { useRef, useState } from "react";
import { TopToolbar, downloadCSV, useDataProvider, useListContext } from "react-admin";
import { checkListExport, exportId } from "./provider.mjs";

export function PostActions() {
  const provider = useDataProvider();
  const { resource, filter, filterValues, sort } = useListContext();
  const button = useRef(null);
  const [id, setId] = useState();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function click(action) {
    setBusy(true);
    try {
      const params = { filter: { ...filterValues, ...filter }, sort };
      if (action === "request") {
        const requested = exportId(resource, params);
        setId(requested);
        const saved = await provider.requestExport(resource, params);
        if (saved.id !== requested) throw new Error();
        setMessage(`Requested ${requested}.`);
      } else {
        const { id: target, job } = await checkListExport(provider, resource, params, id);
        if (!button.current) return;
        if (job.status === "pending") {
          setId(target);
          return setMessage(`Preparing ${target}.`);
        }
        if (job.status !== "succeeded" || typeof job.csv !== "string") throw new Error();
        downloadCSV(job.csv, target);
        setMessage(`Download started for ${target}.csv`);
        setId(undefined);
      }
    } catch {
      setMessage("Check the filters and the original export before requesting again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <TopToolbar>
      <button type="button" onClick={() => click("request")} disabled={busy || !!id}>
        Request export
      </button>
      <button ref={button} type="button" onClick={() => click("check")} disabled={busy}>
        Check export
      </button>
      <span role="status">{message}</span>
    </TopToolbar>
  );
}
```

Set `actions={<PostActions />}` on your `<List>`. Key the list by signed-in account and resource so pending IDs don't follow a user change. Try `filter={{ published: true }}`, `filterDefaultValues={{ month: "2026-11" }}` and `sort={{ field: "id", order: "DESC" }}`.

1. For a new report, choose **Request export** once. When you see `Requested posts-2026-11-DESC`, close the tab.
2. Reopen the same list with the original filters and sort. Choose **Check export**. Any page works. If the CSV downloads, you're done.
3. If it says `Preparing posts-2026-11-DESC`, check whether a worker is active. If so, let it finish and check again. If none is running, [finish the pending export](#finish-just-the-november-export) in the original server directory.

### Finish just the November export

A plain `work-next` can pick up an older request from another account. For a pending November export sorted by descending ID, use the owner key from the approved server record. The example uses `demo`. Replace it with the confirmed key before running this in Bash or Zsh. Stop if the owner, month, sort or queue is uncertain.

```sh
printf '%s' '{"month":"2026-11","order":"DESC"}' |
  node first-job/worker.mjs work-checked published-v1.demo.2026-11.DESC
```

`work-checked` matches the key, job definition and exact input bytes before running. The JSON follows [route.mjs](route.mjs) with no trailing newline. After `succeeded`, choose **Check export** to download `posts-2026-11-DESC.csv`. If the command fails or the reply is lost, use **Check export** in the same account before doing anything else.

While the toolbar stays mounted, **Check export** follows the original request even if the list changes. After a reload, a different month or sort can open a different saved report. The sample freezes each month and invents the titles.

For live data, save the report ID with the signed-in account so users can find it again. Pin an authorized snapshot and revision, escape CSV cells safely and check permissions on every download. Keep the JSON result below 256 KiB. For a larger file, [try a separate receipt and download](EXPRESS.md#check-a-100000-row-monthly-csv) with the Express monthly worker.
