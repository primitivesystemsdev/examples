# Where should my background job run?

A report takes 90 seconds. The request times out after 10, and the report has to finish after the tab closes. [Try it on one machine](https://primitivesystemsdev.github.io/examples/where/#report). The worker can pick up the request from a private local queue while the app is stopped.

Change one answer at a time.

- [Already have a queue that meets the deadline?](https://primitivesystemsdev.github.io/examples/where/#queue) Keep it.
- [Separate machines with no shared local disk?](https://primitivesystemsdev.github.io/examples/where/#stateless) If an approval, save or submission is uncertain, stop and check the original request as its owner. Don’t retry it. For a new calculation, [save one local report](#save-or-check-one-local-report) or open **Compare a stock forecast offline**. Already matched the answer? [Return to your staged copy](#compare-your-saved-report-locally).
- [Lambda stock forecast behind API Gateway?](https://primitivesystemsdev.github.io/examples/where/#lambda) If a reply went missing, check the original report with `GET` as the original owner. Never repeat the `POST`. Stop on `409 unknown`. For new work, open **New work? Try the forecast offline** for a pinned ZIP. Expect 379 stockouts with no AWS account or deployment.
- [Sensitive report on separate machines?](https://primitivesystemsdev.github.io/examples/where/#private) If you have PostgreSQL, [try a month-end report](../../examples/postgres-worker/README.md) in a disposable database. Check that the right account sees the result. Open **Try a worker with PostgreSQL** on the page for the commands.
- [Approved PDF in Next.js?](https://primitivesystemsdev.github.io/examples/where/#statement) Recover the original revision and check access again. A billing change must not change the approved pages. Try the six local checks with synthetic data.
- [Live orders in a 90-second CSV?](https://primitivesystemsdev.github.io/examples/where/#orders) With separate machines and no suitable queue, [use your own TypeScript query on PostgreSQL](../../examples/postgres-report/README.md) for a report that returns up to 64 KiB of JSON. For sample orders, open **Try a worker with PostgreSQL** for the Next.js and TanStack Start commands.
- [Can the work stop with the tab?](https://primitivesystemsdev.github.io/examples/where/#browser) Consider a Web Worker if the browser can run the calculation and the user can see the code and data.

The page uses the same [decision function](../../examples/worker-planner/placement.mjs) as the [Worker Planner MCP server](../../examples/worker-planner/README.md#choose-where-a-job-runs). It starts no jobs and sends no answers. Only the named examples have links. If you copy the seven answers to a coding agent, review them first. The [OpenCode plugin](../../docs/check-job-input.md#choose-a-worker-in-opencode) takes the same answers.

## Get a plan for the code you already have

[Choose a job](https://primitivesystemsdev.github.io/examples/where/#report), check the seven answers and open **Take these answers to a coding agent**. Review the prompt. **Copy prompt** puts it on the clipboard. If the button is unavailable, select the text. Only the preset name goes in the URL. Your coding agent may share pasted text with its model provider.

For a first worker on one machine, look for a save route, private queue directory and a way to read the same result after a restart. [Already have a queue that works?](https://primitivesystemsdev.github.io/examples/where/#queue) The plan should use it. A possible save needs a read-only check in the original project before you try anything new.

## Check your own function when you have no queue

Your TypeScript report takes 90 seconds and there’s no queue. The data is small and not sensitive. If your agent already has Worker Planner connected, it can get a checklist for your function without seeing the code. Worker Planner 1.13.0, 1.12.0, 1.11.2, 1.11.1, 1.11.0, 1.10.1 and 1.10.0 support both paths. Version 1.9.0 only has the checklist for a report without a shared disk.

**Already tried to submit the report, or unsure?** Stop here. Check the original request or receipt as its owner. Never submit again to find out.

1. Open the [report with no shared disk](https://primitivesystemsdev.github.io/examples/where/#stateless) or the [report on one server](https://primitivesystemsdev.github.io/examples/where/#report) and check all seven answers against your app. Continue only if the page suggests **Compare two worker options** or **Run a local worker**.
2. Open **Take these answers to a coding agent**, then **Have a TypeScript function but no queue? Ask Worker Planner**.
3. Choose **Copy TypeScript prompt** and paste it into your agent. You can also select the text under that button.
4. Tell the agent whether the report may already have been submitted. For new work, it checks that the planner lists `typescript_function`. For a shared disk, it also checks the connection details for a version with the local checklist. Then it makes one call.

With no shared disk, expect `compare_hosted` from this call.

```json
{"existingQueueMeetsDeadline":false,"mayRunInRequest":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive","exampleFor":"typescript_function"}
```

With a shared private disk, expect `local_worker` from this call.

```json
{"existingQueueMeetsDeadline":false,"mayRunInRequest":false,"mayRunInBrowser":false,"sharedPrivateDisk":true,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive","exampleFor":"typescript_function"}
```

Look for the checklist in `example`. Read `example.existingJob` first. For a new report, check `example.checkInput`. If the path differs or `example` is missing, stop and compare the call with the answers on the page. Don’t change the disk answer to get a hosted checklist.

A local worker uses `--check-input`. A hosted comparison uses `--check-stage-input` to check the stricter input rules locally. Versions 1.10.0 and 1.10.1 show the hosted check for both paths. For a local job, use `--check-input` instead.

The planner returns commands without running them. Your function hasn’t been read or tested yet. Decide separately whether to download the CLI, check a synthetic sample or run the function. If the planner doesn’t list `typescript_function`, or you share a disk and can’t confirm a version with the local checklist, make no call and [read the source example](https://github.com/primitivesystemsdev/examples/blob/main/examples/worker-planner/README.md#check-a-typescript-report-you-already-have) instead.

If you change the disk answer, the prompt changes with it, so copy it again. If your answers no longer fit, the block disappears and its prompt is cleared. A large or sensitive job doesn’t fit, even on a shared disk. The Lambda and approved PDF examples have their own steps and don’t show it.

## Check the answer in a terminal

Open **Check in a terminal** on the page to copy a command with your current answers. Use Bash or Zsh on macOS or Linux with npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. The 90-second report on one server gives you this command.

```sh
printf '%s\n' '{"existingQueueMeetsDeadline":false,"mayRunInRequest":false,"mayRunInBrowser":false,"sharedPrivateDisk":true,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive"}' | npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.49.0 --where
```

Expect `path` to be `local_worker`. Change `sharedPrivateDisk` to `false` and expect `compare_hosted`.

You can [review the CLI](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.49.0) before npm downloads it. The check runs locally and starts no job.

## Can the report survive a restart?

Already tried the [workspace forecast](https://github.com/primitivesystemsdev/examples/tree/edddb625774e75fc6f36c262fcfba5e8a40b415d/examples/workspace-forecast#read-the-original-request)? Check the original ID in `apps/web` first. The comparison saves `demo-1`. Only the Fetch route saves `route-demo-1`. The steps below start a separate route example.

Start at the root of a trusted checkout on macOS or Linux. Use Bash or Zsh with Node 24.24+ on 24.x or 26.15.1+ on 26.x. The commands below run offline. Keep the same shell open and stop on any error.

```sh
cli="$PWD/examples/first-worker.mjs" &&
  printf '0,90000\n' | node "$cli" --size 10000 2
```

Look for `"lateEvenWithoutWaiting":1` and `"firstOnTimeSlots":null`. Even with an idle worker the report misses its deadline. The command uses a simulated 90-second job and a 10-second limit.

Try a quick stock forecast in separate processes. Each call exits before the next one starts.

```sh
folder=$(mktemp -d "$HOME/forecast-check.XXXXXXXX") &&
  cd "$folder" && node "$cli" --init --forecast &&
  cd forecast-worker && pwd -P &&
  cat forecast.ts sample.json route-demo.mjs first-job/job.json
```

Keep the printed folder path. Skip the suggested `demo-1` command. Review the four files. If you trust the code, run `node route-demo.mjs save` **once**.

Run `node route-demo.mjs read` in that same folder, even if the first reply went missing. Expect `202` and `pending`. Only then, with no other worker running, finish the request. If it already returned `200`, skip this step. On any other result, stop and keep the folder.

```sh
node first-job/worker.mjs work-checked route-demo-1 --timeout-ms 120000 < sample.json &&
  node route-demo.mjs read
```

Expect `200` with 623 `stockouts` and a `totalShortfall` of 9774. The calls used in-memory HTTP requests. The queue on disk kept the result. If you lose the final reply, read again using the same folder.

### No shared disk in production?

Compare that saved result with a standalone copy of the function. While still in `forecast-worker/`, create a new `review/` directory with a 120-second limit. If the directory already exists, stop and check its contents.

```sh
node "$cli" --stage-job route-demo-1 measure review --timeout-seconds 120 < sample.json &&
  cat review/jobs/*
```

Read all three files. If you trust them, compare the original input in the same shell.

```sh
node "$cli" --compare-job review --timeout-seconds 120 < sample.json
```

Expect `"mode":"local"` and `"matchesSavedResult":true`. This checks one sample locally. If you see `hostedTrialIssue`, stop before building or uploading. The generated input rules can reject other values your function accepts. [Review the limits](../../examples/bring-a-job/README.md#input-and-result-limits) before deciding whether to host it. No upload or deployment has taken place.

**What if the laptop shuts down after sending the request?** Stay in the original `forecast-worker/` with `cli` set to the checkout’s `examples/first-worker.mjs`. If you already tried a hosted submission, [read the original records](../../examples/bring-a-job/TERMINAL.md#read-the-original-records) instead. Otherwise, [review the offline rehearsal](../../examples/bring-a-job/check-answer.mjs). It uses a simulated service and temporary records.

```sh
(
  set -o pipefail
  unset JOBS_API_KEY
  node "${cli:?}" --check-stage route-demo-1 measure review --timeout-seconds 120 < sample.json &&
    node first-job/worker.mjs result-checked route-demo-1 < sample.json |
    node "${cli%/*}/bring-a-job/check-answer.mjs" review sample.json --rehearse
)
```

Stop on any error. Expect `"timeoutSeconds":120`, `"simulationOnly":true` and one simulated run in each case. After a saved reply, `unverified` means you have a receipt but still need to check the answer. After a lost reply, `unknown` means you can’t tell whether the request was accepted. Never submit again to find out.

To [prepare one hosted trial](../../examples/bring-a-job/TERMINAL.md#start-with-the-local-match), keep this stage with `scratch=$(pwd -P)` and `stage="$scratch/review"`. Use the longer job’s build step and `local_id=route-demo-1`. The separate npm example uses `demo-1` and 30 seconds. Get separate approval to upload code and to spend credit on a run.

## Save or check one local report

On the [no shared disk page](https://primitivesystemsdev.github.io/examples/where/#stateless), open **Save or check one local report**. It starts with **check only**. For a possible save, return to the original directory, disk, worker version, ID and unchanged input. Never save again to check. For a hosted attempt, [read the original records](../../examples/bring-a-job/TERMINAL.md#read-the-original-records) instead.

For new work, use a private development machine with persistent storage. Check the input and TypeScript file first. Try the packing example with three units and five units in boxes of six. Expect two boxes. The example tests recovery. A sum that small can stay in the request.

Choose **New report**. Get approval before downloading, creating files, loading code and saving. Skip the installer’s `demo-1`. Save `report-1` once, close the terminal and confirm in the same directory. Stop on conflict or error. A pending report can still be running. With approval and no active worker, run it once and confirm again. Only `succeeded` lets you read the result. Check the answer before comparing. The comparison runs the code once more.

## Compare your saved report locally

For work in progress, keep the original directory and CLI version. In your trusted app root, use the exact synthetic `sample.json` and replace `report-1` with the completed ID from `first-job/`. Keep the job name `measure`. For `first-job-v2/`, add `--name v2` before `--timeout-seconds` in each staging and check command. Leave the comparison command alone.

Use Bash or Zsh on macOS or Linux, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. [Review the CLI](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.82.0) before npm downloads it. For a report that takes 91–120 seconds, change `120` to `180` on every `--timeout-seconds` line you use and keep the example local.

**First comparison?** Create one copy and keep the printed path. If you may have started, skip to the next block. Stop if the path is unknown.

```sh
unset stage &&
  scratch=$(mktemp -d "${HOME:?}/bring-job.XXXXXXXX") &&
  review="$scratch/review" &&
  printf "%s\n" "$review" &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.0 --stage-job report-1 measure "$review" --timeout-seconds 120 < sample.json &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.0 --check-stage report-1 measure "$review" --timeout-seconds 120 < sample.json &&
  cat "$review/jobs/"* &&
  stage=$review
```

**Already have a copy?** Return to the original app root with the same worker, function and `sample.json`. Use the same ID, name and time limit. At the prompt, paste the printed path without quotes. The check reads all five files without running the code.

```sh
unset stage &&
  printf "Original review folder? " &&
  IFS= read -r review && test -n "$review" &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.0 --check-stage report-1 measure "$review" --timeout-seconds 120 < sample.json &&
  cat "$review/jobs/"* &&
  stage=$review
```

A match confirms the contents. It cannot identify the original request.

Stop on any error. Check the queue name, read all three job files and keep the folder private. Changing the limit requires a fresh stage. If you trust the code, get separate approval to run it again with your permissions in the same shell.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.0 --compare-job "${stage:?}" --timeout-seconds 120 < sample.json
```

Look for `"matchesSavedResult":true`. If `hostedTrialIssue` appears, stop before building or uploading. This checks one input locally. It uploads nothing and approves no hosted run.

## Use it offline

From the root of this checkout with Node 24.24+ on 24.x or 26.15.1+ on 26.x, use Bash or Zsh.

```sh
folder=$(mktemp -d "$HOME/worker-choice.XXXXXXXX") &&
  node worker-pilot/where/build.mjs > "$folder/index.html" &&
  printf '%s\n' "$folder/index.html"
```

Open the printed file in your browser. The questions and suggestions work offline. Following a link to another page needs a connection.

To check every combination of the seven answers, run `node --test examples/worker-planner/placement.test.mjs` from the same checkout.
