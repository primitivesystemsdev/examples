# Reopen an assistant-ui report after the app stops

Will 350 units cover next month's orders? Simulate a double click, lose the
reply and close the app. A separate Node process can finish the
forecast. Open a fresh thread and see one answer.

This follows assistant-ui’s [external store example](https://github.com/assistant-ui/assistant-ui/tree/f4f2c971b9ea5eba4a562c48050b9e23fe20dfbe/examples/with-external-store).
The app rebuilds the messages from a saved request. The exercise uses
React server rendering and in-process Fetch requests. It needs no browser,
model, API key or running server.

## Run the check

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x, npm 11 and one private,
persistent local disk. From `examples/assistant-ui-report`, review the files
and install the pinned dependencies. Only installation needs the network.

```sh
npm ci --ignore-scripts --no-audit --no-fund &&
npm test
```

[The test](report.test.mjs) creates a temporary worker and launches a new
process for every step. It checks that two appends send one POST, a missing
queue stays missing and repeated reads leave the SQLite file unchanged.
It removes its temporary folder when finished.

## Try the restart yourself

Already attempted a save? Return to the same folder and [check the request](#check-the-request).

For a new report, save the printed path. Generate the local worker once.
Skip the separate `demo-1` walkthrough printed by setup.

```sh
pwd -P &&
node node_modules/@primitivesystemsdev/first-worker/examples/first-worker.mjs --init --forecast
```

Stay in `examples/assistant-ui-report` for every command. Review the generated
`forecast-worker/forecast.ts`, `forecast-worker/sample.json` and
`forecast-worker/first-job/job.json`. [The app](demo.mjs) reserves
`restock-1` for the original sample. Submit once and close the terminal.

```sh
node demo.mjs send
```

Expect `{"posts":1,"reply":"discarded"}`. The caller deliberately ignores
the response. Only a read can tell you whether the request was saved.

### Check the request

In a new terminal, return to the original example folder. Keep the whole
`forecast-worker` directory and the exact input bytes.

```sh
node demo.mjs check
```

If the status is `pending` and no worker is active, run the calculation
once. For `succeeded`, the answer is already in the HTML. On any error
stop and check the original folder, files and queue. Keep the attempt
marker even if the first reply was lost.

```sh
node forecast-worker/first-job/worker.mjs work-checked restock-1 --input-file forecast-worker/sample.json &&
node demo.mjs check
```

Demand exceeded stock in **623 of 10,000 simulated months**. Run
`node demo.mjs check` again. You should see the same question and answer.

## Use the React component

[ReportThread](report-runtime.mjs) uses `useExternalStoreRuntime` from
`@assistant-ui/core/react`. Give each approved report a stable React key.
In a client component, supply the current report and a save callback.

```jsx
<ReportThread key={revision} report={report} save={async () => {
  setReport({ status: "sending" });
  try {
    setReport(await saveApprovedReport());
  } catch {
    setReport({ status: "unknown" });
  }
}} />
```

Use `null` only for a fresh approval. The callback should POST once and
return the validated JSON response. On a reload or an explicit check, GET
the saved revision. Show `unknown` on failure. Each read replaces the
answer under the same message ID. The component never polls.

The demo trusts one local user. Keep the generated handler on the server.
Before serving other users, replace the fixed lookup with session and
ownership checks on every read and write. Require approval and CSRF
protection for writes. Store the owner, revision, attempt and exact input
in the app before submitting. Derive the job key there. A client-side
double-click guard only protects one mounted component.

This small simulation keeps the check fast. Use a worker for a repeatable
calculation that needs to outlive the app. Keep external side effects out
of it. A disposable filesystem can lose the queue.
