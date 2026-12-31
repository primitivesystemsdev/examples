# Which steps could stop dispatch on a Miro process map?

A warehouse has one review desk and two packing lines. Check which outages
would cut the route from intake to dispatch, using the map as you saved it.

**Already tried to save `map-1`?** In the original directory on the same disk,
check the unchanged file and worker first. This never submits or runs a job.

```sh
node first-job/worker.mjs confirm map-1 --input-file diagram.json
```

[Follow the saved status](#finish-a-saved-audit). Stop on a conflict, missing
status or error and check the original files and queue.

## Try the sample offline

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. From a fresh copy of this
directory, create `diagram.json` once and [check the routes](audit.mjs).
No account or install is needed.

```sh
node snapshot.mjs
node audit.mjs
```

Intake (`100`) can reach dispatch (`500`). Losing review (`200`) alone
cuts that route. Either packing line can handle dispatch. Losing both
(`300` and `400`) also stops dispatch. The audit counts pairs where each
step alone has a fallback and shows up to five examples. One free line is
skipped. If `connected` is false, check the endpoints and skipped lines.

[Watch the 32-second sample](process-map.mp4) to see which paths break and
how to recover the same result after closing the terminal.

## Capture a board in Node or Next.js

Use your server's configured [Miro client](https://github.com/miroapp/api-clients/tree/401250420cef2d858a9f9dbfef0fac0a9af666e6/packages/miro-api)
(`Miro` from `@mirohq/miro-api`) with `boards:read`. In Node.js, pass
the signed-in user's key from your OAuth store and the board and item IDs
your app approved for that user. Keep tokens on the server.

```js
import { snapshot } from "./snapshot.mjs";

export async function captureMap(miro, userId, { boardId, startId, finishId }) {
  const board = await miro.as(userId).getBoard(boardId);
  const graph = await snapshot(board, startId, finishId);
  return Buffer.from(JSON.stringify(graph));
}
```

Pause edits while [capture](snapshot.mjs) reads up to 512 connectors.
Use maps where arrows represent available routes. The audit follows attached
arrows with a `none` start cap and a `stealth`, `rounded_stealth` or `arrow`
end cap. Check the skipped count against the board. Labels have no effect.

Call `const bytes = await captureMap(miro, userId, approved)` once.
It returns the endpoint IDs, arrows and skipped count as JSON bytes. It
writes no file and queues no work. Keep the bytes private and recheck
access before showing results.

For the CLI, save those bytes from a local Node script in a fresh private
copy per request, outside the web root. Keep the path fixed.

```js
import { writeFile } from "node:fs/promises";

await writeFile("diagram.json", bytes, { flag: "wx", mode: 0o600 });
```

## Queue a larger audit

Keep the sample inline. If checking every pair slows a request, use a
separate process on one persistent disk. For a fresh job with no `first-job/`,
review `audit.mjs` and `diagram.json`. From this folder in the full checkout,
run `node ../first-worker.mjs --init --from './audit.mjs#audit'`.

For the synthetic sample alone, you can also use npm 11 in an isolated
environment without credentials or board access. This downloads and runs
the generator. Review the package first. The worker itself runs offline.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.85.1 --init --from './audit.mjs#audit'
```

Review the generated files and skip the printed demo. Save the approved
request once. The commands below use the same directory and disk.

```sh
node first-job/worker.mjs request map-1 --input-file diagram.json
```

## Finish a saved audit

Even if the terminal closed before you saw a reply, run `confirm` at the
top. For `pending`, make sure no worker is active before running one
approved pickup. Confirm again after the attempt.

```sh
node first-job/worker.mjs work-checked map-1 --input-file diagram.json
```

For `succeeded`, skip pickup and read the saved answer.

```sh
node first-job/worker.mjs result-checked map-1 --input-file diagram.json
```
