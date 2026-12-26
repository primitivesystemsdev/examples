# How often would another 50 units prevent a shortage?

A warehouse gets ten units each morning. Daily orders use zero to 20 units.
Start each simulated year with 100 units in reserve, then try 150 against
the same orders. Count a year once if stock ever drops below zero.

## Compare the reserves locally

Use Node 24.24+ on 24.x in an ESM app. The [job](../jobs/stock-year.ts)
uses BigInt and needs a TypeScript target of ES2020 or newer. The shadcn
item adds `@primitivesystemsdev/sdk@0.2.3`. Review that dependency, the job,
its [manifest](../jobs/stock-year.json) and the [check](check.mjs).
From the root of the app where you installed the item, run

```sh
node forecast-job/check.mjs
```

```json
{"seed":41,"years":1000,"at100":379,"at150":199,"fewerYearsShort":180}
```

The extra 50 units prevented a shortage in 180 of these 1,000 synthetic
years. The check calls the job twice. It writes no files, uses no account
and makes no network requests.

Keep this small example local. [Measure a representative workload](https://github.com/primitivesystemsdev/examples/blob/9a59e37977da94e0a72529ffdf2aaaab86e05a28/examples/netlify-forecast/README.md#measure-your-calculation-first)
and compare the [faster local version](https://github.com/primitivesystemsdev/examples/blob/9a59e37977da94e0a72529ffdf2aaaab86e05a28/examples/netlify-forecast/local/README.md).
If the calculation must outlive a request and you cannot
keep a worker running, Primitive can run it from three numbers alone.
Keep database reads, credentials and customer data in your app.

## Optional preview

With approval for the [separate verified CLI and builder](https://github.com/primitivesystemsdev/examples/blob/9a59e37977da94e0a72529ffdf2aaaab86e05a28/docs/validate-typescript.md#keep-the-two-installations-separate),
use CLI 0.2.0 from its own tool directory and esbuild 0.28.2 with its platform
binary in this app. Keep the installed SDK. From the app root, in a clean
shell without credentials, replace the tool path and run

```sh
cli=/path/to/tool/node_modules/.bin/primitivectl
"$cli" validate jobs/stock-year.ts --json &&
"$cli" deploy --dry-run jobs/stock-year.ts --json
```

Both commands build locally and save preview plans. Stop at `preview`.
Check the three files (job, manifest and SDK), bundle digest, one 1,800-second
attempt and maximum credit hold. Ignore the suggested apply command.

## Before a hosted run

One run takes one input, for example `{"seed":41,"reserve":100,"years":1000}`.
Expect `stockouts: 379`. Get separate approvals for deployment and for
spending credit on each run. The [Netlify example](https://github.com/primitivesystemsdev/examples/blob/9a59e37977da94e0a72529ffdf2aaaab86e05a28/examples/netlify-forecast/README.md#connect-an-existing-netlify-app)
shows how to add server-side authorization and durable receipts. This
item supplies the calculation and local check only.

Save the owner, approved input, version and request ID before submitting.
After a lost response, [check the original request with GET](https://github.com/primitivesystemsdev/examples/blob/9a59e37977da94e0a72529ffdf2aaaab86e05a28/examples/netlify-forecast/README.md#recover-a-lost-response)
as the same owner. If acceptance is unknown, preserve the record and stop
for reconciliation. Even a retry with the same key can start paid work.
