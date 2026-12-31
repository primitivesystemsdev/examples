# Export 1,001 posts from a five-row page

**Already tried to save in the terminal?** Run `node demo.mjs read` beside the
original `first-job/`. In the new ZIP that’s `grid-export/examples/react-admin-export/`.
Keep the original disk. Don't run setup or save again.
If a check fails, verify the folder and request ID before doing anything else.

## Try AG Grid or Refine offline

[Download `grid-export.zip`](https://github.com/primitivesystemsdev/examples/releases/download/grid-export-ebe61b6d/grid-export.zip).
Check its SHA-256 before extracting. Stop if it differs.

```text
fdda45da1bf66a5dc3dcaa8a3b878d217a12b8c43bad1767d583fdb5542bf9d9
```

Follow `grid-export/README.md` using Node 24.24+ on 24.x or 26.15.1+ on 26.x.
Try both adapters without npm or a browser. Then save one export, close the
terminal and recover all 1,001 rows.

## Earlier React-admin and MUI download

The rest of this guide is for [`react-admin-export.zip`](https://github.com/primitivesystemsdev/examples/releases/tag/react-admin-export-be95466f).
Its demo runs from the extracted folder and needs npm for initial setup.

The [grid adapter](mui/report.mjs) returns five synthetic posts. The
[provider](provider.mjs) requests the whole month in descending ID order.
The [route](route.mjs) writes to a real local SQLite queue. The demo drops
the POST reply, so the provider checks once by GET. The fixed owner and
requests are simulated in memory. No server, UI, account or hosted run is needed.

## Set up once

Use Bash or Zsh on macOS or Linux with npm 11 and Node 24.24+ on 24.x or
26.15.1+ on 26.x. Open the extracted folder containing [demo.mjs](demo.mjs)
and [posts.mjs](posts.mjs) on a private persistent disk. Review the files.
For a fresh copy only, with permission to download the npm package, run

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --init --from './posts.mjs#exportPosts'
```

Stop on any setup error. Skip the printed `demo-1` example. Keep the generated
`first-job/` here. The remaining steps work offline.

## Save once, close the terminal and recover

```sh
node demo.mjs save
```

Expect five visible rows, POST 202, GET 202 and `Requested posts-2026-11-DESC`.
Close the terminal. In a new one in the same folder, check the saved request.

```sh
node demo.mjs read
```

Expect GET 202 and `posts-2026-11-DESC pending`. Only if pending and no
worker is running, run this one job. The queue key includes the demo owner.
Keep the exact JSON bytes, including the order and absence of a final newline.

```sh
printf '%s' '{"month":"2026-11","order":"DESC"}' |
  node first-job/worker.mjs work-checked published-v1.demo.2026-11.DESC --timeout-ms 30000
```

Expect `succeeded`. If the worker times out or you lose its reply, read the
same request first. To verify all 1,001 rows and save a new file, run

```sh
node demo.mjs read posts.csv
```

Look for GET 200, `1001 rows`, first row `1001,Post 1001,2026-11`, last row
`1,Post 1,2026-11` and `Saved posts.csv`. Omit the filename to check only.
If the file already exists, choose a new name for the read. Never save the
request again to download another copy.

## Connect an app

Use the [MUI Community grid](mui/PostsGrid.jsx) with the
[MUI setup](https://github.com/primitivesystemsdev/examples/blob/main/examples/react-admin-export/mui/README.md)
or the [React-admin toolbar](https://github.com/primitivesystemsdev/examples/blob/main/examples/react-admin-export/README.md#wire-it-into-an-app).
For an existing queue, skip setup. Mount the handler at `/exports/:id` on
your server and authorize the signed-in account, action and month on every
request. Protect POST against CSRF. Never use the fixed demo owner in an app.

The server and worker need the same private disk outside the web root.
For changing data, freeze an authorized snapshot with its own ID at save
time, escape CSV cells safely and keep the inline JSON result below 256 KiB.

The download includes the MIT license in `LICENSE`.
