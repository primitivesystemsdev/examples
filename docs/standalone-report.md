# Check a month-end invoice report before choosing a queue

Try a TypeScript report as a Primitive job locally. Start with a synthetic month-end snapshot and an answer you can check by hand. No queue, account or upload is needed.

**Already tried to submit a run?** Stop and [read the original records](../examples/bring-a-job/TERMINAL.md#read-the-original-records). A lost reply can hide an accepted run.

## Set up one private app folder

Use Bash or Zsh, Node 24.24+ on 24.x or 26.15.1+ on 26.x, npm 11 and `shasum`. Use a trusted private folder outside Git and synced storage. Ask before creating the sample files and downloading First Worker with npx. Keep the same shell. Stop on any error.

Count only unpaid invoices. The two open balances add up to 1,200 + 345 = 1,545 cents.

```sh
umask 077
scratch=$(mktemp -d "${HOME:?}/invoice-report.XXXXXXXX") && cd "${scratch:?}" && pwd && (
set -Ce
cat > report.mts <<'TS'
type Invoice = { cents: number, paid: boolean }
export function summarize({ invoices }: { invoices: Invoice[] }) {
  let openCount = 0
  let dueCents = 0
  for (const { cents, paid } of invoices) {
    if (!Number.isSafeInteger(cents) || cents < 0) throw new Error("Invalid cents")
    if (paid) continue
    openCount++
    dueCents += cents
    if (!Number.isSafeInteger(dueCents)) throw new Error("Total exceeds safe integer range")
  }
  return { openCount, dueCents }
}
TS
printf '%s\n' '{"invoices":[{"cents":1200,"paid":false},{"cents":800,"paid":true},{"cents":345,"paid":false}]}' > sample.json
printf '%s\n' '{"openCount":2,"dueCents":1545}' > expected.json
)
```

## Plan without running the report

```sh
first_worker() {
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 "$@"
}
first_worker --check-stage-input < sample.json &&
first_worker --check-entry './report.mts#summarize' &&
first_worker --plan-example './report.mts#summarize' invoices expected.json < sample.json
```

Look for `"ok":true`, then `Static ESM link passed`. Keep the plan with `"answerSource":"expected-file"`, `"timeoutSeconds":30` and five paths, sizes and SHA-256 hashes. Require `"stop":true`, `"stagingAuthorized":false` and `"submissionAuthorized":false`.

## Write and inspect the five files

**Stop and get explicit approval to write the five files in a new private `review/` folder.** If staging may have started, wait for it to finish and use only the check below.

```sh
first_worker --stage-example './report.mts#summarize' invoices expected.json review < sample.json
```

Expect `Staged jobs/invoices.ts locally with your expected answer.` Check from the same app folder.

```sh
first_worker --check-example './report.mts#summarize' invoices expected.json review < sample.json &&
(cd review && shasum -a 256 package.json jobs/* comparison.json && cat package.json jobs/* comparison.json)
```

Require `Match. All 5 files match`. Even a wrong total can pass this check. It verifies file contents against the current inputs without running the report. Compare each hash by path with the approved plan and read all five files. Stop on any difference. Check that the export is callable and has no dynamic imports, `require()` or side effects.

## Run the reviewed copy locally

**Get separate approval to run this code locally with your permissions.** Keep the original sample bytes, including the newline.

```sh
first_worker --compare-job review < sample.json
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"invoices"}`. Here `matchesSavedResult` means the SHA-256 of `JSON.stringify(result)` matched the digest staged from `expected.json`. This checks one local example and creates no worker receipt. Stop on a mismatch or `hostedTrialIssue`.

## Would this work for your report?

Use one self-contained `.ts` or `.mts` file up to 256 KiB and a [wrapped input](../examples/bring-a-job/README.md#input-and-result-limits) up to 256 KiB. The expected answer must be non-null JSON up to 64 KiB, exactly as `JSON.stringify` emits it, including key order. One final LF is optional.

For a fresh trial of a 90-second report, add `--timeout-seconds 120` before `<` on all three `-example` commands and `--compare-job` (30–3,600 seconds, one attempt).

Hosted jobs can’t call APIs or query your database. If you need live data, [choose a worker with access](worker-placement.md#choose-where-the-job-runs). For this 30-second example, set `stage="$scratch/review"` to [estimate the cost locally](worker-hosting.md#check-the-cost-before-uploading-a-job). Ask before downloading build tools. Stop before deployment. Ask before deploying, then ask separately before sending input and spending credit.
