# Try a JavaScript function before setting up a queue

**Already submitted or unsure?** Stop here and don't resubmit. [Check whether the original request saved](first-worker.md#did-my-request-save).

Run one CommonJS function in a separate Node process before deciding whether you need a queue. Use macOS or Linux, Bash or Zsh, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Direct `.js` and `.cjs` entries need the pinned 0.103.0 release.

## Create a small app

Start in a private folder outside any existing app. This creates `first-worker-js/` and stops if that path is already taken.

```sh
(umask 077 && mkdir first-worker-js && cd first-worker-js && set -C &&
printf '%s\n' '{"private":true,"type":"commonjs"}' > package.json &&
printf '%s\n' '{"budgetMs":200,"durationsMs":[120,260,200,340]}' > sample.json &&
printf '%s\n' '{"overBudget":2}' > expected.json &&
cat > report.cjs <<'JS'
function buildReport({ budgetMs, durationsMs }) {
  return { overBudget: durationsMs.filter(ms => ms > budgetMs).length };
}
module.exports.buildReport = buildReport;
JS
) && cd first-worker-js
```

## Check the input before loading the report

Approve the npm download, then run this in the new folder.

```sh
npx --yes --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.103.0 --try-function './report.cjs#buildReport' < sample.json
```

Expect exit 0 and `"mode":"review"`. The check reads the entry and sample but doesn't load your module or confirm that the export exists. `entrySha256` covers only `report.cjs`. Review its imports separately.

## Run one trusted trial

Read the entry and everything it imports. They run with your permissions, so use only pure code and synthetic input. Once you approve execution, run this once.

```sh
npx --offline --yes --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.103.0 --try-function './report.cjs#buildReport' --run-trusted --timeout-ms 5000 --expect-file expected.json < sample.json
```

Expect exit 0, `"after":"succeeded"` and `"resultMatches":true`. The output leaves out the answer itself. A mismatch exits 1.

The trial removes its temporary queue when it finishes. If it is interrupted, check for a leftover `.first-worker-try-*` folder and keep it private.

## Use your own function

- **Export a name Node can see.** Node scans CommonJS source for export names before running it. `module.exports.buildReport = buildReport` is easy to detect. A bare `module.exports = buildReport` has no `buildReport` name, and a computed `module.exports[name] = buildReport` can be missed.
- **Check the file type.** `.cjs` is always CommonJS. `.js` follows `type` in the nearest `package.json`. Use `"commonjs"` for this syntax. With `"module"`, write `export function buildReport` instead.
- **Skip `then` and `default`.** A dynamic import can call an exported `then` function as if the module were a promise. For CommonJS, `default` is the whole `module.exports` value. Choose a descriptive named export.

## Decide what comes next

You haven't created a persistent queue. If the work must survive a closed tab or an app restart, continue with [planning a worker](first-worker.md#try-the-report-in-your-app) using the same `'./report.cjs#buildReport'` and your own sample. Hosted staging accepts only standalone `.ts` or `.mts` entries, so a passing JavaScript trial can't be staged as is.
