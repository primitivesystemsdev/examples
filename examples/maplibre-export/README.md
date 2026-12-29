# Export a MapLibre view as GeoJSON after the tab closes

A user selects one day of markets near the date line. The map shows a few
markers. [MapLibre’s tile queries](https://maplibre.org/maplibre-gl-js/docs/API/classes/Map/#querysourcefeatures)
can return the same point twice. Scan the original event records once and
give the user a GeoJSON download for the **approved** view, even if they
pan the map or restart the app.

Keep a fast export inline. For a slow scan, this example uses a Node.js
worker and SQLite on one private, persistent disk. A saved selection takes
only a few hundred bytes. The closed event file stays on disk. If your
app already has a queue, keep it and reuse the filter in [events.mts](events.mts).

## Try the two-point export

Already started? [Check your download](#recover-a-download) first.

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x, npm 11 and macOS or Linux.
From this directory in the checkout, review the two modules and sample data.
The test uses the checkout’s generator and a temporary directory. It runs
without an account, network, map tiles or browser.

```sh
node --test download.test.mjs
```

For a new demo, keep the printed path. The npm command downloads the pinned
worker. The final command imports the reviewed module.

```sh
trial=$(mktemp -d "${HOME:?}/map-export.XXXXXXXX") &&
  cp events.mts download.mts events.ndjson view.json "$trial/" &&
  cd "$trial" && pwd &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.66.1 --init --from './events.mts#exportEvents' &&
  node first-job/worker.mjs check-module
```

After `{"status":"loaded"}`, save the approved selection and submit it once.
The CLI calls a Fetch handler in memory. Discard the reply and close the terminal.

```sh
node events.mts && node download.mts POST >/dev/null 2>&1
```

## Recover a download

Return to the original private directory with `approved.json`, the worker
and its queue. A GET checks those exact bytes without submitting anything.

```sh
node download.mts GET
```

- **202 pending.** Only if no worker is processing it and you approve the
  scan, run the command below. The worker refuses a changed event file.
  After a failure check the saved status, then restore the original snapshot
  and address the cause before authorizing another pickup.
- **GeoJSON.** The answer is ready. Skip the worker.
- **409, 503 or an error.** Stop. Check the original disk, worker, input
  and ID. A failed check cannot tell you the request was lost.
- **422 narrow_view.** The saved count exceeds 800. Approve a smaller
  selection under a new key in the app. The CLI demo only has one key.
  There is no partial file.

```sh
node first-job/worker.mjs work-checked map-1 < approved.json
```

After success, save once to a fresh `events.geojson`. The command refuses
to replace an existing file. A lost worker reply only needs another GET.

```sh
node download.mts GET --save
```

**Did the file finish saving?** Check an existing file against the approved
export. This reads the saved result without printing any coordinates.

```sh
node download.mts GET --check
```

Expect `Verified events.geojson against the saved export.` If the check
fails, keep the file and confirm the original folder and request. If you
need a fresh copy, move the old file aside before using `GET --save`.

Expect a Point FeatureCollection with IDs `west` and `east`. The other
source, distant point, next day's event and private notes stay out.

## Connect a MapLibre GL JS app

Capture the [bounding box](https://maplibre.org/maplibre-gl-js/docs/API/classes/LngLatBounds/#toarray)
when the user requests an export. With a tilted or rotated map this box
[can include points beyond the screen](https://maplibre.org/maplibre-gl-js/docs/API/classes/Map/#getbounds).

```ts
const view = {
  bounds: map.getBounds().toArray(),
  source: "markets",
  from: 1796083200,
  until: 1796169600,
}
```

1. Publish a closed `events.ndjson` beside the worker entry. Compute
   `snapshotId()` once at ingestion. Keep that version available until
   its pending requests finish. This sample handles one snapshot at a time.
2. In the app, authorize the source and every row and field the user could
   receive. Validate the selected bounds and time against their permissions.
   Store `approvedBytes(view, serverSnapshotId)` with the owner and a new
   globally unique server key. Keep the original bytes for all checks.
3. Mount `createDownload(lookup)` from [download.mts](download.mts) at an
   app-owned export URL. On each call authenticate the user, recheck access
   to that revision and return `{ key, input }` from your store or `null`.
   For saves check approval and CSRF too. The demo lookup is CLI-only.
   Use a bodyless POST once and GET the same URL to check or download.
   Only HTTP 200 carries the attachment. A GET never starts a worker.

Use trusted, unique event IDs and source names of 1–40 ASCII letters,
digits, underscores or hyphens. Times are nonnegative integer Unix seconds,
from inclusive and until exclusive. Use WGS84 longitude then latitude.
Bounds include their edges and accept a crossing like 170° to −170° or
170° to 190°. Keep map longitudes between −540° and 540°. The snapshot limit is 16 MiB, 150,000 UTF-8 JSON lines and
1,024 bytes per line. The 800-point cap keeps the result under the worker’s
256 KiB limit. Use another export path for larger files or live data.
