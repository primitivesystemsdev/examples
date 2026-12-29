# Will my TypeScript report still return the right answer?

A request taking exactly 200 ms meets a 200 ms budget. If you change `>` to `>=`, the worker can finish successfully and still count the wrong requests. This test checks the saved result against an answer you worked out independently.

[Have two or more examples?](#check-several-cases) Use one test to finish them in reverse order.

## Set up a small case

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x with npm 11 on macOS or Linux. Use a trusted development folder and synthetic data. The [npm example](../quick-report.md#choose-your-function) supplies the first two files. Stop after creating them if you only want to run the test.

- `report.mts` exports the self-contained `buildReport` function. The test copies only this module.
- `sample.json` contains your input. Include a value exactly on the boundary.
- Create `expected.json` with the answer. For the sample, 260 and 2,140 exceed 200. Use `{"overBudget":2}`.
- Save [check-report.mjs](check-report.mjs) beside those files. Review the test, the report and both JSON files. Make sure the report doesn't need credentials, network access or side effects.

If you already installed the exact CLI, skip this download and use its absolute path below. Otherwise run this once outside your app. Stop if the folder already exists or installation fails.

```sh
tools="$HOME/first-worker-0.54.0"
mkdir -m 700 "$tools" &&
npm install --prefix "$tools" --ignore-scripts --no-audit --no-fund --save-exact @primitivesystemsdev/first-worker@0.54.0
```

## Check the saved answer

From the folder containing the four files, approve running the reviewed code with `--reviewed`.

```sh
node check-report.mjs --reviewed "$HOME/first-worker-0.54.0/node_modules/.bin/primitive-first-worker"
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
node check-report.mjs --reviewed "$HOME/first-worker-0.54.0/node_modules/.bin/primitive-first-worker" --cases cases.json
```

Expect **one pass** covering both cases. This mode doesn't read `sample.json` or `expected.json`. It accepts only the name `cases.json` and checks the file before creating the temporary queue.

The test saves every case and discards the replies. New processes reopen the queue and finish the newest job first. After each job, the test checks the exact answer and confirms that older jobs are still pending with their original input.

Jobs are numbered in file order. With the `>=` bug, expect `Saved answer for check-1 differs from cases.json.` Failure messages leave out inputs, answers and worker output. They can include local file paths.

## Use your own report

Change `file` and `exportName` in the test for another self-contained module in the same folder. Keep the inputs small. Replace `cases.json`, or both `sample.json` and `expected.json`. For slower calculations raise `limitMs` above your expected runtime plus startup. It defaults to 15 seconds per process.

The test never needs an existing queue. Each child starts with an empty environment and Node file permissions. Treat the code as having your privileges. These limits don't isolate untrusted code or guarantee that networking is blocked. The test removes its temporary directory after a pass or failure. An interrupted test may leave a `first-worker-test-*` directory under the system temporary folder.
