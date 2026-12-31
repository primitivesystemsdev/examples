# Did the report finish after the tab closed?

**Already tried to submit or unsure?** Skip setup and approval. For a terminal submission, [read the original records](https://github.com/primitivesystemsdev/examples/blob/0c74e6cad665ad3282c6379816f591fbaaf98f22/examples/bring-a-job/TERMINAL.md#read-the-original-records). For a Next.js submission, keep the original account, request ID and database and [check that request](https://github.com/primitivesystemsdev/examples/blob/0c74e6cad665ad3282c6379816f591fbaaf98f22/examples/next-hosted-report/README.md#check-after-a-lost-approval-reply). Never submit again to check.

For a new trial, start after the server saved a receipt but the browser missed the reply. The Next.js server helper checks the same saved report using the real SDK. The session, receipt and HTTP replies are synthetic. SQLite runs in memory. No app server, hosted account, credentials or paid submission.

## One-time SDK setup

Use macOS or Linux, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Review the seven files in the new `next-report-recovery/` directory. From the app root, download the SDK only with permission. The private prefix keeps the install separate from the app. Stop on error or an existing dependency directory.

```sh
(
  set -e
  cd next-report-recovery/bring-a-job
  mkdir -m 700 node_modules
  npm install --prefix . --workspaces=false --ignore-scripts --no-save --package-lock=false --no-audit --no-fund @primitivesystemsdev/sdk@0.2.4
)
```

## Rehearse offline

Run this from the app root. It takes no input and checks the SDK file before importing it.

```sh
env -i PATH="$PATH" node --no-global-search-paths next-report-recovery/bring-a-job/recover-report.mjs
```

Expect `missing` for a different owner, then `pending` and `matched` for the original owner. The browser gets the sales total of **750 cents**. The check must leave the receipt unchanged and submit zero jobs.

The private operator check shows a simulated **$0.009000** approved hold and **$0.006000** settled cost for that run. Nothing was charged. While the run is pending there’s no verified amount. Keep the separate approval record and check permission each time. Never return billing details to the browser.

Stop here. A [hosted trial](https://github.com/primitivesystemsdev/examples/blob/0c74e6cad665ad3282c6379816f591fbaaf98f22/examples/next-hosted-report/README.md#prepare-your-report-once) is separate and can cost money. It needs an approved deployment, a durable private database, session checks and explicit approval of the reviewed input and cost. Use a fixed, non-sensitive snapshot. For live rows use a [database worker](https://github.com/primitivesystemsdev/examples/blob/bcd4a25ac563140248aa6ed63c8b0414208deacd/examples/next-postgres/README.md).
