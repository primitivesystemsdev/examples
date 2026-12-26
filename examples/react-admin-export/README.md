# Export all matching posts from a React-admin list

If the export fits in one short request, keep React-admin's [built-in export](https://marmelab.com/react-admin/List.html#exporter). Raise `maxResults` to go past its default of 1,000 records. Use this example when making the CSV takes longer than the HTTP request and the user needs to come back for it.

**Lost a reply?** Keep the original queue, signed-in account, filters and sort. For November's published posts ordered by descending ID, call `dataProvider.getExport("posts-2026-11-DESC")`. This only reads. If you can't confirm the save, stop and check the server before submitting again.

## Try it in a checkout

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. Review [the synthetic calculation](posts.mjs) and [the check](check.mjs), then run from the repository root.

```sh
node examples/react-admin-export/check.mjs
```

Expect `1 POST, 3 checks, 1 completed export. Recovered 1,001 rows after a lost reply.` The test drops the POST response, checks the same ID and starts one worker in another process. The final read gets every row in descending ID order. It uses Fetch requests in memory and a new SQLite queue that it removes on exit. No listener, React app or account is needed.

## Wire it into an app

Keep [route.mjs](route.mjs) and [posts.mjs](posts.mjs) together in a new private server directory. The app and worker need the same persistent disk. With permission, generate the local queue once from that directory.

```sh
npx --ignore-scripts @primitivesystemsdev/first-worker@0.34.0 --init --from './posts.mjs#exportPosts'
```

Alternatively, use `node /path/to/examples/first-worker.mjs` from a reviewed checkout in place of the npm command. Keep the generated `first-job/` outside the public web root.

Mount `exportHandler(authorizedOwner)` on `/exports/:id` for POST and GET in a Fetch-compatible Node server. Implement `authorizedOwner(request, action, month)` in your app. Authenticate each call, check access to this month's published posts for `"save"` or `"read"`, enforce CSRF protection on POST and apply rate limits. Return a stable server-owned account key (1–32 letters, digits, underscores or hyphens) or `null`. Never use the test's fixed owner for a live route.

Merge [provider.mjs](provider.mjs) into your data provider with `{ ...baseProvider, ...exportMethods(send) }`. Supply your same-origin authenticated Fetch function as `send`, including your app's CSRF header. It must return a Fetch `Response`, including for HTTP errors. The provider checks once by GET if a POST response is lost. It never retries the POST.

Use a custom [list action](https://marmelab.com/react-admin/List.html#actions) in the posts list. The only supported filters are `published: true` and month `2026-10` or `2026-11`, sorted by ID. Unsupported filters stop before a request. No page number or page size goes to the worker.

```jsx
import { useRef, useState } from "react";
import { TopToolbar, downloadCSV, useDataProvider, useListContext } from "react-admin";
import { exportId } from "./provider.mjs";

export function PostActions() {
  const provider = useDataProvider();
  const { resource, filter, filterValues, sort } = useListContext();
  const button = useRef(null);
  const [id, setId] = useState();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function click() {
    setBusy(true);
    try {
      if (!id) {
        const params = { filter: { ...filterValues, ...filter }, sort };
        const requested = exportId(resource, params);
        setId(requested);
        const saved = await provider.requestExport(resource, params);
        if (saved.id !== requested) throw new Error();
        setMessage("Export requested.");
      } else {
        const job = await provider.getExport(id);
        if (!button.current) return;
        if (job.status === "pending") return setMessage("Still preparing the CSV.");
        if (job.status !== "succeeded" || typeof job.csv !== "string") throw new Error();
        downloadCSV(job.csv, "posts");
        setMessage("Download started.");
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
      <button ref={button} type="button" onClick={click} disabled={busy}>
        {id ? "Check export" : "Request export"}
      </button>
      <span role="status">{message}</span>
    </TopToolbar>
  );
}
```

Set `actions={<PostActions />}` on your `<List>`. Key the list by signed-in account and resource so pending IDs don't follow a user change. Try `filter={{ published: true }}`, `filterDefaultValues={{ month: "2026-11" }}` and `sort={{ field: "id", order: "DESC" }}`. Choose **Request export**, then **Check export**. After confirming a pending save and checking that no other worker is active, run `node first-job/worker.mjs work-next` in the new demo directory. Choose **Check export** again to download `posts.csv`.

The button keeps the original ID while mounted. Persist it per account if users need to leave the page. The sample invents titles and freezes each month. For live data, pin an authorized snapshot and revision in the saved request, escape CSV cells safely and enforce permissions on every download. Keep the JSON result below 256 KiB. For larger files, store the artifact privately and return a small receipt instead.
