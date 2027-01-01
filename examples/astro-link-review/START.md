# Should an Astro link review run in a worker?

Six articles, 15 possible pairs. An editor wants to find two articles that
share topics but don’t link to each other. Try the calculation, then see if
you can close the caller before the review runs.

**Already started or lost a reply?** Run `node trial.mjs check` in the original
folder first. Never repeat `save`. Keep `.link-review-receipts/` and
`first-job-links/state/` together on the original disk. If the check fails,
stop and locate the original files.

Use Node 24.24+ on 24.x on macOS or Linux. Extract into an empty private
folder on a persistent local disk. Review the code and run each command
from the extracted `astro-link-review` folder. Stop on error. No install,
account or server is needed.

## Time the calculation

```sh
node check-pickup.mjs --measure
```

Look for `"sharedTopics":3` and `"simulatedPickups":1`. The queue here is
simulated. `calculationMs` times one real calculation on the sample. It
excludes loading articles and serving the page. Keep a short review inline
if losing it is fine.

## Close the caller and pick up the saved review

For a new trial only, save one request to SQLite. This uses the Astro
example’s queue adapter with a command-line caller in place of the form.

```sh
node trial.mjs save
```

Once you see **Review queued**, the command exits. You can close the terminal.
Return to this same folder and check the private receipt.

```sh
node trial.mjs check
```

Expect **Review pending**. A pending review might already be running.
Only when no other worker is active, finish it once in a separate process.

```sh
node trial.mjs finish
```

Read the result after the worker exits.

```sh
node trial.mjs check
```

**Night portraits** and **A steady portrait** share light, portrait and tripod.
Repeat `check` to read the same result without running the calculation again.
One worker and one private disk are enough for this trial. A crash during
calculation can leave work pending, so keep the function safe to repeat.

## Source and license

The [Primitive examples](https://github.com/primitivesystemsdev/examples)
supply the source. The included MIT license covers `START.md`, `trial.mjs`,
`package.json` and the four files under `first-job-links/` from `examples/`.
The unchanged files from `astro/` are outside that grant. These are
`check-pickup.mjs`, `finish-review.mjs`, `queued.mjs`, `jobs/link-review.ts`,
`src/lib/notes.mjs` and `src/lib/report.mjs`.
