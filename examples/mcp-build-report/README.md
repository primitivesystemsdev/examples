# Keep an mcp-execution report after the agent exits

A coding agent asks which builds took longer than 200 ms. The first page has one. The second has another. If you stop after the first page, the command can exit successfully and the answer is still wrong.

Check two limits before starting a report. The pagination helper can stop before the last page. The runner can also cut off standard output after fetching every page.

This example uses [mcp-execution](https://github.com/bug-ops/mcp-execution/blob/93d2edc1cecf05fce825734a6b9fdc809941a7b5/examples/generated-package-usage.md). You need macOS or Linux and Node 24.24+ on 24.x or 26.15.1+ on 26.x. No account or MCP server is needed.

## Check the example

From the root of this examples repo, run [the local check](check.mjs) with Node.

```sh
node examples/mcp-build-report/check.mjs
```

It checks that eight incomplete or invalid samples leave no output file, then completes one synthetic First Worker run locally. It uses no network and no real MCP caller.

## Try the real CLI

This optional exercise uses [mcp-execution-cli 0.13.0](https://github.com/bug-ops/mcp-execution/releases/tag/v0.13.0), installed separately. Review [the script](pages.mts) and [the file check](snapshot.mts) first. They run with your permissions. It simulates two pages with four build durations and configures no network tools. Run it in Bash from the repo root.

```bash
umask 077
work=$(mktemp -d "$HOME/mcp-build-report.XXXXXXXX") &&
cp examples/mcp-build-report/{pages.mts,snapshot.mts,report.mts} "$work/" &&
cd "$work" &&
pwd -P &&
mkdir servers &&
(set -C && mcp-execution-cli --format json run --restrict --servers-dir ./servers pages.mts > run.json) &&
node snapshot.mts
```

Stop on errors. Save the printed path. On success, `sample.json` contains only the durations `[120,260,180,720]`. Keep `run.json` private because it may contain diagnostics.

Changing `maxPages` to 1 in a fresh run leaves the second page out. The check stops before writing `sample.json`. It also rejects truncated output, a run file over 1 MiB or anything other than four nonnegative safe integers. Existing files are not overwritten, so use a fresh directory for another attempt.

**For a simple summary, stop here.** Read `sample.json` and calculate inline.

## Let a calculation outlive its caller

Continue only if a pure local calculation must finish after the caller exits. Stay in the saved directory on a persistent disk. Review [the calculation](report.mts) first. Replace it before setup if you have a different function. A crash can repeat the work. npm may download the CLI.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.54.0 --init --from './report.mts#report'
```

Review `first-job/job.json`. Check the module. This runs top-level code with your permissions.

```sh
node first-job/worker.mjs check-module
```

After `{"status":"loaded"}` and a successful exit, submit once. Skip the printed demo and use `builds-1` throughout.

```sh
node first-job/worker.mjs request builds-1 < sample.json
```

You can close the terminal now. If the reply was lost, do not submit again. Return to the saved path and check the request with the same queue and unchanged `sample.json`.

```sh
node first-job/worker.mjs confirm builds-1 < sample.json
```

Stop on any error or `conflict`, even with exit code 0. If the status is `succeeded`, skip to the result. If it is `pending`, approve the run and make sure no worker is still active before starting one.

```sh
node first-job/worker.mjs work-checked builds-1 --timeout-ms 120000 < sample.json
```

The two-minute limit includes startup. After a timeout or lost reply, run `confirm` again before doing anything else. Once it reports `succeeded`, read the answer as often as needed.

```sh
node first-job/worker.mjs result-checked builds-1 < sample.json
```

Expect `{"over200ms":2}`. The [worker guide](../own-function/quick-report.md#check-your-report) covers recovery in more detail.
