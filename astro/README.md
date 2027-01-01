# Start a background link review from an Astro Action

An editor wants to find two related articles that have no link between them. A form starts the check. The editor can browse the site and return to the result, even if the job service accepted the request and lost its reply. No browser JavaScript is required.

**Already started a SQLite review?** [Check the original result](#lost-the-reply-or-the-browser-session) before setup. Keep the same folder and session.

## Try it locally

Use Node 24.20+ on the 24.x line. The full form also needs npm 11. This local review needs no account, key or credit.

Choosing your first worker? [Time the calculation](#does-this-site-need-a-worker) before installing app dependencies.

<!-- ASTRO:REMOVE:START -->
For the timing check, [get the current template](#get-the-current-template). The older ZIP only includes the in-memory demo.

### Recover a receipt without installing Astro

Download [astro-link-review.zip](https://github.com/primitivesystemsdev/examples/releases/download/astro-offline-d71ef703/astro-link-review.zip) into an empty directory. From there, verify and extract it with `shasum` and `unzip`.

```sh
printf '%s  astro-link-review.zip\n' '2386919113c1c8f6ec11ad14225a9f60d1d840b9ae526c1ce657d54bf41556a7' |
  shasum -a 256 -c - &&
  test ! -e astro-link-review &&
  unzip -qn astro-link-review.zip
```

Stop on error. Review `astro-link-review/START.md` and the code, then run

```sh
node astro-link-review/astro/offline.mjs
```

The exercise uses this app’s server logic, TypeScript job and locked SDK. Sessions and HTTP responses stay in memory. Two reads leave the missing receipt alone. Explicit recovery finds one pending run, then **Night portraits ↔ A steady portrait**. A separate session stops at HTTP 429.

### Get the current template

Already extracted the ZIP and only want to try the form? Run `cd astro-link-review/astro` and [skip to the form](#run-the-astro-form). The full form test drops a real loopback connection.

To create a new app, start outside any npm workspace with `astro-link-report` unused. [Create Astro](https://github.com/withastro/astro/tree/main/packages/create-astro) downloads this [community template](https://github.com/primitivesystemsdev/examples/tree/main/astro) from GitHub.

```sh
npm create astro@5.3.3 astro-link-report -- --template primitivesystemsdev/examples/astro --no-install --no-git --skip-houston &&
  cd astro-link-report
```

Already in a checkout of the examples repository? Skip creation and run `cd astro` from the repository root.

<!-- ASTRO:REMOVE:END -->
Create Astro removes the `private` flag when it names your app. If you generated the app, add `"private": true` back to `package.json` to prevent accidental npm publication.

### Does this site need a worker?

Use the current [GitHub template](https://github.com/primitivesystemsdev/examples/tree/main/astro) with Node 24.24+ on 24.x. The offline ZIP lacks this check. From the template directory, review [the check](check-pickup.mjs) and [the calculation](jobs/link-review.ts), then run

```sh
node check-pickup.mjs --measure
```

The six articles make 15 possible pairs. Look for `"sharedTopics":3` and `"simulatedPickups":1`. The check loses a reply, reads the saved result and removes its temporary receipt. It uses a simulated queue and runs the calculation once on your machine.

For a realistic comparison, [replace the article summaries](#add-the-form-to-an-existing-astro-site) in a fresh copy and repeat the check. A `null` topic count means no pair qualified. `calculationMs` measures one calculation. Allow time for loading articles and serving the response under load.

Keep a short, cancellable review inline. If the editor needs the result after a restart, [try a separate worker](#finish-a-review-while-astro-is-stopped). To explore a lost reply in the browser with the original sample, continue below.

### Run the Astro form

From the app directory, install the locked dependencies and start the review. The install downloads packages and replaces local `node_modules`.

```sh
npm ci --ignore-scripts --include=dev --include=optional &&
  npm run dev
```

`npm run dev` builds once and starts [the local server](serve.mjs), which supplies the job service to the Action. Restart it after edits. To check the app without starting the interactive demo, run `npm run build && npm test`.

1. Open the printed loopback URL. Select **Start link review**. The local HTTP service starts a job and deliberately drops its first reply.
2. Select **Browse articles**, then **Return to link review**. GET requests never submit work. You should still see **Recover this request**.
3. Select **Recover this request**. The action repeats the original key and input. After three seconds, select **Check status** if needed. Expect **Night portraits ↔ A steady portrait**. The pair shares three topics. The first two articles also share three, but already link to each other.

The [test](check.mjs) submits the compiled form over loopback using the real SDK. It checks two identical submissions, one run, a separate session, rejected results and a capacity limit. The [fixture](fixture.mjs) delays the actual calculation for navigation. Both run in the same Node process. Stopping it discards the simulated service. An HTTP 429 stops submissions for that session.

## Finish a review while Astro is stopped

Use the current GitHub template with `queued.mjs`, `check-edition.mjs` and
`finish-review.mjs`. You need Node 24.24+ on 24.x and a private disk that
survives restarts. Use a directory only you can read. On Windows, check
permissions yourself. The pickup helper only checks Unix file modes.
The offline ZIP only includes the in-memory demo.

For your own edition, start in a fresh copy. Before building, replace the
[article summaries](src/lib/notes.mjs) with a [stable snapshot](#add-the-form-to-an-existing-astro-site).
You can change how [the job](jobs/link-review.ts) ranks unlinked pairs
with at least two shared tags. Keep the calculation self-contained and
preserve the input and result shapes.

Before installing anything, review the articles and job and run
`node check-pickup.mjs` from the app directory. It runs your calculation
locally, simulates a lost reply and checks that the saved result can be
read without another pickup. A review with no matching pair is valid.
The check uses a temporary receipt and simulated queue.

After the locked install, run `npm run build` and use the edition check
below. `npm test` expects the original articles, ranking and reviewed
upload digest.

Stop the demo server if it’s running. Review the
[SQLite adapter](queued.mjs) and [calculation](jobs/link-review.ts).

For a new queue only, with `first-job-links` unused, run these from the app
directory. The first command can download First Worker from npm.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.49.0 --init --from './queued.mjs#review' --name links --separate-state &&
  node first-job-links/worker.mjs check-module
```

Stop on error. After `{"status":"loaded"}`, [preview this edition](check-edition.mjs).
This runs your trusted calculation locally without opening the queue.

```sh
node check-edition.mjs
```

The sample prints `{"count":6,"best":{"a":2,"b":4,"shared":3}}`.
For your own articles, check the two zero-based positions and the shared
tag count, or `"best":null` if there’s no match. Stop on error or a mismatch.
Confirm `first-job-links/state/` is new and on the intended disk. Prepare it once.

```sh
node first-job-links/worker.mjs prepare-state &&
  node queued.mjs
```

1. Open the printed URL in a fresh browser session. Click **Start link review**. Under **Review queued**, copy the `node finish-review.mjs …` command. Stop Astro with Ctrl+C.
2. With no other worker running, run the copied command in the original app directory. It checks the pending request and runs only that review with the saved input. Avoid `work-next`, which can pick up an older request.
3. To see the result without restarting Astro, append `--check` to the copied command. For the sample, expect `"left":"Night portraits"` and `"right":"A steady portrait"`. An edition with no match returns `{"pair":null}`. To see the page, run `node queued.mjs` again and open the new URL in the same browser session.

### Lost the reply or the browser session?

Keep the command private. If you ran it and lost the reply, append
`--check` first, even if the browser session expired. This reads the
original result without submitting or picking up work. A pending result
can mean a worker is still running. Check for an active worker before
deciding whether to finish that same request.

Keep `.link-review-receipts/` private alongside `first-job-links/`.
Before running the calculation, [the pickup command](finish-review.mjs)
saves the local run ID there. The check matches the code to the edition,
worker and ID, then verifies the input and result through the local client.
It cannot recover a finished job picked up without this receipt. If the
receipt is missing, check the original folder and browser session. A new
request won't retrieve the old result.

If no pickup command appears for a pending SQLite review, check that
you built the current template. Keep the original queue and avoid a blind pickup.

Keep the same installation, source, queue and cookies. The local session
lasts up to an hour and reinstalling dependencies can remove it. If a tab
says the form is out of date, check status in the original session. A fresh
session’s **Start link review** creates a separate job. If the
receipt is missing, keep the original session and check the disk. If the form
says recovery sends the input again, stop. That older build can submit a
second job on a replacement disk.

When the form says “without starting another”, **Recover this request**
looks up the original SQLite ID and checks the saved input. If the receipt
is still missing, locate the original queue before checking again. Never
rerun setup or prepare the queue on restart.

## Add the form to an existing Astro site

1. Use on-demand rendering, an adapter and [Astro sessions](https://docs.astro.build/en/guides/sessions/). See [the Node configuration](astro.config.mjs). Plain HTTP and its cookie setting are for loopback only. Keep origin checks enabled and use secure cookies on HTTPS.
2. Replace the six [article summaries](src/lib/notes.mjs) with a stable, sorted snapshot of your collection. Map each tag and link to an integer. Keep titles, URLs, drafts and credentials on your server. Review the numeric graph for sensitive relationships before sending anything. The [job](jobs/link-review.ts) accepts 2–1,000 pages and up to 12 tags and 12 outgoing links per page. Keep inputs under 256 KiB. It checks every pair and breaks ties by page order. Small sites can call the same function locally.
3. Copy the [form and 303 redirect](src/pages/index.astro) and the [form action](src/actions/index.ts). The [server logic](src/lib/report.mjs) saves the request key on the initial page view. Keep `prerender = false` on the form page even if your articles are static. Keep the hidden field so an old recovery form cannot start a new request in a replacement session. Only a POST submits. A GET with a saved receipt reads one run. It checks the job, version, edition and returned pair before displaying local titles. It does not independently prove a global maximum.
4. For a shared site, authenticate the editor and check current collection access before every action and read. Persist the snapshot, target, owner, unique key and run ID together in shared storage. Use a conditional update to prevent concurrent tabs from overwriting a receipt. The local session is for one editor and one edition at a time.

### Preview the upload offline

This optional step needs macOS or Linux on x64 or arm64. The install above includes the pinned builder and platform binary. Follow the [signed 0.2.0 installation guide](https://primitivesystems.dev/docs/install) in a separate `tool/` project next to the app directory. Keep the archive SDK with the CLI there and the npm SDK in the app. Skip `init`. From the app directory with no account configuration, check the existing worker.

```sh
../tool/node_modules/.bin/primitivectl validate jobs/link-review.ts --json
```

Expect an offline preview of just `jobs/link-review.ts` and `jobs/link-review.json`, with a 120-second timeout and two attempts. For this unchanged example the 867-byte bundle has SHA-256 `61ffa30281cf51544596bf19b72f8ddf044cfab48c852aed57fe9d28f40fd560`. The separate `bodyHash` also covers the input schema and settings. Stop here. Validation saves a local plan. Ignore the suggested deployment command. A preview does not run the worker or authorize an upload.

## Optional hosted service

### Deploy the link review for the first time

Keep [serve.mjs](serve.mjs) local. Use the verified CLI and app from the
[offline preview](#preview-the-upload-offline). Review the [job](jobs/link-review.ts)
and [manifest](jobs/link-review.json) against the [runtime limits](https://primitivesystems.dev/limits).
The worker has no outbound network access.

For a first upload, choose an empty development project in an eligible
workspace with credit. If you already tried to deploy, check that project's
versions in the [console](https://primitivesystems.dev/console) before making
another plan. A lost reply can leave a version active.

From the app root, use a private shell with tracing off. Set
`JOBS_PROJECT_ID` to the project ID from Settings. Have your secret manager
export a **Read and deploy** key as `JOBS_API_KEY` in that shell only.
Keep it out of Astro, files and chat. Stop on any error.

```sh
review_cli() {
  : "${JOBS_API_KEY:?Missing deployment key}"
  JOBS_API_URL=https://primitivesystems.dev ../tool/node_modules/.bin/primitivectl "$@" \
    --project "${JOBS_PROJECT_ID:?}" --environment development --json
}
review_cli doctor --connect && review_cli jobs
```

Confirm the workspace, project, development environment, key expiry and
scopes. Continue only with an empty job list. Skip `init`.

```sh
review_cli deploy --dry-run jobs/link-review.ts
```

Confirm the same project and development environment. Compare both files,
limits, `digest` and `bodyHash` with the offline preview. Only with approval to upload and activate `link-review`,
set `deploy_plan` to the unexpired `planId` from this **deploy dry run**.
Never use the ID from `validate`.

```sh
review_cli deploy --apply "${deploy_plan:?}"
```

Look for `active` and the reviewed digest. Save the returned `versionId`
for the server’s `version` below. If the reply is missing, check the console
instead of deploying again. Close the deployment shell. This deploys only
the worker. The Astro demo stays local.

### Connect the site after deployment

Before a run, confirm approval to spend and check [credit and project
budget](https://primitivesystems.dev/pricing). The initial hold is 360 seconds
per run, or (120 seconds + 60 seconds) × 2 attempts. If approval covers only
a specific version, stop before submitting.

After authorizing the editor on each request, pass a fresh result of `await hosted({ apiKey, workspaceId, projectId, version })` from [service.mjs](service.mjs) as `locals.jobs` in your server middleware. Supply trusted server configuration and a development key with only read and run scopes. The helper checks project identity, scopes, active version, timeout, attempt count, bundle digest and input schema. If you change the job, review the manifest and update `reviewedDigest` in the helper from the fresh preview’s top-level `digest`. Keep that value independent of the server response.

Do not cache the helper result. SDK 0.2.0 submits by name. A version switch between the check and submission can still cost credit, so coordinate deployments with submissions. No form field selects the service, key, job or run.

If the submission reply is lost and you have the run ID,
[check that run](https://primitivesystems.dev/guides/idempotency). Without an ID,
retry only while a first billable run is still approved. Keep the original
project, environment, job, idempotency key and exact input. Only SQLite
can recover the missing receipt here by lookup alone.

The hosted configuration test rebuilds this single-file job locally and uses synthetic service responses. The [Astro Actions guide](https://docs.astro.build/en/guides/actions/) covers adding this POST and redirect pattern to other forms.
