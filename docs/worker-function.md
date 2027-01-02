# Run your TypeScript report in a Node worker

For a new report, [try a function in the app](first-worker.md#try-the-report-in-your-app) or [start with sample timings](#start-a-report-inside-your-app-without-cloning). Check the saved answer in a second terminal before you [connect the HTTP route](#return-202-from-a-node-route).

Already tried to save? [Confirm the same ID and input](first-worker.md#did-my-request-save). Keep the original queue, code and dependencies. Skip setup and submission.

## Move a TypeScript function out of the request

**Already sent a request?** [Check the original](first-worker.md#did-my-request-save) before setup. For a new report, use Node 24.24+ on 24.x or 26.15.1+ on 26.x and private local storage that survives restarts. If yours takes minutes, [add a deadline](#run-a-15-minute-calculation).

- **Have a function?** [Try it with its imports](first-worker.md#try-the-report-in-your-app). Then [save a request beside your app](#save-and-finish-one-request) or, for standalone TypeScript without shared disk, [compare one answer locally](worker-placement.md#where-should-a-90-second-report-run).
- **What if the caller exits?** [Recover a CSV after a lost reply](#recover-the-agent-skill-exchange-csv) with four sample timings and a local Node worker.
- **What if an upload finishes twice?** [Run a report after a tus upload](../examples/tus-upload-report/README.md) and check the same job after a lost reply.
- **Have the examples checkout?** Open `examples/own-function` in a fresh copy. Review the [worker](../examples/function-worker.mjs) and [report](../examples/own-function/src/report.ts), then [try the function](#try-your-function-before-setup) or [save a request](#save-and-finish-one-request). On Node 24, `node --test examples/own-function/worker.test.mjs` runs a temporary test from the repository root.

### Use the Worker Planner setup preview

`typescriptSetup` gives you a checklist. Before planning, stop if you already have a queue or `first-job/`. If you might have saved a request, [check the original](first-worker.md#did-my-request-save) and stop.

For a first worker, the [two-file example](first-worker.md#try-the-report-in-your-app) uses the preview’s `./src/report.mts#buildReport` and `sample.json`. In a CommonJS app, keep the `.mts` extension. With `"type": "commonjs"`, the same `export function` in a `.ts` file can pass all 12 file checks and still fail to load.

**Just verified the new files?** Skip setup. With fresh approval, [check the module and save `report-1`](../examples/first-worker-package/README.md#check-the-module-and-save-one-report) once. For the sample boxes `[3,5]`, expect `{"cartons":8}`.

### Start a report inside your app without cloning

How many requests took longer than 200 ms? Try the [example report](../examples/own-function/README.md) with 20 synthetic timings and check what survives a restart. A report this small can stay inline in production.

From your app package in Bash or Zsh, create a new directory. Stop on any error, including an existing directory. The `.mts` entry also works in CommonJS apps.

```sh
mkdir -m 700 ./latency-report &&
cd ./latency-report &&
printf '%s\n' '{
  "region": "São Paulo",
  "budgetMs": 200,
  "durationsMs": [260, 84, 120, 200, 58, 147, 45, 107, 2140, 65, 121, 193, 77, 169, 103, 60, 100, 135, 174, 112]
}' > sample.json &&
cat > report.mts <<'TS'
type Samples = {
  region: string;
  budgetMs: number;
  durationsMs: readonly number[];
};

export function buildReport({ region, budgetMs, durationsMs }: Samples) {
  const validMs = (ms: number) => Number.isFinite(ms) && ms >= 0;
  if (typeof region !== "string" || !region.trim() || !validMs(budgetMs) ||
      !Array.isArray(durationsMs) || !durationsMs.length || !durationsMs.every(validMs)) {
    throw new Error("Expected a region, a latency budget and at least one nonnegative duration.");
  }

  const sorted = durationsMs.toSorted((a, b) => a - b);
  return {
    region,
    requests: sorted.length,
    p95Ms: sorted[Math.ceil(95 * sorted.length / 100) - 1],
    overBudget: sorted.filter(ms => ms > budgetMs).length,
  };
}
TS
```

Stay in `latency-report/`. Record `pwd -P` so you can reopen the same folder. With npm 11, plan, create and check the worker. None of these three commands runs `report.mts`. If one fails, stop and keep every file.

**1. Save a plan.** Get approval to download First Worker and write `worker-plan.json`. The command won't overwrite an existing plan.

```sh
(umask 077 && set -C && npx --yes --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.100.0 --plan-function './report.mts#buildReport' > worker-plan.json) && cat worker-plan.json
```

Require `schemaVersion: 1`, `stop: true` and `setupAuthorized: false`. Review the 12 paths and digests in `files`. Check that `argv` ends with `./report.mts#buildReport`. Keep the plan unchanged and out of Git.

**2. Create the worker.** Get separate approval, then run this once to create `first-job/`.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.100.0 --init --from './report.mts#buildReport'
```

Skip the printed `demo-1` exercise.

**3. Check the setup.** Compare the new files with the original plan before you edit or run anything.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.100.0 --check-function-setup './report.mts#buildReport' < worker-plan.json
```

Continue only on exit code 0 with this exact result.

```json
{"schemaVersion":1,"stop":true,"setupAuthorized":false,"planMatches":true,"checkedFiles":12}
```

Stop here until you have permission to run the code. Then [check the module and save `sample-1`](#check-the-module-and-save-a-request). Expect a p95 of 260 ms and two requests over budget.

### Try your function before setup

For a self-contained report under 30 seconds, `gh first-worker try` runs it on macOS or Linux without creating `first-job/`. [Use the npm trial](first-worker.md#try-the-report-in-your-app) for longer reports or local imports. To try it with a coding agent, [preview the TypeScript skill](plugins.md#try-a-typescript-function-with-github-cli).

Check `gh extension list`. GitHub CLI can show a short commit ID instead of the version. For `primitivesystemsdev/gh-first-worker`, keep v1.5.0 (`2cb12b46`), v1.5.1 (`012b0c20`), v1.5.2 (`73da2fdb`), v1.6.0 (`d155df1e`) or [v1.7.0](https://github.com/primitivesystemsdev/gh-first-worker/tree/c5898314fbe5a21f2b78366edaea517e7485e34d) (`c5898314`) for the trial. Later releases including v1.12.2 (`b5b98da4`) also support it. For an older release or different source, leave it in place and [use the npm trial](first-worker.md#try-the-report-in-your-app).

For a new install, [review v1.37.0](https://github.com/primitivesystemsdev/gh-first-worker/tree/e17e8036a2c1b5e43f90048767ea944c71c13bcb) (`e17e8036`) first. GitHub access is required for the download.

```sh
gh extension install primitivesystemsdev/gh-first-worker --pin v1.37.0
```

Using `latency-report/` above? Substitute `'./report.mts#buildReport'` for `'./src/report.ts#buildReport'` in the trial and setup commands. If you already created `first-job/`, [check the module](#check-the-module-and-save-a-request) instead.

To check that the export exists without running the file, use `gh first-worker check './src/report.ts#buildReport'`.

**The trial runs the file with your local permissions, without a sandbox.** Read all of it first, including code outside the function. Use a writable temporary directory outside the project.

```sh
gh first-worker try './src/report.ts#buildReport' < sample.json
```

```json
{"id":"try-1","before":"pending","after":"succeeded","result":{"region":"São Paulo","requests":20,"p95Ms":260,"overBudget":2},"queue":{"pending":0,"completed":1}}
```

The worker runs a private `.mts` copy. The command removes that copy and its temporary queue before printing the result. It never resumes a saved request.

For your own function, use a self-contained `.ts` or `.mts` file and synthetic JSON. Leave out network calls, file access and other side effects. This command rejects static runtime imports. [See all limits](https://github.com/primitivesystemsdev/gh-first-worker/blob/c5898314fbe5a21f2b78366edaea517e7485e34d/README.md#try-your-function-before-setup).

| Command | Runs your code | What it leaves |
| --- | --- | --- |
| `gh first-worker try` | Yes | No worker or queue after a clean finish |
| `gh first-worker check` | No, read-only | Nothing |
| `gh first-worker init` | No | An editable worker in `first-job/` |

For a serverless host, start from a report saved in `first-job/`. A `try` run leaves no queue to stage from. If `sample-1` has already succeeded there, [stage and compare it with GitHub CLI](worker-hosting.md#stage-and-compare-with-github-cli).

### Can the function run on its own?

**Already saved a report?** Skip setup. In the app root use the npm command below without the path for `first-job/`, or replace the path with `--name v2` for `first-job-v2/`. This checks the recorded entry. Once the report succeeds, [stage the result](worker-hosting.md#take-the-finished-calculation-to-a-serverless-app) with the original ID and input.

For a new worker, if you already checked the export with GitHub CLI, go to [setup](#save-and-finish-one-request). With npm 11, check the TypeScript export before creating a queue with this command.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --check-entry './src/report.ts#buildReport'
```

Expect `Static ESM link passed` and the source digest. The check uses Node's experimental VM modules. It never runs the file, opens SQLite or uploads the source.

- **Next.js route folder?** Quote the entire path, for example `'./app/(dashboard)/reports/[id]/report.mts#buildReport'`. Use that same argument with [npm setup](#save-and-finish-one-request) for a new worker. Older releases such as 0.57.0 reject these folder names during staging.
- **CommonJS app?** Put the calculation in a new `.mts` file. Use its path, for example `./src/report.mts#buildReport`, in both `--check-entry` and `--init --from`. Leave any file used by a pending job in place.
- **Runtime import or re-export?** The [npm trial](first-worker.md#try-the-report-in-your-app) and [local worker](#save-and-finish-one-request) can load `./helper.ts` from your app. Keep the report local if it needs those imports. To compare it for hosting, use a fresh folder. Put both functions in one TypeScript file, check it and save a new synthetic result. Leave the original worker intact.
- **Passed?** Review the source for side effects, subprocesses, environment variables, `import()` and `require()`. Linking can't tell you whether the export is callable. Finish a request locally before you [stage a copy](worker-hosting.md#take-the-finished-calculation-to-a-serverless-app).

### Save and finish one request

**Coming from the Antigravity invoice?** To reopen it, [check the original save](../examples/antigravity/primitive-first-worker/skills/try-first-worker/SKILL.md#check-the-save) with the folder code you kept. For a new report, leave the trial folder intact and switch to your app package.

The setup below assumes `src/report.ts` exports `buildReport` and `sample.json` holds its input. Starting without those files? [Try a latency report in a new subfolder](#start-a-report-inside-your-app-without-cloning). It includes `report.mts`, sample timings and its own setup command.

**Adding a different job?** If this app already has an invoice worker, [give the new report its own VS Code tasks](../examples/own-function/editor/README.md#add-a-report-alongside-an-invoice). The original tasks still use `first-job/`. The report uses `first-job-report/` and `report-input.json`. To recover a report you already requested, run `primitive-report-confirm` in the original folder and skip setup.

If `first-job/` already contains the worker you need, skip setup. Keep its worker, queue, entry and dependencies together, and use the [commands for its version](#run-a-15-minute-calculation). A newer CLI doesn't update it.

Otherwise, save the path from `pwd -P`. Choose one setup method below. For a first trial, use synthetic input and a calculation you can safely repeat. Check the saved result before changing the app’s routes. If the server may have already accepted the work, skip this trial and use the app’s authenticated status route.

**GitHub CLI on macOS or Linux**

Check `gh extension list`. For a new worker, [review and install v1.37.0](#try-your-function-before-setup) if the extension is missing. These commands also work with v1.17.0 and v1.2.0 through v1.12.2. If you have an older extension, keep it and use npm or pnpm below for the restore check. Setup works offline after installation. For an example without npm, [save and check an invoice in VS Code](https://github.com/primitivesystemsdev/gh-first-worker/blob/5701a76f890b3eee8258caf7f1d187d234d20de0/README.md#try-a-worker-in-vs-code) or [finish it in a second terminal](https://github.com/primitivesystemsdev/gh-first-worker/blob/5701a76f890b3eee8258caf7f1d187d234d20de0/README.md#try-an-invoice-in-two-terminals).

To see whether the calculation stands alone, run the optional check from the app root.

```sh
gh first-worker check './src/report.ts#buildReport'
```

This links the export without evaluating the module or creating files. [Read the result](#can-the-function-run-on-its-own) and review the code before running it.

Once you've chosen the function, create the worker.

```sh
gh first-worker init './src/report.ts#buildReport'
```

**npm 11**

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --init --from './src/report.ts#buildReport'
```

**pnpm**

Change to the package containing `src/report.ts` and `sample.json`, for example `cd apps/web`. Check `pwd`. With pnpm 10.34.10 and 11.29.1, `dlx` rejects `--filter`. Running from the workspace root can select an unrelated file with the same name.

```sh
pnpm --config.ignore-scripts=true dlx @primitivesystemsdev/first-worker@0.71.0 --init --from './src/report.ts#buildReport'
```

### Check the module and save a request

After setup succeeds, check the entry and export in `first-job/job.json`. Review the code and dependencies. Get permission to run their top-level code in the worker environment. For a worker created before 0.15.0, [check the import manually](../examples/first-job.md#check-the-module-before-saving-a-request).

```sh
node first-job/worker.mjs check-module
```

Require `{"status":"loaded"}` and exit code 0. This checks the import and export without calling the calculation or opening the queue. [If the import fails](#what-if-the-app-loads-the-module-but-node-cant), stop here. An import inside the function can still fail during pickup.

Choose one ID. Use `sample-1` below or `demo-1` from setup. Running both saves two jobs.

```sh
node first-job/worker.mjs request sample-1 < sample.json
```

If the reply is missing, [check the original request](first-worker.md#did-my-request-save). Stop on an error or mismatch. Keep `sample.json` unchanged. For different input, use a new ID throughout.

After `pending`, reopen the same directory in a fresh shell. With approval and no other worker running, pick up only that request. For `succeeded`, run only the last line. Both commands need a worker generated by 0.20.0 or later. This pickup has no time limit. For a long calculation, [check which time limits your worker supports](#run-a-15-minute-calculation) before starting.

```sh
node first-job/worker.mjs work-checked sample-1 < sample.json &&
node first-job/worker.mjs result-checked sample-1 < sample.json
```

For the example report, expect a `succeeded` receipt with 64 bytes, then the saved result.

```json
{"region":"São Paulo","requests":20,"p95Ms":260,"overBudget":2}
```

**Finished `sample-1` in `latency-report/`?** A report this small can stay inline. To try it as a standalone Primitive job, [compare the saved answer locally](worker-hosting.md#compare-sample-1-locally). Keep the worker you already have and skip setup and submission.

For other reports on a serverless app, [compare this saved answer with a standalone TypeScript job](worker-hosting.md#take-the-finished-calculation-to-a-serverless-app) before choosing a host.

If the calculation throws, the request stays pending. List up to 20 waiting IDs with `node first-job/worker.mjs pending` (0.2.1+). If `more` is true, append `--after LAST_ID` with the last ID on the page (0.3.0+). You can [run a later report by ID](../examples/first-job.md) while you investigate.

**For your own function,** run the same steps from the trusted package that owns the file.

- Change the path and export name. In a CommonJS package, use a new `.mts` entry.
- Supply a small synthetic `sample.json`. The function takes one JSON value and returns plain JSON, up to 256 KiB each way.
- Return a value such as `[]` for empty input. Don't call `process.exit()`. Workers older than 0.9.0 can then exit 0 without a result.
- Use file extensions in relative imports. Node ignores `tsconfig.json` paths.
- Leave out email, payments, other side effects and subprocesses. Pickup uses your normal permissions and can repeat the calculation after a crash.
- Keep the function and its dependencies unchanged while a request is pending. Put a fix in [a new queue](#run-an-edited-or-second-function). Keep `first-job/requests.sqlite` private.

Everything here stays on your machine. Your route still calls the function directly until you change it. If your host discards local files, [compare a standalone copy with the saved answer](worker-hosting.md#take-the-finished-calculation-to-a-serverless-app). For the default 30-second job, [estimate the cost of one run](worker-hosting.md#check-the-cost-before-uploading-a-job) after a match.

#### Save an existing function’s CSV

If your function returned a CSV string, redirecting `result-checked` saves quoted JSON. [Use the text saver](../examples/first-job.md#save-a-text-result-as-a-file) if your original worker includes `save-text.mjs`. If you already tried saving, check for the file first. Workers generated with 0.47.0 or later can verify an existing file with `--check`.

Without that file, workers from 0.20.0 onward can still read a completed request. In Bash or Zsh, use the original worker directory, ID and unchanged input. For a named worker, replace `first-job/` with its exact folder. If your ID was `demo-1`, use it in place of `sample-1`. Skip setup and submission.

```sh
(
  saved=$(node first-job/worker.mjs result-checked sample-1 < sample.json) &&
  printf '%s' "$saved" | node --input-type=module -e '
    import { readFileSync, writeFileSync } from "node:fs";
    const text = JSON.parse(readFileSync(0, "utf8"));
    if (typeof text !== "string" || !text.isWellFormed()) throw Error("Expected a Unicode string");
    writeFileSync("report.csv", text, { flag: "wx", mode: 0o600 });
  '
)
```

This preserves line endings and refuses to overwrite `report.csv`. Use the file only after exit 0. Keep it out of Git. Review untrusted values as text before opening a spreadsheet. On error, [check the original request](first-worker.md#did-my-request-save) before doing anything else.

#### Recover the Agent Skill Exchange CSV

If the marketplace shows `report.mts < 200)` or `request report-1 /dev/null`, stop. Parts of the commands are missing. If only setup failed and you never tried to save a request, leave that folder alone and start in a different private directory.

For a fresh trial, open [Recover a Node CSV export after a lost reply](https://github.com/agentskillexchange/skills/blob/2915ae84a6967a49b18f795a1afa5debd2392e9c/skills/recover-a-node-csv-export-after-a-lost-reply/SKILL.md) on GitHub. With approval, run the First Worker 0.46.0 example in a new private folder through **Check the receipt from the caller**. You can skip **Installation**.

**Already started?** Return to the original `csv-replay` folder. Skip setup and submission.

- **0.46.0** — Run `node first-job/worker.mjs confirm report-1 --input-file sample.json`. Stop on an error, a different ID or any status other than `pending` or `succeeded`. For `pending`, follow the guide’s pickup steps.
- **0.3.0** — On Node 24.20+ (24.x), run `node first-job/worker.mjs status report-1` in the original folder. This only reads the queue. [Save the sample CSV](#optional-file-for-the-030-agent-skill-exchange-exercise) only for `report-1` with status `succeeded`. Stop on `pending`, a missing receipt or an error. This version cannot confirm the saved input.

After `succeeded` on 0.46.0, skip the save if `slow.csv` exists. [Compare it with the saved result](https://github.com/agentskillexchange/skills/blob/2915ae84a6967a49b18f795a1afa5debd2392e9c/skills/recover-a-node-csv-export-after-a-lost-reply/SKILL.md#check-the-receipt-from-the-caller) before using it. Changing `225` to `226` leaves the file at 23 bytes.

##### Optional file for the 0.3.0 Agent Skill Exchange exercise

Already finished the synthetic slow-requests exercise? In the original `csv-replay` folder on Node 24, this reads `report-1` and saves a new `slow.csv` only if every character matches the known answer. Skip setup and submission.

```sh
node --input-type=module -e '
  import { execFileSync } from "node:child_process";
  import { writeFileSync } from "node:fs";
  const raw = execFileSync(process.execPath, ["first-job/worker.mjs", "result", "report-1"]);
  const csv = JSON.parse(raw.toString("utf8"));
  if (csv !== "request,ms\n2,225\n4,335\n") throw Error("Unexpected sample result");
  writeFileSync("slow.csv", csv, { flag: "wx", mode: 0o600 });
'
```

The receipt counts 28 bytes of JSON. The file has 23 bytes, including the final newline. Use it only after exit 0. This checks the sample output alone. Version 0.3.0 cannot confirm the original input, so stop here for any other request.

### Return 202 from a Node route

**Can two shops use the same URL?** [Queue the same month for two shops](https://github.com/agentskillexchange/skills/blob/dc585f292302ba3083f4299a8f6d2fcacec153ef/skills/queue-a-node-report-for-two-shops/SKILL.md). Both open `/reports/restock/2026-11`. The server gives each shop a separate key. When only North’s report is ready, North gets 11 units and South still gets 202. [Check the saved requests](#did-souths-request-save) if either shop gets 503. The [Hono example](../examples/hono-forecast/README.md) checks the signed-in user before loading an approved revision.

On one machine with persistent disk, import `createJobHandler` from `./first-job/route.mjs`. A worker generated with 0.22.0 or later includes the [handler and types](../examples/first-job.md#let-a-web-request-start-work). If that file is missing, keep the old worker and queue. Try the [forecast walkthrough](../examples/first-worker-package/README.md#return-202-for-your-own-function) in a new folder.

[The Hono route](../examples/hono-forecast/routes.mts) shows how to check the session and load one approved revision. Your app keeps the owner, globally unique key and exact JSON bytes. Check CSRF and permission to save before accepting an empty POST. Check read access again before returning the result. Run the worker separately.

If the POST reply disappears, [use GET for the same revision](../examples/hono-forecast/README.md) from the same account. A 202 means the request is pending. A 200 contains the selected result. [See when the page learns the result](https://primitivesystemsdev.github.io/examples/accepted/). [Try five GETs with increasing delays](../examples/hono-forecast/README.md#poll-an-asynchronous-api-after-a-202) and stop early when the answer arrives. For 409 or 503, stop and check the original approval, queue and files. Don’t create another request to check the first one.

#### Did South’s request save?

In the two-shop example, `node shops.mjs read south` can return 503 both when the POST never ran and when the app can’t display a saved result. If a reply went missing, check both keys and the exact input bytes in the original `two-shop-restock` folder on the original disk. These reads don’t submit or run a job.

```sh
node shops.mjs input north | node first-job/worker.mjs confirm north-2026-11-v1
node shops.mjs input south | node first-job/worker.mjs confirm south-2026-11-v1
```

After a lost reply, `pending` or `succeeded` confirms the save. Don’t POST again. If GET still returns 503 for a completed job, check `selectResult`. For `conflict` or an error, stop and verify the original files and queue. Even a missing ID can mean you opened the wrong copy.

**Try it in a fresh demo.** Follow the two-shop setup through worker generation. Save only North with `node shops.mjs save north`. Expect 202. Reading South now prints `south 503 {"status":"unknown"}` and exits 1. Run both checks above. Expect North `pending` and South `No saved request has this ID.` with exit 1. Only in this trial, where you deliberately skipped South and still have approval, run `node shops.mjs save south` once. Expect 202, then [check each shop](https://github.com/agentskillexchange/skills/blob/dc585f292302ba3083f4299a8f6d2fcacec153ef/skills/queue-a-node-report-for-two-shops/SKILL.md#check-each-shop).

A successful `read` can still mean pending. After pickup, check both totals in the original folder.

```sh
node shops.mjs verify north && node shops.mjs verify south
```

This read-only check exits zero only when North has 11 units and South has 4. If your copy of `shops.mjs` predates `verify`, keep it and the original queue. Use `read` for each shop and check both 200 responses and totals yourself.

### What if the app loads the module but Node can't?

Suppose your app imports `@pricing/price` from `apps/reports/src/quote.ts`. A bundler may resolve the alias using `tsconfig.json`. Plain Node doesn't. If the actual file is `packages/pricing/price.ts`, the relative import from `quote.ts` is

```ts
import { price } from "../../../packages/pricing/price.ts"
```

If anything is pending, finish it with the original files before editing. Changing the entry invalidates its pin. From `apps/reports`, [create a new named worker](#run-an-edited-or-second-function) with `'./src/quote.ts#quote'` if the export is `quote`. Check that worker before saving. Keep the original queue for old IDs.

### Queue it from your server

A function worker created with 0.3.0 or later includes `first-job/client.mjs`. After `sample-1` succeeds, replay it in Bash or Zsh from the same directory. This submits work if the request is missing.

```sh
node --input-type=module <<'JS'
import { readFile } from "node:fs/promises";
import { requestJob, readJobStatus } from "./first-job/client.mjs";

const id = "sample-1";
const saved = await requestJob(id, await readFile("sample.json"));
if (!saved.ok) throw Error(saved.outcome);
const current = await readJobStatus(id);
if (!current.ok) throw Error(current.outcome);
if (current.receipt.status !== "succeeded") throw Error(current.receipt.status);
console.log(JSON.stringify(current.receipt));
JS
```

Expect the same `succeeded` receipt with 64 bytes. The client never runs the calculation. [Try the HTTP handler](../examples/own-function/README.md#serve-a-report-from-a-node-app) to queue the same report for two users and download each result separately.

In your server, authorize the caller and save the owner, a stable ID and the original JSON bytes. Pass that ID and those bytes to `requestJob`. Keep the server and worker on the same machine. `not_started` means the arguments were rejected. On `unknown`, stop and [check the original ID and bytes](first-worker.md#did-my-request-save) with `readJobStatusChecked`. A newer CLI leaves an existing worker unchanged.

With the [HTTP handler](../examples/own-function/README.md#lost-the-save-reply), send the original bytes to `POST /reports/:id/confirm` as the same user. Only 200 confirms a save. Stop on 409 (conflict) or 503 (unknown). An older handler may return 404. Repeating the original POST can create work.

### Keep the worker running beside your app

Start one worker alongside the app. For a function worker generated by first-worker 0.5.0 or later, run this from the app directory.

```sh
node first-job/worker.mjs serve --timeout-ms 120000
```

It checks for new requests on its own and waits up to ten seconds between empty checks. Stop it with Ctrl-C before trying `work-next` by hand. If a call fails or times out, the worker exits. Check `node first-job/worker.mjs pending` and the saved status before you run it again. The oldest request goes first.

On a Linux VPS, use a [systemd user service](../examples/own-function/systemd/README.md). If your app already uses PM2, [run the worker with PM2](../examples/own-function/pm2/README.md) instead. Keep the app and worker on the same private disk. Give each queue one worker.

In your app, look up the request ID for the signed-in user. Read a finished report with the receipt from that queue. After `sample-1` succeeds, run this in Bash or Zsh from the directory that contains `first-job/`. Expect the same JSON as the `result` command above.

```sh
node --input-type=module <<'JS'
import { readJobStatus, readJobResult } from "./first-job/client.mjs";
const current = await readJobStatus("sample-1");
if (!current.ok) throw Error(current.outcome);
if (current.receipt.status !== "succeeded") throw Error(current.receipt.status);
const saved = await readJobResult(current.receipt);
if (!saved.ok) throw Error(saved.outcome);
console.log(JSON.stringify(saved.value));
JS
```

### Run a 15-minute calculation

[Save the request](#queue-it-from-your-server) and return 202 once the save is confirmed. The worker can finish after the gateway stops waiting.

These steps run one saved request, `report-1`, with a 20-minute limit. Use macOS or Linux and a worker generated by **0.21.0 or later**. For an existing queue, [check its version](#older-workers) first.

Use a trusted, repeatable calculation. Return a JSON value. Avoid console output, side effects and subprocesses. It runs in a child process with an empty environment and your local permissions.

Work from the app directory. Replace `report-1` and `sample.json` with the original ID and unchanged file in every command. For a named queue, replace `first-job` too.

1. Stop every worker on this queue and wait for them and their children to exit. Then confirm the request.

   ```sh
   node first-job/worker.mjs confirm report-1 < sample.json
   ```

2. Read the JSON `status`. Exit code 0 alone doesn't mean a match.

   - For `pending`, continue only if this calculation is approved to run now.
   - For `succeeded`, skip to step 4.
   - For `conflict`, stop even though the exit code is 0. The input or job definition differs.
   - On any error, stop and [check the original queue](first-worker.md#did-my-request-save).

3. Run only that request. The command checks the original input again before starting.

   ```sh
   node first-job/worker.mjs work-checked report-1 --timeout-ms 1200000 < sample.json
   ```

   The limit includes child startup. The maximum is one hour. Older pending requests keep their place.

4. After `succeeded`, read the result.

   ```sh
   node first-job/worker.mjs result-checked report-1 < sample.json
   ```

**Timeout, lost reply or Ctrl-C?** The result may already be saved. Go back to step 1 with the same ID and file. Ctrl-C lets the child finish within its limit. Killing the parent can leave the child running, so check that both have stopped. Retry only if `confirm` then says `pending`. The calculation starts from the beginning.

#### Older workers

Updating the CLI leaves existing workers unchanged. Finish their requests with the original worker and queue. Follow steps 1 and 2, then use the row for the version that generated the worker.

| Version | Pickup | Input checked at pickup | Time limit | Read the result |
| --- | --- | --- | --- | --- |
| 0.20.0 | `work-checked report-1 < sample.json` | Yes | No | `result-checked report-1 < sample.json` |
| 0.17.0–0.19.x | `work-next --id report-1 --timeout-ms 1200000` | No, ID only | Yes | `result report-1` |
| 0.11.0–0.16.x | `work-next --id report-1` | No, ID only | No | `result report-1` |
| Before 0.11.0 | Stop. There is no `confirm`. Follow the worker's own guide. For the completed [0.3.0 Exchange sample](#optional-file-for-the-030-agent-skill-exchange-exercise), you can save the CSV. | | | |

Put `node first-job/worker.mjs` before each command. On 0.20.0, `work-checked` rejects `--timeout-ms` without running the job. If you require both an input check at pickup and a time limit, stop here. An ID-only pickup cannot enforce both.

#### Run the whole queue

If the worker supports `serve` and every request can run, [start the loop](#keep-the-worker-running-beside-your-app) with `serve --timeout-ms 1200000`. It takes the oldest pending job first and processes new arrivals too.

If the app can't share persistent disk with a worker, [check where the worker can run](worker-placement.md#where-will-the-worker-run).

### Run an edited or second function

Keep the original code and dependencies until the queue is empty. A job pins the entry file. An imported helper can still change its answer while a request waits. For a new local queue, [check one rule before each pickup](../examples/bring-a-job/README.md#check-a-helper-at-pickup). The example pauses a report if a helper starts counting requests at the exact time limit as late.

Use the commands below for a new job on persistent disk. If the original worker uses `--separate-state`, [give the next version a new volume](../examples/first-worker-package/README.md#keep-the-queue-on-a-docker-volume). Append `--separate-state` after `--name v2` and stop after setup. Mount the new volume at `first-job-v2/state/` and prepare it once before the first request. Keep the original volume for old IDs.

If `first-job-v2` exists, choose an unused label and change it on every line. Stop if setup fails. After editing `buildReport`, create a separate worker from the same directory in Bash or Zsh. For a second function, put it in its own file and change the path, export and sample below. Adding it to `report.ts` changes the entry that `first-job` checks.

With pnpm, stay in the app package and replace `npx --workspaces=false --ignore-scripts --yes` on the first line with `pnpm --config.ignore-scripts=true dlx`.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --init --from './src/report.ts#buildReport' --name v2
```

Review the new entry and dependencies. With permission to run their top-level code, check the new worker.

```sh
node first-job-v2/worker.mjs check-module
```

Stop unless the command exits 0 and prints `{"status":"loaded"}`. Get permission to run the calculation before continuing.

```sh
node first-job-v2/worker.mjs request sample-1 < sample.json &&
node first-job-v2/worker.mjs work-checked sample-1 < sample.json &&
node first-job-v2/worker.mjs result-checked sample-1 < sample.json
```

Expect `pending`, `succeeded` and the new result. If pickup fails and you fix the entry file, use another new label. Considering a serverless host? [Stage and compare this result](#stage-and-compare-a-named-worker) first.

For new requests, change your server's import to `./first-job-v2/client.mjs`. Each directory has its own IDs, so `sample-1` here is separate work. Keep `first-job/` where it is and read its earlier requests there.

If you edited the entry while `first-job` had pending requests, set the edit aside and restore the exact earlier file and dependencies. Run `node first-job/worker.mjs work-next` for each pending request. Stop and inspect any failure. Once the old queue is idle, put the edit back before using `first-job-v2` again.

After an edit, a `first-job` created with 0.4.0 or later rejects new IDs with `No new request saved`. Its `requestJob` returns `unknown`. With 0.11.0 or later, use `confirm` with the original ID and bytes to look for a saved request. It compares the recorded job definition in `job.json`. It can still match after an entry file edit. Restore the original code before pickup. A worker older than 0.4.0 may save the request and fail at `work-next`.

#### Stage and compare a named worker

Start after `sample-1` succeeds in `first-job-v2/`. Use Bash or Zsh with npm 11 in the directory that contains it. Keep the original `sample.json` bytes and any separate state volume in place. Check the [source and input limits](worker-hosting.md#take-the-finished-calculation-to-a-serverless-app). For 30 seconds or more, [set a longer timeout](../examples/first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds).

Use the label from setup. **Without `--name v2`, staging reads `first-job/`**, which can hold the same ID and input with a different answer. Use CLI 0.30.0 or later to select a named worker.

```sh
umask 077
scratch=$(mktemp -d "${TMPDIR:-/tmp}/bring-job.XXXXXXXX") &&
stage="$scratch/review" &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --stage-job sample-1 measure "$stage" --name v2 < sample.json &&
cat "$stage/jobs/"*
```

Look for `from first-job-v2/` in the first line of output. Stop on any error or another directory name. **Read all three files.** Check that `jobs/calculation.ts` in the new folder matches the function you meant to use. Staging copies the code without running the calculation. The next command runs it with your permissions. Continue in the same terminal only if you trust it.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --compare-job "$stage" < sample.json
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. Stop on any error or [`hostedTrialIssue`](worker-hosting.md#if-a-match-shows-hostedtrialissue). `--compare-job` rejects `--name`. It checks the result digest that staging saved from `first-job-v2/`, so it can't switch queues.

Both steps run on your machine. Nothing is uploaded or deployed. You can [check the build and cost](../examples/first-worker-package/README.md#check-a-30-second-job-locally) in the same terminal, then [decide whether to move the calculation](worker-hosting.md#decide-whether-to-move-this-calculation). Uploading code and paying for a run need separate approvals.

---

[First worker guide](first-worker.md) · [Check a saved request](first-worker.md#did-my-request-save)
