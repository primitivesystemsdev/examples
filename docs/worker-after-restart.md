# How do I finish a Node.js job after its caller exits?

Save a stock forecast in one terminal, lose the reply and finish the same job from another. The forecast simulates 10,000 months of demand against 350 units. The worker keeps requests and results in a local SQLite file.

**Submitted or unsure?** Skip setup and don't send it again. Find the command or ID you used.

| What you ran | What to do |
| --- | --- |
| **Terminal example, 0.21.0 or 0.94.0.** `worker.mjs request` with ID `demo-1` | Go to [step 3](#3-check-the-save-from-a-new-terminal) with the original folder. |
| **HTTP example, 0.94.0.** `route-demo.mjs save` with ID `route-demo-1` | [Check it with GET](../examples/first-worker-package/forecast-skill.md#check-with-get) from the original folder. The steps below check a different request. |
| **Another terminal version, or unsure which** | Open `forecast-worker/first-job/README.md` in the original folder. Use its recovery steps only if they match your original request. Otherwise stop. |
| **Uncertain folder, restored files or missing database** | Stop. Keep every file, including the SQLite files. Don't start a worker. |

The original folder contains `forecast-worker/`. Keep it on the same disk. Another queue can have the same ID and input, so a match elsewhere doesn't confirm your request. A 0.94.0 folder includes files for both examples, so go by the command or ID. Updating the CLI leaves existing workers unchanged. Timed `work-checked` requires a worker generated with 0.21.0 or later.

Using `@farm.js/jobs`? [Run a Farm.js task from a second process](../examples/farm-jobs/README.md). It saves a statement in a private PGlite database and checks the same request after you close the app.

**First attempt?** Use macOS or Linux, Bash or Zsh, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Check `node --version` and `npm --version` first. You need no checkout or account. npm may download the CLI in step 1. Steps 2 through 5 work offline. The optional comparison at the end uses npm again.

## 1. Create the worker once

Only run this for a new trial. Get permission to download the package, create files and run the example. Use a private home directory on persistent local storage. A serverless function can lose this queue between calls.

```sh
work=$(mktemp -d "$HOME/stock-forecast.XXXXXXXX") &&
cd "$work" &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.94.0 --init --forecast &&
pwd -P
```

Stop if setup fails. Skip the commands printed by the CLI. Copy the full path on the last line and substitute it for `/PASTE/THE/PRINTED/PATH` in each block below.

```sh
cd '/PASTE/THE/PRINTED/PATH' &&
cat forecast-worker/first-job/job.json forecast-worker/package.json forecast-worker/forecast.ts forecast-worker/sample.json
```

Review the job definition, code and input. The worker runs `forecast.ts` with your permissions. You can inspect `worker.mjs`, `_serve.mjs` and `check-job-input.mjs` in `forecast-worker/first-job/`.

## 2. Save the request and lose the reply

```sh
cd '/PASTE/THE/PRINTED/PATH' &&
node forecast-worker/first-job/worker.mjs request demo-1 < forecast-worker/sample.json > /dev/null
```

The shell discards the receipt on purpose. Don't send the request again, even if you saw an error. Close the terminal.

## 3. Check the save from a new terminal

Open another terminal. If you skipped setup, use the full path to your original folder in the blocks below. `confirm` compares the ID, exact input bytes and job definition. Keep `sample.json` unchanged, including its line endings. This check saves nothing and never runs the forecast.

```sh
cd '/PASTE/THE/PRINTED/PATH' &&
node forecast-worker/first-job/worker.mjs confirm demo-1 < forecast-worker/sample.json
```

| JSON `status` | Next step |
| --- | --- |
| `pending` | The request is saved. Read step 4 before starting a worker. |
| `succeeded` | The result is saved. Skip to [step 5](#5-recover-the-result-without-running-it-again). |
| `conflict` | **Stop, even though the exit code is 0.** This ID has different input or a different job definition. |
| No status or a failed command | **Stop.** The save is unknown. Check the folder path. Don't resubmit or run setup again to find out. |

## 4. Finish only this job

`pending` means there is no saved answer yet. On the first pass you haven't started a worker. If you can't rule out an active worker, wait and repeat step 3.

```sh
cd '/PASTE/THE/PRINTED/PATH' &&
node forecast-worker/first-job/worker.mjs work-checked demo-1 --timeout-ms 60000 < forecast-worker/sample.json
```

Expect a `succeeded` receipt. The worker checks the input and job definition before running the forecast. It allows 60 seconds for the child process, including startup, then tries to stop it if still running.

**After a timeout, error or lost reply, the result may already be saved.** Go back to step 3. Only retry a pending job once the earlier worker has stopped. Nothing retries automatically.

## 5. Recover the result without running it again

After `succeeded`, read the saved answer from any new terminal on the same machine.

```sh
cd '/PASTE/THE/PRINTED/PATH' &&
node forecast-worker/first-job/worker.mjs result-checked demo-1 < forecast-worker/sample.json
```

Expect `{"trials":10000,"stockouts":623,"totalShortfall":9774}`. Demand exceeded stock in 6.23% of the simulated months.

Now try reading the same ID with 400 units. The pipe leaves `sample.json` untouched.

```sh
cd '/PASTE/THE/PRINTED/PATH' &&
printf '%s\n' '{ "seed": 2026, "stock": 400, "trials": 10000 }' |
  node forecast-worker/first-job/worker.mjs result-checked demo-1
```

Expect a nonzero exit and empty stdout. Repeat the first block in step 5 with the original file to see the same 623 stockouts. Use a new ID for new input.

To adapt this later, [use your own function](first-worker.md#move-a-typescript-function-out-of-the-request) or [save requests from your server](first-worker.md#queue-it-from-your-server).

## Can I keep this worker?

If the app and worker can write to one private, persistent disk and finish on time, keep the local worker. If you already have a queue that meets the deadline, use it.

**No persistent worker host?** The saved answer lets you compare a standalone copy on this machine before considering a hosted run. This uses the 0.94.0 terminal example and your original folder. For older workers, stop at step 5. If you might have started a hosted run, [read the original records](../examples/bring-a-job/TERMINAL.md#read-the-original-records) and stop.

**Already staged or unsure?** Skip to [check the copy](#check-the-copy). For a new copy, get permission to download the CLI and write `forecast-worker/review/` once. Keep the original sample and code unchanged. Run each block separately.

```sh
cd '/PASTE/THE/PRINTED/PATH' &&
(cd ./forecast-worker && test ! -e review && test ! -L review &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.94.0 --stage-job demo-1 measure review < sample.json)
```

### Check the copy

This checks the files without executing the staged forecast. Each `npx` command can download the CLI. Stop on any failure and preserve the files.

```sh
cd '/PASTE/THE/PRINTED/PATH' &&
(cd ./forecast-worker &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.94.0 --check-stage demo-1 measure review < sample.json)
```

Expect `Match. All 5 files`. For a file check, stop here. Before running the copy, review `package.json`, the private `comparison.json` and all three files in `jobs/` under `review/`. Compare `jobs/calculation.ts` with `forecast.ts`.

Only with permission to run the reviewed code again, compare once. This runs locally and creates no new queue request.

```sh
cd '/PASTE/THE/PRINTED/PATH' &&
(cd ./forecast-worker &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.94.0 --compare-job review < sample.json)
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}` and no warning. Stop on anything else. A match reproduces the saved answer for this input, including the 623 stockouts. It tells you nothing about a host’s speed or cost. [Check whether the real report can run separately](first-worker.md#try-your-90-second-report-on-primitive) before sharing any code or data.
