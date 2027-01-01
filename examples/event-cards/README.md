# Render two social cards in a Node.js worker

One event announcement needs a wide image for the link preview and a
square one for the post. Save the title, date and venue together, close the
terminal, then render both cards from that same input.

Already requested `workshop-1`? [Check the original request](#check-the-original-request)
in the same folder. Keep `first-job/` and the original files.

For a single event you can call [renderCards](./render.mjs) directly.
If you already run a queue, use that function in your worker. Use the
SQLite example below when the request has to survive a restart and both
processes share a private, persistent local disk.

## Save one event

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11 on macOS or Linux.
Start in a private copy of this folder. The first command downloads
React, Takumi’s native renderer and Primitive’s worker generator.
Review [the inputs](./event.json), [the renderer](./render.mjs) and
[the locked dependencies](./package-lock.json) before continuing.
You don't need an account or a web server.

```sh
npm ci --ignore-scripts --no-audit --no-fund &&
  npm run create-worker
```

Check that `first-job/job.json` names `./render.mjs#renderCards`.
Skip the generator’s separate demo. The first command below imports
the renderer. The second saves the exact bytes of `event.json`.

```sh
node first-job/worker.mjs check-module &&
  node first-job/worker.mjs request workshop-1 --input-file event.json
```

Expect `loaded`, then `pending`. Close the terminal. Keep the event,
renderer and installed packages unchanged.

## Check the original request

From the same folder in another terminal, run this even if you never
saw a receipt.

```sh
node first-job/worker.mjs confirm workshop-1 --input-file event.json
```

- `succeeded` means the pair is ready. [Write the files](#write-the-files).
- `pending` means the result hasn’t been saved. If no worker is active,
  run the command below once and check again, even after a lost reply.
- On a conflict, missing request or error, stop. Check the original folder
  and the exact file you submitted. Even a whitespace edit changes the input.

```sh
node first-job/worker.mjs work-checked workshop-1 --input-file event.json
```

## Write the files

After `succeeded`, [publish.mjs](./publish.mjs) verifies the input
and result and writes two WebP files locally.

```sh
node publish.mjs
```

Open `public/workshop-1/wide.webp` (1200 × 630) and
`public/workshop-1/square.webp` (1080 × 1080). The command can restore
a missing image. It stops if an existing file differs. Review both before
you ship them. For Next.js, copy just the two images to a new
`public/workshop-1/` in your app before building. Keep the queue private.

The saved result contains both images as base64 in one JSON object.
This event took about 39 KB on an Apple silicon Mac. Keep the whole
encoded result within 256 KiB. For larger galleries, keep the images in
your own storage and return small references instead.
