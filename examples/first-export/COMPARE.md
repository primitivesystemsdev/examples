# Does the TypeScript job still produce the same CSV?

If you followed [First Node CSV Worker](https://www.aitmpl.com/component/skills/development/first-node-csv-worker) with First Worker 0.1.1, you already have the comparison. From `first-export/` after the optional SDK 0.2.0 step, use Node 24.24+ on 24.x. Review the worker and job first. Both run with your permissions.

```sh
node --test check-result-sdk.mjs
```

The [test](check-result-sdk.mjs) runs the TypeScript job for November 2026. It simulates the download and [compares every byte](check-result.mjs) with `buildExport("2026-11")` from the SQLite worker. The sample runs offline, opens no queue and submits nothing. A pass checks the current code for one month. [Check a saved CSV separately](../../docs/first-worker.md#save-a-csv-from-an-older-starter).

| November sample | SQLite worker | TypeScript job | Comparison |
| --- | --- | --- | --- |
| Original | 100,000 rows | 100,000 rows | Pass, 2,377,880 bytes |
| Only `rowCount` changed | 2 rows | 100,000 rows | Fail, 67 vs 2,377,880 bytes |
| Both changed | 2 rows | 2 rows | Pass, 67 bytes |

## Try the mismatch in a copy

Start in the unedited starter with the SDK installed. In Bash or Zsh on macOS or Linux, this creates a private subfolder, copies only the example code and changes the worker to two rows.

```sh
(
  set -eu
  probe=$(mktemp -d ./csv-check.XXXXXXXX)
  mkdir "$probe/jobs"
  cp check-result.mjs check-result-sdk.mjs verify-job.mjs "$probe/"
  cp jobs/csv-export.ts jobs/csv-export.json "$probe/jobs/"
  grep -Fxq 'const rowCount = 100_000;' worker.mjs
  sed 's/^const rowCount = 100_000;/const rowCount = 2;/' worker.mjs > "$probe/worker.mjs"
  cd "$probe"
  pwd -P
  node --test verify-job.mjs
  node --test check-result-sdk.mjs
)
```

Expect four passes from `verify-job.mjs`. It checks the original TypeScript sample alone. The final command should exit 1 with “The selected file does not match the local export for this month.”

Open the printed folder. In its `jobs/csv-export.ts`, change `const ROWS = 100_000;` to `const ROWS = 2;`. Run `node --test check-result-sdk.mjs` from that folder again. Expect one pass. The original `verify-job.mjs` still expects 100,000 rows, so it will fail on the smaller job.
