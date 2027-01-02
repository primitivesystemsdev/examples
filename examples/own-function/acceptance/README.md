# Will my TypeScript report still return the right answer?

A request taking exactly 200 ms meets a 200 ms budget. If you change `>` to `>=`, the worker can finish successfully and still count the wrong requests. This test checks the saved result against an answer you worked out independently.

[Have two or more examples?](#check-several-cases) Use one test to finish them in reverse order.

[Will one worker finish both reports on time?](#time-a-burst-of-reports) You can measure the two cases without printing either answer.

## Set up a small case

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x with npm 11 on macOS or Linux. Use a trusted development folder and synthetic data. The [npm example](../quick-report.md#choose-your-function) supplies the first two files. Stop after creating them if you only want to run the test.

- `report.mts` exports the self-contained `buildReport` function. The test copies only this module.
- `sample.json` contains your input. Include a value exactly on the boundary.
- Create `expected.json` with the answer. For the sample, 260 and 2,140 exceed 200. Use `{"overBudget":2}`.
- Save [check-report.mjs](check-report.mjs) beside those files. Review the test, the report and both JSON files. Make sure the report doesn't need credentials, network access or side effects.

If you already installed the exact CLI, skip this download and use its absolute path below. Otherwise run this once outside your app. Stop if the folder already exists or installation fails.

```sh
tools="$HOME/first-worker-0.96.0"
mkdir -m 700 "$tools" &&
npm install --prefix "$tools" --ignore-scripts --no-audit --no-fund --save-exact @primitivesystemsdev/first-worker@0.96.0
```

## Check the saved answer

From the folder containing the four files, approve running the reviewed code with `--reviewed`.

```sh
node check-report.mjs --reviewed "$HOME/first-worker-0.96.0/node_modules/.bin/primitive-first-worker"
```

Expect **one pass** and exit code 0. The test creates a temporary queue, saves one request and discards the receipt. A new process checks the same request. The test verifies that a different input can't take over that ID, runs the original job and checks the saved answer and final counts.

To see a failure, use a disposable copy of the sample and change `>` to `>=` in `report.mts`. The count becomes 3. Review the change and repeat the command. Expect `Saved answer differs from expected.json.` and a nonzero exit. Restore `>` and check again.

## Check several cases

Use this to check your calculation before choosing a queue. Keep the same CLI, test and function. Save one to twelve synthetic cases in a regular file named `cases.json` beside the test. Keep it within 64 KiB. Work out each `expected` value by hand. Use unique field names and safe numbers. The test checks the file with `--check-input` before it asks the worker to save anything.

These two cases use the small `buildReport` function from the [npm example](../quick-report.md#choose-your-function).

```json
[
  {"input":{"budgetMs":200,"durationsMs":[199,200]},"expected":{"overBudget":0}},
  {"input":{"budgetMs":200,"durationsMs":[199,201]},"expected":{"overBudget":1}}
]
```

**The first case catches `>=` used instead of `>`.** Exactly 200 ms meets the budget, so the answer is 0. The bug returns 1. The second case returns 1 either way. It checks that 201 ms still counts as over budget.

Review `cases.json`, then run

```sh
node check-report.mjs --reviewed "$HOME/first-worker-0.96.0/node_modules/.bin/primitive-first-worker" --cases cases.json
```

Expect **one pass** covering both cases. This mode doesn't read `sample.json` or `expected.json`. It accepts only the name `cases.json` and checks the file before creating the temporary queue.

The test saves every case and discards the replies. New processes reopen the queue and finish the newest job first. After each job, the test checks the exact answer and confirms that older jobs are still pending with their original input.

Jobs are numbered in file order. With the `>=` bug, expect `Saved answer for check-1 differs from cases.json.` Failure messages leave out inputs, answers and worker output. They can include local file paths.

## Time a burst of reports

Would both reports finish within half a second if they arrived together? Use
the same `report.mts` and [two checked cases](#check-several-cases). Save
[check-burst.mjs](check-burst.mjs) beside them. Review all three files.
This step needs the [0.96.0 installation](#set-up-a-small-case). If you
still use 0.54.0 for the original test, leave it in place.

With permission, run the trusted, self-contained calculation once per case.
Use only synthetic inputs and code you can safely repeat. The calculation
runs with your permissions. Each attempt has up to two minutes to finish.

```sh
node check-burst.mjs --reviewed "$HOME/first-worker-0.96.0/node_modules/.bin/primitive-first-worker" 500
```

Expect `count` of 2. The tiny example should fit on one worker. Look at
`firstOnTimeSlots` in the summary.

- `1` means a single worker could finish both by the deadline.
- `2` means waiting behind the first report made the second late.
- `null` means neither setup met the deadline. If `lateEvenWithoutWaiting`
  is positive, at least one calculation took too long on its own.

The script times each calculation **in sequence** with a fresh temporary
queue, checks the expected answer and models simultaneous arrival in file
order. It rounds times up to at least 1 ms. This leaves out startup, database
work, transfer time and contention. Measure those in your app before
committing to a deadline. Keep quick work in the request when it fits.

Try 2 to 12 cases from different batch sizes and set the last argument to
your calculation budget in milliseconds. A wrong answer stops the trial
at that case. The summary leaves out inputs and answers. Even totals and
timings can be sensitive.

[Considering a hosted worker?](../../staged-cases/README.md) Check that a
second order fits the first job’s input rules before uploading anything.

## Use your own report

Change `file` and `exportName` in the test for another self-contained module in the same folder. Keep the inputs small. Replace `cases.json`, or both `sample.json` and `expected.json`. For slower calculations raise `limitMs` above your expected runtime plus startup. It defaults to 15 seconds per process.

The saved-answer test runs the worker with Node file permissions. Both checks start new child processes with an empty environment. The timing trial runs with your usual access. Treat the code as having your privileges. These limits don't isolate untrusted code or guarantee that networking is blocked. The test removes its temporary directory after a pass or failure. An interrupted test may leave a `first-worker-test-*` or `first-worker-burst-*` directory under the system temporary folder.
