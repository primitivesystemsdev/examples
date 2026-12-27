# Can my Hono forecast run on a serverless host?

If the app and worker share one private, persistent disk, you can keep the [local queue](README.md). On a host that discards files between requests, that queue could disappear. This forecast needs only three numbers. You can compare it with a separate job before deciding where to run it.

## Reuse the finished request

Use the `forecast-worker/` from the [manual visit steps](README.md#try-it-on-one-private-disk). A successful quick rehearsal removes its temporary queue. If that’s all you ran, finish the manual steps first.

Stop the worker. Use Bash or Zsh in the original Hono directory beside [visit.mts](visit.mts) and `forecast-worker/`.

```sh
unset forecast first
folder=$(cd ./forecast-worker && pwd -P) &&
visit=$(node visit.mts read) &&
printf '%s\n' "$folder" "$visit" &&
test "$visit" = '200 succeeded, 6.23% stockout risk' &&
answer=$(node "$folder/first-job/worker.mjs" result-checked bf7385b4635e49938898853697a583d2 < "$folder/sample.json") &&
printf '%s\n' "$answer" &&
test "$answer" = '{"trials":10000,"stockouts":623,"totalShortfall":9774}' &&
forecast="$folder"
```

Check the printed directory. On `202 pending`, follow the [pickup instructions](README.md#try-it-on-one-private-disk). Stop on any error or mismatch. Don’t POST again. This sets `forecast` only after both answers match. In a new shell, repeat this read and the tool selection below.

## Compare the calculation locally

**First Worker 0.49.0 installed in this app or workspace** — resolve it once. Stop if any check fails.

```sh
unset first
manifest=$(cd "${forecast:?}/.." && node --no-global-search-paths -p 'require.resolve("@primitivesystemsdev/first-worker/package.json")') &&
test "$(node -p 'require(process.argv[1]).version' "$manifest")" = 0.49.0 &&
test -x "${manifest%/*}/examples/first-worker.mjs" &&
first="${manifest%/*}/examples/first-worker.mjs"
```

**Manual checkout with npx** — skip the block above. In the next two commands replace `"${first:?}"` with `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.22.0`. Get permission first. npm may download and execute the package.

Keep `forecast-worker/` private. This example [ignores it in Git](.gitignore). If the comparison already printed `"matchesSavedResult":true` for this unchanged stage, [resume at preview](#preview-with-the-signed-cli). Keep existing files. For a fresh comparison, use a new folder name throughout.

```sh
(umask 077 && cd "${forecast:?}" &&
  "${first:?}" --stage-job bf7385b4635e49938898853697a583d2 measure review < sample.json &&
  cat review/jobs/*)
```

**Stop and read all three files.** The next command runs them with your permissions. Continue only if you trust the code.

```sh
(cd "${forecast:?}" &&
  "${first:?}" --compare-job review < sample.json)
```

Continue only on `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. This verifies one input locally. Keep `comparison.json` private.

## Decide where to run it

Keep a quick calculation in the request. If the work needs database access, secrets or outbound calls, keep those operations in the app or a worker you control. For a longer, self-contained calculation, preview the bundle and budget first.

### Preview with the signed CLI

In the same shell, go straight to [Check the npm forecast](../bring-a-job/README.md#check-the-npm-forecast). Keep `forecast` and skip the other examples’ `demo-1` and `route-demo-1`. If you renamed `review`, adjust `stage` in both blocks.

Use Node 24.24+ on 24.x, npm 11 and the verified CLI 0.2.0. For `--check-preview`, keep `"${first:?}"` for the installed 0.49.0. With npx, switch to `@primitivesystemsdev/first-worker@0.25.0` as shown there. Expect both offline previews to match all three files. The optional one-cent check compares an estimate only.

**Stop here.** Ignore any apply command in the offline preview. These local builds do not confirm a deployment target.

### Before a hosted trial

A hosted trial is a new job. [Check the development target, files and cost](../bring-a-job/README.md#connect-the-app) before approving an upload and activation. [Save the trial](../bring-a-job/FORECAST.md#save-the-trial) in a shared database with the owner, target, exact input, full saved answer and stable request ID. Get separate approval to spend. If the submit reply is lost, check that same app request ID. The local queue key cannot retrieve a hosted run.

The [local Hono route](routes.mts) reads SQLite. Use a separate [read-only Hono route](HOSTED.md) to compare that saved run with the local answer. You can try the route with a simulated service before deploying anything.
