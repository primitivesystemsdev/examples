# Does the TypeScript job still produce the same CSV?

Need only the rows below a threshold? [Check a smaller report before choosing a host](../bring-a-job/CSV.md). The full CSV needs a file. Even a 63,338-byte extract can exceed the limit for a JSON answer.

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

For SQLite alone, [test recovery with a two-row CSV](#test-recovery-after-changing-the-csv) without installing the SDK.

## Try the mismatch in a copy

Start in the unedited starter with the SDK installed. In Bash or Zsh on macOS or Linux, this creates a private subfolder, copies only the example code and changes the worker to two rows.

```sh
(
  set -eu
  probe=$(mktemp -d ./csv-check.XXXXXXXX)
  mkdir "$probe/jobs"
  cp worker.test.mjs check-result.mjs check-result-sdk.mjs verify-job.mjs "$probe/"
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

## Test recovery after changing the CSV

Use the printed folder above. To try this without the SDK, copy just `worker.mjs` and `worker.test.mjs` into a new private directory and set `rowCount` to `2` in the copy. Leave the original queue and worker together.

Five tests in the 0.1.1 starter still expect 100,000 rows. Keep the checks for concurrent workers, a lost reply and a changed month. In the copied `worker.test.mjs`, replace the entire `const succeeded = ...;` declaration with an expected result you can check by hand.

```js
const expectedCsv = "account,month,row,total_cents\n" +
  "alice,2026-11,0,0\n" +
  "alice,2026-11,1,17\n";
const succeeded = {
  ...pending,
  status: "succeeded",
  rows: 2,
  bytes: Buffer.byteLength(expectedCsv),
  sha256: createHash("sha256").update(expectedCsv).digest("hex"),
};
```

In the replay test, replace the five lines from `const lines = csv.split("\n");` through the assertion on `lines[100_000]` with this check.

```js
assert.equal(csv, expectedCsv);
```

From the copy, run `node --test worker.test.mjs`. Expect all eight tests to pass. Change `17` to `18` in the expected CSV alone and run again. The byte count stays at 67 but the digest changes and the tests should fail. Restore `17`.

For your own columns, update the header and small inputs in the first test too. Write the expected CSV independently of `buildExport` so a bug in the calculation can't supply its own answer.
