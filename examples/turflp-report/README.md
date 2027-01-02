# Run a TURF survey in a Node.js background worker

Which three products would reach the most people? The three most popular in
this synthetic survey reach 87 people. Replacing product 1 with product 3
reaches **95** because fewer customers overlap.

The [turfLP Next.js route](https://github.com/aigorahub/turfLP/blob/ef1da4180f9833d4a80877747cee912b0c6653bc/js/examples/nextjs/app/api/turf/route.ts)
returns HTTP 413 above 8,000 cells. This survey has 401 respondents × 20
products, or 8,020 cells. The [solver](https://github.com/aigorahub/turfLP/blob/41d6cde8155a95b638167964d76b6f69e8f2b2fe/js/README.md)
blocks its thread. Save the survey in SQLite and let a separate process solve it.

## Set up once

Use a fresh private copy of this directory on one macOS or Linux host with
persistent disk. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11.
Already submitted or unsure? [Check the original request](#check-the-request).

Review the files and dependencies first. The lockfile pins First Worker
0.100.0, turflp 0.5.0 and HiGHS 1.15.3. The tests run the solver and
independently check all 1,140 triples.

```sh
umask 077
npm ci --include=dev --workspaces=false --ignore-scripts --no-audit --no-fund &&
node --test report.test.mjs &&
node sample.mjs
```

After the tests pass, save the plan to a new private file. Keep its
exact bytes, including the final newline. On any error, stop and leave
the files in place.

```sh
(umask 077 && set -C && ./node_modules/.bin/primitive-first-worker --plan-function './report.mts#buildReport' > worker-plan.json) &&
cat worker-plan.json
```

Stop if `first-job/` exists. Review the plan before creating the worker.

```sh
./node_modules/.bin/primitive-first-worker --init --from './report.mts#buildReport'
```

Before editing or running the worker, check it against the saved plan.

```sh
./node_modules/.bin/primitive-first-worker --check-function-setup './report.mts#buildReport' < worker-plan.json
```

Require exit 0 with `planMatches: true` and `checkedFiles: 12`. A mismatch
is a stop. Keep the files. The check covers the entry and the generated
files. Review the solver dependencies separately, along with
`first-job/job.json` and the worker. Skip the setup command’s demo.
Save the folder path. Expect `loaded` from the module check before you
submit once.

```sh
pwd -P &&
node first-job/worker.mjs check-module &&
node first-job/worker.mjs request turf-1 --input-file sample.json
```

## Check the request

Return to the original directory. Keep the exact `sample.json` bytes,
dependencies and worker unchanged. After a lost reply, check again without
resubmitting.

```sh
node first-job/worker.mjs confirm turf-1 --input-file sample.json
```

Stop on errors, missing status or `conflict`, even at exit 0. For `pending`
with no worker active, run the job once and repeat `confirm`. The two-minute
pickup limit includes startup. After a timeout, check before retrying.

```sh
node first-job/worker.mjs work-checked turf-1 --timeout-ms 120000 --input-file sample.json
```

For `succeeded`, read the saved answer.

```sh
node first-job/worker.mjs result-checked turf-1 --input-file sample.json
```

```json
{"products":[0,2,3],"respondents":401,"reach":95,"frequency":96,"warnings":[]}
```

Product indices start at zero. One person liked two selected products,
so 96 hits reach 95 people. The worker recounts both totals. Always show
solver warnings with the result. A saved answer may have an unfinished search.

This example takes only `reach` (rectangular 0/1 rows) and `size`. Input and
output must each fit 256 KiB. A calculation can repeat after interruption,
so keep side effects out. The disk holds the survey and answer in plain text.
Keep it private. There’s no access control or whole-job deadline including queue time.
