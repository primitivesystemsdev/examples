# Changelog

## [0.104.0]

- Check a standalone TypeScript report with a sample and an answer you know. Preview the five files with `--plan-example`, create them with `--stage-example` and verify them with `--check-example`. None of these commands executes the calculation or needs a queue.
- Run the reviewed copy locally with `--compare-job`. For this path, `matchesSavedResult` compares the output with the expected answer you supplied. It says nothing about a worker request or a hosted run.

## [0.103.0]

- Try a named function in a `.js` or `.cjs` file with `--try-function` and compare it with a known answer. Use the same entry for `--plan-function`, `--init --from` and `--check-function-setup` on a local worker.
- For CommonJS, choose a name that Node exposes to `import()`, such as `exports.buildReport`. Avoid `default` and `then`. Hosted staging still needs standalone TypeScript.

## [0.102.0]

- Preview a saved TypeScript report with `--plan-stage` before creating a review directory. It checks the original request, input shape, static imports and saved inline answer. You get the paths, sizes and SHA-256 hashes of the five proposed files without running the calculation again.

## [0.101.1]

- All six skills can use the copy of First Worker that Pi installed in the project. Choose `worker_install=pi` in that project or keep `worker_install=app` for the app dependency. If the chosen copy is missing or has the wrong version, setup stops.
- The Next.js route check now runs from that same installation without a separate npm download.

## [0.101.0]

- In OpenCode or Worker Planner 1.13.0, ask for `typescript_setup` to preview the 12 files for a first local TypeScript worker. The reply explains how to check the files before you run any code. It doesn't create the worker.
- Running the local forecast skill from a project with `pi install --local`? Choose `worker_install=pi` to use the copy Pi installed in that project.

## [0.100.0]

- Save the output of `--plan-function` before setup. After setup, pipe that original plan into `--check-function-setup` to check the entry and all 12 generated files before running any of them. The check leaves the queue alone. Review imported code separately.

## [0.99.0]

- Preview the files a first worker would add to your app. `--plan-function` prints their paths, sizes and SHA-256 digests without loading your code or writing a worker.
- A Next.js reports page inside one route group can keep a calculation like `[id]/report.mts` beside it. The planner leaves it alone and suggests `/api/reports`.
- No worker host? Run `--help hosted` for two local checks before you decide where to run a TypeScript report.

## [0.98.0]

- After your first function returns a result, use `--help app` to send the next job to a waiting worker. The example stops after one job or a minute without work.
- The npm quickstart shows how to keep the worker running, submit from your app and check a saved request after a lost reply.

## [0.97.0]

- Open one of five offline Markdown guides from an MCP client. Worker Planner 1.12.0 includes Node.js, Python, Next.js with PostgreSQL, hosted TypeScript and recovery after a lost reply.
- If the tab closed before you saw a receipt, open `primitive-worker://guides/recover.md`. Reading the guide doesn't inspect the queue or submit another job.

## [0.96.0]

- Check a trusted function against a known answer with `--expect-file expected.json`. The trial reports a match and result size without printing the answer. A mismatch exits 1 with no stdout.
- Use `--timing` to pass successful comparisons directly to `--size --trial-arrivals`. Existing timing records still work.

## [0.95.0]

- In new function workers, `readJobChecked(id, bytes)` checks the original request and reads a completed result in one process. Pending replies have no `value`. A completed result can be `null`.
- The generated GET handler uses the same read and still checks access again before returning the result. Existing workers keep their original client and queue.

## [0.94.0]

- Use `--help start` to choose a local check for a new report. After a lost reply, use `--help recover` to find the check for your original request.
- Both commands print a short guide without reading the input or starting a worker. `--help` still lists all commands.

## [0.93.0]

- Use `--sample-totals report.csv` to check all 200 sample rows offline. Pass the JSON array to your own TypeScript function.
- With only a saved terminal receipt, `--sample-from-receipt receipt.json` returns the fixed synthetic totals. It checks the receipt fields without downloading or verifying a CSV.

## [0.92.2]

- Ask Worker Planner or OpenCode where to put a Next.js orders export. The JSON plan keeps an existing reports page and shows when a worker already exists. Both tools use the same First Worker 0.92.1 check.
- An existing worker can return exit 0. Keep that worker and its queue. For a missing worker, review the route and ask before creating files.

## [0.92.1]

- Use a PostgreSQL report inside a Next.js route group or parameter folder. Quote the full path, for example `'./src/app/(finance)/reports/[id]/bills.mts#buildReport'`.
- `--plan-next-report` can plan an orders route when an unrelated route group contains a literal segment such as `feed.xml`. Ambiguous reports and API paths still stop the plan.

