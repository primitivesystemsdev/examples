---
name: first-javascript-worker
license: MIT
description: Test a slow JavaScript report before adding a first Node.js background worker. Use only for an existing pure .js or .cjs function with a named export, a known JSON answer and no queue. Skip TypeScript, CSV delivery, live queries and recovery.
---

# Can this JavaScript report run outside the request?

Check one synthetic case locally with Primitive Systems’ First Worker CLI. Leave the route, source and package settings unchanged.

**Already submitted, interrupted or unsure?** Stop before downloads or trials. Check the original records read-only with the same owner, ID, revision and input bytes. Never resubmit to check.

If a worker or queue exists, leave it in place and stop. Choose a pure function that takes one JSON value and returns JSON. Skip live queries and file writes.

## Identify the export without loading it

Work in the trusted, private, writable package that owns the report. Use macOS or Linux, Bash or Zsh, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x.

Suppose your existing `./src/report.cjs` counts requests over budget.

```js
function buildReport({ budgetMs, durationsMs }) {
  return { overBudget: durationsMs.filter(ms => ms > budgetMs).length };
}
module.exports.buildReport = buildReport;
```

- **`.cjs` always uses CommonJS.** Node recognizes the literal assignment above. A bare `module.exports = buildReport` has no named export. Node can miss computed names.
- **For `.js`, check the nearest `package.json`.** With `"type":"commonjs"`, use the pattern above. With `"type":"module"`, look for `export function buildReport`. Without a type, Node can detect ES module syntax. Stop if unsure.

Substitute your quoted path and name in both commands, e.g. `'./src/report.js#buildReport'`. The CLI rejects `#default` and `#then`. Skip a module with a callable `then` even when selecting another export. Dynamic import can invoke it. Don’t use `import()` or `require()` to check.

## Check the sample without running the report

Work out the answer by hand. Here only 260 and 340 exceed 200. Adapt both values to your function. With permission, create `sample.json` in the package root. Save `expected.json` only for a trusted trial. Use new private files, no symlinks or overwrites. Keep samples out of Git. The entry, input, expected answer and result each have a 256 KiB limit.

| File | Synthetic JSON |
| --- | --- |
| `sample.json` | `{"budgetMs":200,"durationsMs":[120,260,200,340]}` |
| `expected.json` | `{"overBudget":2}` |

Ask before downloading and running the CLI. npm can write cache files and logs. Stop if the pinned version is unavailable.

```sh
npx --yes --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.103.0 --try-function './src/report.cjs#buildReport' < sample.json
```

Require exit 0 and `"mode":"review"`. Match `entrySha256` to the entry and `inputBytes` to your sample (48 here, 49 with one final LF). The CLI checks the path and input without loading the module. The export, imports and expected answer remain unchecked.

**Review only? Stop here.**

## Run one trial with separate approval

Read the entry and all dependencies, including top-level code. Stop for secrets, logs, file access, network calls, subprocesses or other side effects. Stop if anything is unreviewed or changes.

Ask to save `expected.json` in the same folder, run the report and create a temporary SQLite queue in the app. The code runs unsandboxed with your permissions. `--offline` applies only to npm. Run once.

```sh
npx --offline --yes --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.103.0 --try-function './src/report.cjs#buildReport' --run-trusted --timeout-ms 120000 --expect-file expected.json < sample.json
```

Require exit 0, `"mode":"temporary"`, `"before":"pending"`, `"after":"succeeded"` and `"resultMatches":true`. The CLI omits the answer. A mismatch exits 1 with empty stdout. Stop on any error, timeout or lost reply. Don’t retry. Keep leftover `.first-worker-try-*` folders private. Never look up `try-1` in another queue.

## Report the result and stop

Report only what passed. A match covers one case and the queue disappears on normal exit. Stay inline if cancellation is safe and the report meets its deadline under load. For restart recovery, propose a separate durable queue test. Hosted staging needs standalone `.ts` or `.mts`.
