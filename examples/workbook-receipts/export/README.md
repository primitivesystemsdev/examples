# Download an Excel export after the tab closes

A customer approves the orders on screen, clicks Export and closes the tab
before the reply arrives. When they come back, GET checks for that exact
snapshot. They can download the same workbook twice without running the export
again, even if an order has changed since.

Keep quick exports inline. If you already have a queue, use it. For a first
worker, this example uses Primitive's local SQLite queue and typed-xlsx on one
machine. [The demo](demo.mjs) calls [a Fetch handler](handler.mjs) directly.
It opens no port and simulates sign-in.

## Try one approved snapshot

**Already tried saving?** Skip setup and POST. [Check the original](#check-the-original).

Use macOS or Linux, Node 24.24.0 or 26.15.1, npm 11 and a private persistent
disk. Review [the rows](orders.json), [the writer](orders.mts), the handler and
the demo. With permission to install the packages, start here in
`examples/workbook-receipts/export`. Stop on errors. Keep the new folder.

```sh
umask 077
mkdir "$HOME/orders-pickup" &&
cp demo.mjs handler.mjs orders.json orders.mts "$HOME/orders-pickup/" &&
cd "$HOME/orders-pickup" &&
npm install --prefix . --ignore-scripts --save-exact typed-xlsx@6.0.2 &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.94.0 --init --from './orders.mts#exportOrders' &&
cat first-job/job.json
```

Check that the job points to `./orders.mts#exportOrders`. Skip the generator's
separate `demo-1` exercise. To save this export, run the empty POST once.

```sh
node demo.mjs save
```

Expect `202 pending`. Close the terminal. The approved rows are now in the
queue. A worker can pick them up later.

## Check the original

Even if you missed the reply, use GET in the original folder on the same disk.

```sh
cd "$HOME/orders-pickup" &&
node demo.mjs read
```

- **202 pending** can also mean a worker is running. If so, wait and check
  again. Only when no worker is active, run the command below once for this
  approved snapshot.
- **200** with a byte count and SHA-256 means the file is ready. Skip the
  worker and download it.
- **Anything else** means stop. Check sign-in and approval for 404, the
  original rows and job definition for 409, and the original folder, snapshot
  and queue for 503. A missing reply or 503 can hide a save. Never POST to check.

```sh
node first-job/worker.mjs work-checked orders.north.nov-1 --input-file orders.json
```

After `succeeded`, run two GETs. Both return the file. Only the second writes
it to disk and it refuses to overwrite an existing file.

```sh
node demo.mjs read &&
node demo.mjs download
```

Check that both lines start with 200 and have the same length and SHA-256.
Open `orders.xlsx`. The Orders sheet shows A12, Ada and 39.50. For another
check, `node demo.mjs read` leaves the file alone.

## Connect your app

Mount `createOrdersHandler` at `/exports/<revision>/orders.xlsx` on your Node
server. Supply a fixed trusted `origin` such as `https://shop.example`, without
a trailing slash. Use a same-origin empty POST and GET on that path. Keep
session and CSRF checks, request deadlines and rate limits in the app.

- `signedInCustomer(request)` returns the customer ID from the verified session
  or `null`. Never accept an owner or queue key from the browser.
- `approvedSnapshot(customer)` returns the one currently authorized record or
  `null` if missing or withdrawn. At approval, store `customer`, `revision`,
  the exact JSON bytes as `input` and their SHA-256 hex digest as `sha256`.
  Keep this record immutable. Give changed rows a new revision and URL.
  Use 1–24 lowercase letters, digits or hyphens for each ID. The URL must
  match the approved revision. Access is checked again before download.

Keep the generated files and dependencies with the original queue. The demo
uses trusted, non-sensitive data only. The worker limits JSON input and result
to 256 KiB each. This handler caps the workbook at 180 KiB before base64
encoding. For larger reports, stream to private storage and save an object key.
Check access again before serving it.
