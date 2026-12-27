# Run a stock report after a NestJS request ends

Will 350 units last a month? The warehouse wants to simulate a million
months of demand. That's 30 million daily draws. In a local run the
calculation took about a second, enough to block other requests if we ran
it inside the controller.

Try it with one NestJS app and one worker on the same machine. The app
saves an approved plan to SQLite and exits. A separate process does the
math. A new app reads the result even if you lost the first HTTP reply.

## Set up a private demo

Use Bash or Zsh on macOS or Linux with npm 11 and Node 24.24+ on 24.x
or 26.15.1+ on 26.x. Review [the controller](demo.mts), [the provider](reports.mts)
and [the synthetic plan](plan.json). From `examples/nest-report`, run the
following block. It downloads packages and compiles the app outside this
checkout. Stop on any error.

```sh
demo=$(mktemp -d "$HOME/nest-report.XXXXXXXX") &&
cp demo.mts reports.mts plan.json "$demo/" &&
cd "$demo" &&
printf '%s\n' '{"private":true,"type":"module"}' > package.json &&
npm install --ignore-scripts --no-audit --no-fund --save-exact \
  @nestjs/common@12.7.6 @nestjs/core@12.7.6 @nestjs/platform-node@12.7.6 \
  reflect-metadata@0.2.2 rxjs@7.8.2 typescript@5.9.3 @types/node@24.19.5 \
  @primitivesystemsdev/first-worker@0.54.0 &&
node node_modules/@primitivesystemsdev/first-worker/examples/first-worker.mjs --init --forecast &&
./node_modules/.bin/tsc demo.mts --module NodeNext --target ES2023 \
  --experimentalDecorators --emitDecoratorMetadata --strict --skipLibCheck &&
pwd -P
```

Save the printed path. Run each step in that directory. Review
`forecast-worker/forecast.ts` and `forecast-worker/first-job/job.json`.
The worker uses your permissions. This example uses `plan.json` in the
demo directory. Leave the generated `sample.json` alone.

## Save once

```sh
node forecast-worker/first-job/worker.mjs check-module &&
node demo.mjs save
```

Expect `202 {"status":"pending"}`. The [Nest Node adapter](https://docs.nestjs.com/fundamentals/testing)
sends `POST /reports/r2` in memory, with no listening port. The app checks
that `Location` points to `/reports/r2` and shuts down. The calculation
hasn't started.

## Recover a lost reply

Close the terminal if you like. In the original demo directory, run this
even if you missed the response from the save.

```sh
node demo.mjs read
```

This sends `GET /reports/r2`. It checks the original request ID, plan
bytes and saved definition in `job.json` without submitting work. An
existing answer can still be read if the source file has changed.
`check-module` and pickup check the entry file itself.

- **202 pending** means there's no saved result yet. A worker might be active.
- **200 succeeded** means you can use the result. Skip the pickup.
- **409 conflict** or **503 unknown** means stop. Check the original
  directory, plan and queue. Even one extra space changes the approved
  bytes. A missing receipt doesn't prove the save failed.

## Finish just this report

If the read returned 202 and no worker is active, run the approved job once.
After a timeout or a lost worker reply, repeat the read first.

```sh
node forecast-worker/first-job/worker.mjs work-checked warehouse-4-r2 --input-file plan.json &&
node demo.mjs read
```

Expect a worker receipt and then
`200 {"status":"succeeded","trials":1000000,"stockouts":64236}`.
Demand exceeded 350 units in about 6.4% of the simulated months.
The model draws daily demand from 0 to 20 units with a fixed seed.

## Use it in your app

- Both routes reject `r1` with 404 and treat everyone as the same user.
  The demo trusts the fixed plan on disk. Before exposing routes,
  authenticate the caller and look up the authorized revision on both
  requests. Require approval for saves and protect cookie-based writes
  against CSRF.
  Assign a unique key per owner and revision. Save the validated JSON
  bytes with that record. Never accept a queue key from the caller.
- Keep the API and worker on one host with a private, persistent disk.
  Rate-limit requests. Each check starts a short-lived helper process.
  Keep the original queue and worker code together for recovery.
- Use repeatable calculations. If a worker stops before saving the
  result, the calculation can run again. For additional pickup options
  see the [worker guide](../../docs/first-worker.md).