## [0.92.0]

- Before staging a completed TypeScript report, pipe `result-checked` into `--check-inline-answer`. Check the saved JSON against the trial’s inline result rules without running the report again.
- If you haven’t measured a standalone TypeScript report, `--where` can now point you to a local timing trial before you set up a queue. `--mcp` still runs Worker Planner 1.11.1.

## [0.91.1]

- New `--init` folders include `check-csv.mjs`. After a lost reply, stop the app and workers, then check the original ID and month without starting a worker or downloading a package.
- The CSV preview and Pi extension now start with the saved result check. Verify an existing file separately before saving again.

## [0.91.0]

- Run `--check-csv ID YYYY-MM` in an existing SQLite export folder before picking up work. It checks the original month and all four result fields without loading your worker. A successful check prints only the status.
- After a local TypeScript comparison, pipe the verified answer into `--check-answer STAGE ORIGINAL_INPUT`. Add `--rehearse` to see what you can recover after a lost reply. Both commands stay local.

## [0.90.2]

- Before saving a TypeScript report for a hosted comparison, `--try-function` now flags sample inputs that staging would reject. Run `--check-stage-input` for the reason. The local result and timing stay the same.
- If a saved job cannot be staged yet, the CLI now distinguishes a pending result from a conflict with the original input or worker.

## [0.90.1]

- Try the 200-row export from the npm page. The longer walkthroughs and recovery commands now ship in `GUIDE.md` beside the package README.
- New Next.js and TanStack Start clients recognize a report receipt when a proxy adds the exact site origin to `Location`. The client still checks the path and ID, never follows the header and never repeats a save.

## [0.90.0]

- Run `--where --schema` to see the seven facts that choose a worker. Try both examples to see when to keep an existing queue.
- Use `--where --demo python` to preview a local `calculate(batch)` trial. Worker Planner 1.11.1 and OpenCode now show the same source ZIP and read-only receipt check. Check an existing trial before starting another.
- Pi’s `/first-export` now points to `./first-export` so `CDPATH` can’t redirect the status check to another project.

## [0.89.0]

- Already have a Python `calculate(batch)`? [Preview a local trial](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#check-a-python-function-before-wiring-fastapi) in Worker Planner 1.11.0 or OpenCode with `exampleFor: "python_function"`. After a lost reply, [check the receipt](https://github.com/primitivesystemsdev/examples/blob/391651f94d10e6e6c76139b3627a1148d4b6e249/python/own_calculation/README.md#check-the-receipt) without running the function again.
- The TypeScript checklist uses `--check-input` locally and `--check-stage-input` for hosted comparisons. A local `--try-function` run can now warn about hosted result limits.
- New workers check for a saved answer if `work-checked` fails with `--timeout-ms`. A confirmed save points you to `result-checked`. The exit code still signals failure.

## [0.88.0]

- Worker Planner 1.10.1 explains how to recover after a lost reply in a serverless app. Before running a TypeScript report, check that the app package is writable. The local trial creates its temporary queue there.
- Both local preview examples now read your staged job name from `comparison.json`. If you chose `weekly-sales`, validation and the deployment dry run use `jobs/weekly-sales.ts`.

## [0.87.0]

- Keep your Next.js reports page in its route group. If `app/(dashboard)/reports/page.tsx` is the only entry in that reports folder, [plan a new worker](https://github.com/primitivesystemsdev/examples/blob/main/examples/next-postgres/README.md#keep-a-grouped-reports-page) at `/api/reports`. Stop if another route could serve the same path.
- In Pi, `/check-first-job` still confirms the saved request after an incomplete restore. If the timeout helper is missing or changed, the command shows the pending status and holds back the pickup command.

## [0.86.0]

- Check a TypeScript report before you start a worker. In OpenCode or Worker Planner 1.10.0, ask for `exampleFor: "typescript_function"`. The checklist now works when the app and worker share a private disk.
- [Try the seven facts](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#check-an-existing-typescript-function) for a small, non-sensitive function. The tool returns commands to review. Keep your files and sample on your machine.

## [0.85.2]

- Added the `pi-extension` and `pi-skill` npm keywords and a `pi.video` link to the Pi listing metadata.
- To try your own function, [time it on synthetic input](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#try-your-function-before-choosing-a-queue), then [check whether two reports can finish on time](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#can-two-customers-run-this-report-at-once).
- Use `pi install --local` to keep the extension and skills in one trusted project. Plain `pi install` changes your personal settings.

## [0.85.1]

- Corrected the permission checks that run before saving to a group-writable directory.
