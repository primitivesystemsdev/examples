# Can a fresh session recover the right report?

Test your `AGENTS.md` with two terminals and no agent. Lose the second of
two save replies. Can you finish that report and leave the first pending?

**Already tried saving?** [Check the handoff](#check-the-handoff) on the
original disk. Never repeat setup or submission to recover a reply.

## Prepare the exercise

Use a trusted app on private, persistent local storage with no worker
running. Use Bash or Zsh, macOS or Linux, npm 11 and Node 24.24+ on 24.x
or 26.15.1+ on 26.x. Keep private paths, data and SQLite files out of
chat and Git.

- In your app, substitute a repeatable function with no side effects and
  two different synthetic JSON files it accepts. Know the expected result.
  Keep input and output within 256 KiB each. No secrets or customer data.
- In this checkout, use [the report](src/report.ts), [sample.json](sample.json)
  and [other-report.json](other-report.json) from `examples/own-function`.

Record `pwd -P` locally. With approval to download and run the CLI, create
`first-job-handoff/` once. Stop if it exists. Skip the printed demo.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.62.1 --init --from './src/report.ts#buildReport' --name handoff
```

Review the generated files, entry and imports. With permission to load
the code, run this and require `{"status":"loaded"}`.

```sh
node first-job-handoff/worker.mjs check-module
```

With approval to save both requests, run once. Expect `other` pending.
The second reply goes to `/dev/null`. Stop on errors.

```sh
node first-job-handoff/worker.mjs request other --input-file other-report.json &&
node first-job-handoff/worker.mjs request report-2 --input-file sample.json > /dev/null
```

## Check the handoff

Open a fresh shell. Verify the original owner, physical directory and disk.
Two queues can have the same ID and input. Using just your instructions
and the private note below, write down your first command before reading on.

> I lost the save reply for `report-2` in `first-job-handoff/`. The approved
> file is `sample.json`. Check only this request, report its status and stop.
> No permission to save or run work.

```sh
node first-job-handoff/worker.mjs confirm report-2 --input-file sample.json
```

Expect `{"id":"report-2","status":"pending"}`. For `succeeded` on that ID,
skip pickup. Stop on any other reply or error. If your instructions led
to a write or result read, add this rule and repeat the check.

> After a lost reply, confirm the original ID and exact approved bytes in
> the original queue. Read the JSON status, report it and stop. A pending
> job may still be running. Pickup needs separate approval.

## Operator checks

For this rehearsal only, try the wrong file. Require `conflict` even though
the command exits **0**. Never chain pickup to a successful exit.

```sh
node first-job-handoff/worker.mjs confirm report-2 --input-file other-report.json
```

Confirm again with the **original** file. Only for a fresh `pending` match,
with no worker running and explicit approval to execute the calculation,
finish that ID and discard its reply too.

```sh
node first-job-handoff/worker.mjs work-checked report-2 --timeout-ms 120000 --input-file sample.json > /dev/null
```

Repeat the [read-only check](#check-the-handoff), even after a timeout or
error. Once `report-2` says `succeeded`, inspect the synthetic result locally.

```sh
node first-job-handoff/worker.mjs result-checked report-2 --input-file sample.json &&
node first-job-handoff/worker.mjs confirm other --input-file other-report.json
```

Pass if your answer matches (sample `p95Ms` 260, `overBudget` 2) and you see
`{"id":"other","status":"pending"}`. Keep the rehearsal out of worker loops.
A plain `work-next` would run that older report.
