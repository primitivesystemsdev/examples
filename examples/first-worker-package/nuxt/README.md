# Let a Nuxt request finish before its CSV is ready

Save November’s export, stop Nuxt, then finish the work in a separate Node
process. When you restart Nuxt the same ID still finds the result. This
example uses 100,000 synthetic rows and one private SQLite file. For
[scheduled pickup](#let-a-separate-worker-pick-up-the-queue), the worker
can find the next request without receiving an ID from Nuxt.

Use Nuxt 4.7.1 with Node 24.24+ on 24.x or 26.15.1+ on 26.x. Run every
command from the same project root on macOS or Linux. Both processes need
one persistent local disk. Keep the installed package and the generated
`first-export/` directory there. A deployment of `.output/` alone, an edge
runtime or an ephemeral filesystem won't work.

## Add the module

**Already installed the module or created a worker?** Keep your installed
package, generated files and original disk together. If you tried saving,
[read the original receipt](#recover-a-missing-reply) before making changes.

For a new setup, install once from your Nuxt project root.

```sh
npm install --ignore-scripts --save-exact @primitivesystemsdev/first-worker@0.77.0
```

Include the module in the existing `modules` array in `nuxt.config.ts`.

```ts
export default defineNuxtConfig({
  modules: ["@primitivesystemsdev/first-worker/nuxt"],
});
```

The module registers two server auto-imports. It adds no endpoints and
starts no worker. Leave Nitro auto-imports enabled. Create the worker
once, before starting Nuxt. The command refuses an existing folder.

```sh
./node_modules/.bin/primitive-first-worker --init
```

Stay in the app root. Skip the terminal walkthrough printed by `--init`.
It uses the same November request as the route below. If you already ran
it, [read the receipt and check any existing file](#recover-a-missing-reply)
instead of saving again.

## Try one export locally

Use a private development app on loopback only. Put this temporary handler
in `server/api/november.post.ts` if that path is free. It accepts one fixed
synthetic request. An unconfirmed save or read returns HTTP 503 so a script
can stop without losing the status.

```ts
export default defineEventHandler(async event => {
  if (process.env.FIRST_EXPORT_DEMO !== "1" ||
      getRequestHeader(event, "host") !== "127.0.0.1:3000") {
    throw createError({ statusCode: 404 });
  }
  const action = getRequestHeader(event, "x-demo-action");
  if (action !== "save" && action !== "read") {
    throw createError({ statusCode: 400 });
  }
  const receipt = action === "save"
    ? await requestFirstExport("november", "2026-11")
    : await readFirstExport("november", "2026-11");
  if (receipt.status === "unknown") setResponseStatus(event, 503);
  if (receipt.status === "invalid") setResponseStatus(event, 400);
  return receipt;
});
```

Start Nuxt. Use a second terminal in the same project root for the
requests. Use curl with `--fail-with-body` so HTTP errors exit nonzero
and you still see the receipt.

```sh
FIRST_EXPORT_DEMO=1 ./node_modules/.bin/nuxt dev --host 127.0.0.1 --port 3000
```

```sh
curl -sS --fail-with-body -X POST -H 'x-demo-action: save' http://127.0.0.1:3000/api/november
```

Expect `{"status":"pending"}`. On an error or lost reply, [read the
receipt](#recover-a-missing-reply) instead of repeating the save.

### Finish the saved request

If it already succeeded, skip pickup. For `pending`, stop Nuxt and check
`node ./first-export/worker.mjs --help` from the app root.

**No `work-checked`?** In the original `first-export/` directory,
[check the saved row before pickup](https://github.com/primitivesystemsdev/examples/blob/0ce29e7ed5a92f4c15f442db94c3a0e7b4c6d3b3/docs/first-worker.md#save-a-csv-from-an-older-starter).
After a partial restore, older workers can report `pending` even when the
CSV is still in SQLite. Running `work` can overwrite it. Follow that guide
for pickup and saving the CSV.

If help lists `work-checked` and no worker is running, finish only the
original ID and month.

```sh
(cd first-export && node worker.mjs work-checked november 2026-11)
```

Start Nuxt again with the same command. Read the saved ID and month.

```sh
curl -sS --fail-with-body -X POST -H 'x-demo-action: read' http://127.0.0.1:3000/api/november
```

Expect `{"status":"succeeded","rows":100000}`. The receipt contains no CSV.
Verify the bytes and write a new file with the worker's helper.

```sh
(cd first-export && node save-csv.mjs november 2026-11 november.csv)
```

## Recover a missing reply

**Lost the route response?** With the same app and disk, use only the
`x-demo-action: read` command above. If Nuxt is stopped and you have the
original trusted worker, check from the app root without starting Nuxt.

```sh
(cd first-export && node worker.mjs status november)
```

Neither read queues work. Check the CLI receipt says `november` and
`2026-11`. Stop on a mismatch. Skip pickup for `succeeded`. On `pending`,
check for an active worker. If none is running, [finish the saved
request](#finish-the-saved-request) without submitting again.

Stop on `unknown`, even with an older handler that returns HTTP 200.
Check the original directory, database, ID and month.
If `first-export/worker.mjs` is missing, empty or a symbolic link, stop
new saves and restore the original worker on the same disk. Both 0.77.0 and
0.63.0 refuse a save in this state. The 0.58.0 module can still save.
The route can read an existing receipt even without the worker, so
`pending` alone doesn't tell you the worker can run.

A timeout can follow a commit. A missing database can also mean an
incomplete restore. Keep any SQLite sidecar files with the queue. A new
save can create another database. If you confirm the original queue and
choose to retry, keep the same ID and month. `invalid` means the ID or
month format was rejected before accessing the queue.

**Lost the file receipt?** With the helper generated by 0.77.0 or 0.63.0,
compare the existing file against the original export without rewriting it.

```sh
(cd first-export && node save-csv.mjs --check november 2026-11 november.csv)
```

Expect `"status":"verified"` and 100,000 rows. Stop on a mismatch.

The 0.31.0 helper has no `--check` option. Keep the original installation.
With `shasum` available, compare the existing file to the saved receipt.

```sh
(cd first-export && node worker.mjs status november && shasum -a 256 november.csv)
```

Only use the file if the receipt says `succeeded` for `november` and
`2026-11` and the two SHA-256 values match.

Remove the demo route afterward. The flag and host check are for local
testing only. In an application, authenticate and authorize every save
and read, and map the current owner to a stable, server-controlled ID and
month. Keep requests bounded. Each helper starts a short Node process to
access SQLite.

## Let a separate worker pick up the queue

With a new 0.77.0 worker, Nuxt can exit as soon as SQLite saves the
request. Only use scheduled pickup when **every** pending request in this
queue is approved, including older ones. To finish a specific request,
stay with `work-checked`.

Add this entry to the app's existing `scripts` if the name is free.

```json
{
  "export:next": "cd first-export && node worker.mjs work-next"
}
```

After the first confirmed save, have one scheduler run this command from
the app root on the same machine. Wait for each pass to exit before the next.

```sh
node --run export:next
```

Each pass finishes the oldest pending export or prints `{"status":"idle"}`
when none is waiting. It then exits. Keep the output private. If a pass
fails or its reply goes missing, pause the schedule. [Read the saved
receipts](#recover-a-missing-reply) for the IDs and months your app
approved. Another pass can start a different export.
