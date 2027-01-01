# Export the visible columns from a server-paginated MUI X grid

Five orders fit on the page. The West filter matches 10,000. The user puts units before ID, hides region and clicks export. The worker makes a CSV in that order without loading more rows into the grid. Use this when the export can outlive the request and the app and worker share one private, persistent disk.

**Lost the reply?** Sign back into the same account and call `checkExport(savedId, send)`. This sends only a GET, even if the columns or filters have changed. For the terminal trial, run `node demo.mjs read` in the original folder. Skip setup and save. Stop on errors or an uncertain ID, owner or queue.

## Check a fresh example

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. Review [the check](check.mjs) and [the calculation](report.mjs). From the checkout root run

```sh
node examples/order-grid-export/check.mjs
```

Expect `grid-1 ready. Verified 10,000 orders from 19999 to 1.` The check drops a PUT reply, reopens the saved request in another process and runs one worker. It checks every CSV row, field order, conflicting reuse of the ID and another account's access. It removes its temporary queue. No MUI installation, listener or account is needed.

## Keep a request across restarts

For a new trial only, use Bash or Zsh from the checkout root with npm 11. Stop if the folder already exists. The last command can download First Worker.

```sh
umask 077
mkdir "$HOME/order-grid-trial" &&
  cp examples/order-grid-export/{approved.json,client.mjs,demo.mjs,report.mjs,route.mjs} "$HOME/order-grid-trial/" &&
  cd "$HOME/order-grid-trial" &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.88.0 --init --from './report.mjs#buildCsv'
```

Stop on any error. Review `first-job/job.json` and the generated code. Leave the worker stopped. Run the following once.

```sh
node first-job/worker.mjs check-module &&
  node demo.mjs save
```

[The demo](demo.mjs) discards the 202 reply. In a new terminal check the original request without sending another PUT.

```sh
cd "$HOME/order-grid-trial" && node demo.mjs read
```

If ready, stop. Only for `grid-1 pending` with no active worker, pick up the confirmed request in that folder. Keep [approved.json](approved.json) byte for byte, including the absence of a trailing newline.

```sh
node first-job/worker.mjs work-checked blue-grid-1 --input-file approved.json &&
  node demo.mjs read
```

Look for `grid-1 ready`. The check verifies the `units,id` header and all 10,000 rows, from `2,19999` through `2,1`. After an interruption, use only `node demo.mjs read` first.

## Wire up the toolbar

Use [MUI X Community 9.20.0](https://github.com/mui/mui-x/blob/v9.20.0/packages/x-data-grid/package.json) in the browser. Copy [grid.mjs](grid.mjs) and [client.mjs](client.mjs) together. Call this hook in a custom grid toolbar.

```js
import { useGridApiContext } from '@mui/x-data-grid';
import { requestExport } from './grid.mjs';
import { checkExport } from './client.mjs';

export function useOrderExport(send, reserveId) {
  const apiRef = useGridApiContext();
  return {
    async start() {
      const id = crypto.randomUUID();
      return requestExport(apiRef, id, async (url, init) => {
        await reserveId(id);
        return send(url, init);
      });
    },
    check: (savedId) => checkExport(savedId, send),
  };
}
```

On an explicit click, call `start()` once. The handler captures the current query before waiting for storage. Implement `reserveId` to persist the ID for this account before the PUT and refuse a second start while unresolved. Keep the ID after a network error. Supply your same-origin authenticated Fetch wrapper as `send`, with CSRF protection, redirects disabled, no retries and a session check before and after each call. Handle failures in the toolbar.

After reopening the page in the original account, use `const result = await check(savedId)`. Show progress for `result.status === 'pending'`. For `succeeded`, offer `result.csv` as `orders.csv`. Stop on a conflict. The existing file could belong to a different query.

### Match the query

Set `filterMode`, `sortingMode` and `paginationMode` to `"server"`. [The three selectors](grid.mjs) capture the following at click time.

- Visible fields in display order, skipping `disableExport: true`. Try visible `units`, `margin` with export disabled, then `id`. Only `units` and `id` are allowed, once each or individually.
- One filter on a hidden `region` column with `type: 'singleSelect'` and `valueOptions: ['west', 'east']`. Use `{ field: 'region', operator: 'is', value: 'west' }`. The [default model](https://github.com/mui/mui-x/blob/v9.20.0/packages/x-data-grid/src/hooks/features/filter/gridFilterState.ts) starts with no items. Set the filter before exporting. Use the default `and` logic and empty quick filter. A controlled model can supply `items` alone.
- One sort, `[{ field: 'id', sort: 'desc' }]` or ascending. Pagination and selection never limit the export.

### Save before responding

Mount [orders(request, owner)](route.mjs) at `/api/order-exports/:id` for PUT and GET. Authenticate, authorize, check the origin and apply rate limits before handing over the unread Fetch request. Enforce CSRF protection on PUT. The fixture accepts only the synthetic owners `blue` and `green`. Resolve the owner on the server and recheck access before sending a file.

PUT saves the approved query in `approvals.sqlite` and returns 202 only after confirming the queue record. GET returns 202 while pending and 200 with the CSV when complete. Changed input under the same ID returns 409. If a crash leaves an approval without a confirmed job, keep both stores and reconcile the original request. Never resubmit to check.

For real orders, pin an authorized snapshot, use your list's query rules and escape text cells safely. Pick up only the confirmed key and exact stored bytes. Keep the worker's JSON result under 256 KiB. For larger files [serve the download separately](../react-admin-export/EXPRESS.md#check-a-100000-row-monthly-csv).
