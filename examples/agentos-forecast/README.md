# Pick up a stock forecast in a later AgentOS session

Will 350 units cover a month of demand? Have one tool ask before saving the
plan. Close that session, run the simulation separately, then open a read-only
tool to get the answer. The demo calls AgentOS `ToolExecutor` directly.
It needs no model, API key or hosted job.

Use macOS or Linux with Node 24.24+ on 24.x or 26.15.1+ on 26.x. From the
examples repository root, create a private project on a persistent disk.

```sh
demo=$(mktemp -d "$HOME/agentos-forecast.XXXXXXXX") &&
  cp examples/agentos-forecast/forecast.mts "$demo/" &&
  cd "$demo" &&
  printf '%s\n' '{"private":true,"type":"module"}' > package.json &&
  npm install --ignore-scripts --omit=optional --save-exact \
    @framers/agentos@0.24.13 typescript@5.9.3 @types/node@22.20.8 \
    @primitivesystemsdev/first-worker@0.17.0 &&
  node node_modules/.bin/primitive-first-worker --init --forecast
```

Stay in `$demo`. Skip the generator's separate sample request. Review
`forecast.mts` and `forecast-worker/forecast.ts`, then type `yes` if you
approve saving this input.

```sh
node forecast.mts save
```

Even if you lost the reply, start a fresh process in the same directory.

```sh
node forecast.mts check
```

For `pending`, review and run the printed `work-next --id …` command if
you want to do the work. It runs local code with your permissions and a
30-second limit. Run `node forecast.mts check` again, including after a
timeout, before deciding whether to retry. Expect **64,236 stockouts in
1,000,000 simulated months**, with a total shortfall of 946,868 units.

## Review the same forecast for a hosted worker

After `check` succeeds, stay in `$demo`. The generator’s `demo-1` and
`sample.json` are for a different, 10,000-trial run. Use this terminal
command to check the saved plan and stage its million-trial input and
TypeScript job locally. It runs no forecast and uploads nothing.

```sh
node forecast.mts stage &&
  cat forecast-worker/review/input.json && printf '\n' &&
  cat forecast-worker/review/jobs/*
```

Stop on error or an existing `review/` directory. Inspect the input,
calculation, wrapper and manifest (one attempt, 30 seconds). Only if you
trust the files, run the staged job locally with your permissions.

```sh
node node_modules/.bin/primitive-first-worker --compare-job forecast-worker/review \
  < forecast-worker/review/input.json
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`.
For an optional [offline bundle and credit check](../bring-a-job/README.md#check-the-npm-forecast),
use the installed 0.17.0 checker with this 30-second manifest.

```sh
forecast="$PWD/forecast-worker"
first="$PWD/node_modules/.bin/primitive-first-worker"
```

Get approval for the guide’s build tools. Keep this `first` path instead
of changing checker versions. Leave `mode=check` and add
`--max-credit-micro-usd 10000` before the final `&&` on the `--check-preview`
line. Stop after the previews. This checks the saved estimate against a
one-cent budget and sets no spending cap.
Get separate approval for the exact account, job, input and cost before
any upload or run.

## Use it in an app

- Load an authorized plan from your app. Supply the verified user ID and
  allowed persona capabilities. The CLI uses a synthetic user and grants
  itself those capabilities. Keep the executor scoped to this plan and user.
- Register `forecastTool(plan, review)` with `forecast:save` for a human
  approval prompt. In a later session register only `forecastTool(plan)`
  with `forecast:read`. The tools take no model-supplied arguments. Keep
  the pickup command, request ID and review files in the operator terminal.
- Keep the owner and plan revision stable across tool calls. A fresh call
  ID is normal. Checking compares the original input bytes and job definition.
  On `conflict`, restore the original plan or approve new work under a new
  revision. On `unknown`, check the original queue and input before taking
  action. A missing or unreadable queue can give the same answer.
