# Transfer one worker skill offline

**Already have a reviewed checkout of this repository on the project machine?** [Copy one guide from it and check the copy](plugins.md). You don't need a ZIP or GitHub login.

When signed in, use the pinned GitHub CLI instructions for [Node](plugins.md#build-a-first-csv-export-worker), [FastAPI](plugins.md#try-a-first-fastapi-worker), [Django](plugins.md#try-a-first-django-worker), [Pydantic AI](plugins.md#try-a-first-pydantic-ai-worker) or [Vercel AI SDK](plugins.md#did-the-approved-job-start). To transfer a guide to a new project without a GitHub login, keep these instructions available offline. You need Bash or Zsh, `shasum`, `unzip` and `cmp`.

[JetBrains Junie and Devin Desktop](#find-the-skill-in-your-editor) both read `.agents/skills/` in a trusted project. To add more than one guide, repeat the steps with each ZIP and its own digest.

## Choose one guide

**Lost a reply from a PostgreSQL report?** Check the saved request before setting anything up. Use the steps for [FastAPI](#try-fastapi-with-postgresql-offline) or [Node](#recover-a-missing-postgresql-reply). Don't send or approve it again.

**Does your Node report take about 15 minutes?** [Choose a PostgreSQL mode](#choose-a-postgresql-mode-before-sql) before you run any SQL.

**Next.js App Router** · Download `first-nextjs-export-0b067c9b.zip` and `SHA256SUMS` from [the Next.js starter release](https://github.com/primitivesystemsdev/nextjs-background-jobs/releases/tag/first-nextjs-export-0b067c9b). Check the ZIP against that list and keep its approved digest separately. The [guide](https://github.com/primitivesystemsdev/nextjs-background-jobs/blob/0b067c9b052f55c4236d2bec45bda9f758e9cc48/skills/first-nextjs-export/SKILL.md) covers a lost POST response and a private CSV download. To run the [offline CSV check](https://github.com/primitivesystemsdev/nextjs-background-jobs/blob/0b067c9b052f55c4236d2bec45bda9f758e9cc48/README.md#offline-csv-check), bring the starter too. [Skip to verification](#verify-before-copying).

For the other guides, check [the skills-v1.40.0 release](https://github.com/primitivesystemsdev/examples/releases/tag/skills-v1.40.0) at commit [`4163105b`](https://github.com/primitivesystemsdev/examples/tree/4163105b1983a3e8b35299afcff48a388bc57856). Stop if the tag or selected asset is missing.

| Task | ZIP to transfer | Set `skill` to |
| --- | --- | --- |
| Check a serverless forecast later, run an invoice or recover a lost reply | `first-node-csv-worker-1.40.0.zip` | `first-node-csv-worker` |
| Add a long-running report to a Node, Next.js or TanStack Start app with PostgreSQL | `first-postgres-worker-1.40.0.zip` | `first-postgres-worker` |
| Compare FastAPI callbacks with saved jobs or build an invoice PDF | `first-fastapi-worker-1.40.0.zip` | `first-fastapi-worker` |
| Run a Django task in a separate process after commit | `first-django-worker-1.40.0.zip` | `first-django-worker` |
| Pick up an approved forecast after a Pydantic AI chat closes | `first-pydantic-ai-worker-1.40.0.zip` | `first-pydantic-ai-worker` |
| Check a saved Vercel AI SDK approval after the app quits | `approved-job-receipt-1.40.0.zip` | `approved-job-receipt` |

The Node.js and PostgreSQL guides changed in 1.40.0. [Check for shared disk](https://github.com/primitivesystemsdev/examples/blob/4163105b1983a3e8b35299afcff48a388bc57856/skills/first-node-csv-worker/SKILL.md) before starting a local queue. For live orders, [choose one setup command](https://github.com/primitivesystemsdev/examples/blob/4163105b1983a3e8b35299afcff48a388bc57856/skills/first-postgres-worker/SKILL.md#add-the-files-for-a-separate-report-queue) for Next.js, TanStack Start or plain Node. Already sent a report? Confirm the original ID and month as the same user before doing anything else.

| ZIP | SHA-256 |
| --- | --- |
| `first-node-csv-worker-1.40.0.zip` | `fa99a609598b5bab42b34859849f670024a55fc677fc36b8eb62bc77f080168d` |
| `first-fastapi-worker-1.40.0.zip` | `776b2265b3743011721b7cc9ab9618ca47f337462b288390263d50c15f5436ac` |
| `first-django-worker-1.40.0.zip` | `69f17d64e4745764ffa7e5818caa793caaffdcd57219a6df22e14f69d4fb435e` |
| `approved-job-receipt-1.40.0.zip` | `35d39a0e574239c05e914faa0e166b5779685cde42bfc29cd31807a397e54f1f` |
| `first-pydantic-ai-worker-1.40.0.zip` | `74617b8b61446c8b62a2ffd8af1f7131ada36c39670df08f3ab04fb86c54ce9c` |
| `first-postgres-worker-1.40.0.zip` | `bff108c14b748a1a60c495d1e87a930b10495cbe404b7420cb13925f5be915ae` |

**Does your app already use PostgreSQL?** Choose a trial by what the worker should read. Each trial is a separate download from its guide.

- **The exact numbers someone approved, in Python** · Bring [`fastapi-postgres-worker.zip`](#try-fastapi-with-postgresql-offline). The API saves the approved invoice amounts with the request. The worker uses that saved copy.
- **The orders in your database now, in Node** · Bring [`postgres-worker.zip`](#test-the-postgresql-routes-offline). The request saves an ID and a month. The worker reads the current orders when it runs, so later edits can change the report.

### Choose a PostgreSQL mode before SQL

This choice is for the Node worker. You can make it without a database. Ask the data owner whether any order, payment or refund for that month can still change, in any account.

| Your report | What to use |
| --- | --- |
| Orders can still change | **Short mode.** The report and its save must finish well within five minutes. If it takes 15, make it shorter or wait until the month is frozen. |
| The month is frozen and the report takes about 15 minutes | **Closed-month mode**, on a new queue used only for frozen months. Each attempt must finish well within 30 minutes, including the save. |
| An approval must be saved with the report request | The separate [pg example](../examples/approve-report/README.md) or [Prisma 8 example](../examples/prisma-report/README.md). Each needs its own queue. Both use short mode and don't show a 15 minute report. |

A past month may not be frozen. A November order can still be refunded in December. Use a separate queue for each mode.

Know what you have before you disconnect.

- **In the PostgreSQL guide ZIP** · You get the guide and license.
- **In `postgres-worker.zip`** · The Node worker, its web routes and sample orders. It has both short and closed-month modes.
- **Online examples** · The pg and Prisma approval code isn't in either ZIP. Save the pages you need, including the [Next.js setup for closed months](https://github.com/primitivesystemsdev/examples/blob/8ace752c2ad971720db350738067d478d43f908a/examples/next-postgres/README.md#run-a-15-minute-report-from-nextjs) and the [guide to keeping a worker running](https://github.com/primitivesystemsdev/examples/blob/8ace752c2ad971720db350738067d478d43f908a/examples/postgres-service/README.md).

For the full steps, read [Run a closed-month report](https://github.com/primitivesystemsdev/examples/blob/4163105b1983a3e8b35299afcff48a388bc57856/skills/first-postgres-worker/SKILL.md#run-a-closed-month-report) in the guide.

### Check the source and bring what you need

Check the repository owner, release and source before trusting the download. Run `shasum -a 256` with the ZIP filename. Compare its digest with its row in `SKILLS-SHA256SUMS`. The separate `SHA256SUMS` covers the plugin. Record the approved digest through a trusted channel independent of the transfer. A digest confirms matching bytes. A checksum traveling with a ZIP cannot establish who published it.

The Node CSV guide uses first-worker 0.32.0 for `--where`, 0.29.0 for the temporary CSV retry, 0.30.0 to [stage and compare a report from a named queue](../skills/first-node-csv-worker/SKILL.md#recover-or-change-the-function) and 0.26.0 for its other npm commands. Prepare the packages before disconnecting. The guide ZIP contains no executable worker. To [run the invoice in VS Code](../skills/first-node-csv-worker/SKILL.md#run-a-first-typescript-worker-in-vs-code) without npm, install the reviewed GitHub CLI extension v1.2.0 before going offline. The ZIP contains the guide and license only. To return 202 from your app, [connect the generated route](../skills/first-node-csv-worker/SKILL.md#return-202-from-your-own-server). Save the sample invoice, close the terminal and return to the same directory. Confirm the original ID and input. Both `work-checked` and `result-checked` take the same file on stdin and stop if the bytes have changed. Expect 250 cents for three items. On macOS or Linux, you can also set a deadline for that one pickup. Its queue demo compares one to four workers against a deadline. It shows how to check whether Node can load your function before you save work. Its forecast example compares a local result with a separate copy of the job. If an invoice POST times out, check the original ID and ordered amounts before polling. Workers generated by 0.11.0 have command-line `confirm` but lack the HTTP confirmation route. Read the JSON from `confirm` because a conflict also exits 0. Keep earlier workers and their original queues together.

[Install the GitHub CLI extension](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#install) separately to try the Python worker offline with `gh fastapi-worker demo`. The caller can exit as soon as it saves the job. The worker matches invoices of 50 and 75 cents to a payment of 125 cents. To [try a worker that waits for requests](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#try-it-in-two-terminals), bring the extension (v1.2.0 through v1.6.1) and its README before disconnecting. To [try losing a reply](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#recover-one-report-after-a-lost-202), bring v1.4.0 through v1.6.1 and install FastAPI and Pydantic 2 ahead of time. `gh fastapi-worker recover` runs a fresh trial with two customers. For a saved v1.5.0 through v1.6.1 sample, keep the original folder and the printed queue path. Follow [the receipt check](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#read-the-sample-receipt) with the original approved inputs. The ZIP contains the guide and license only.

To [build an invoice PDF](../skills/first-fastapi-worker/SKILL.md#build-an-invoice-pdf), get the full starter at the linked commit. The worker saves a report with the minimum invoice count or a no-match result. A fresh app serves the same bytes after a restart.

For a new router, download the [0.0.5 wheel and check its digest](../python/first_worker/README.md#add-a-worker-to-an-existing-fastapi-app) before going offline. The guide in skills-v1.40.0 uses the older 0.0.4 wheel. If the worker says an older release has pending jobs, keep the queue and return to the calculation revision on the receipt. For an app with existing handlers, also bring the approved `handoff.py` from the pinned starter if you need it. Some examples use earlier wheels. For the optional NiceGUI example, bring the [full starter](https://github.com/primitivesystemsdev/fastapi-background-worker/tree/e7f457261dff3d25f323044002b9c7bf89a3338c/nicegui_match) and its dependencies. Each skill ZIP contains only the guide and license.

For Django, bring the [separate invoice project](../python/django_invoice/README.md#start-from-an-empty-folder) and its approved dependencies too. For the four-request test, use [`django-invoice-request.zip`](https://github.com/primitivesystemsdev/examples/releases/tag/django-invoice-19f7f7f7) or the full checkout. The smaller invoice project omits that test.

For Pydantic AI, the guide is enough to review your app with a coding agent. To run the [Python demo](../python/CHAT.md) offline, also bring the [forecast download](https://github.com/primitivesystemsdev/examples/releases/tag/pydantic-chat-3120bf31), its checksum and the approved Python dependencies for your platform. The example uses TestModel with model requests disabled.

For Node with PostgreSQL, the [guide](https://github.com/primitivesystemsdev/examples/blob/4163105b1983a3e8b35299afcff48a388bc57856/skills/first-postgres-worker/SKILL.md) is enough to review your app or [check a request whose reply went missing](#recover-a-missing-postgresql-reply). If you also want the worker files or the [offline route test](#test-the-postgresql-routes-offline), bring `postgres-worker.zip` from [its separate release](https://github.com/primitivesystemsdev/examples/releases/tag/postgres-worker-5127c4ed). It isn't part of skills-v1.40.0 and has its own digest.

**Did a Drizzle approval go through?** Read [the original draft](https://github.com/primitivesystemsdev/examples/blob/4163105b1983a3e8b35299afcff48a388bc57856/skills/first-postgres-worker/SKILL.md#recover-a-lost-reply-first) with the same database and account. For the local exercise, bring the [Drizzle example](../examples/drizzle-report/README.md#try-it-locally), its PostgreSQL files and the packages in its setup steps. The guide ZIP contains instructions only.

Keep older ZIPs with their own approved checksums.

## Verify before copying

Place the selected ZIP beside the project folder. From the project root, set the skill and replace the placeholder with the approved 64 lowercase hex digits. For the [Next.js ZIP](https://github.com/primitivesystemsdev/nextjs-background-jobs/releases/tag/first-nextjs-export-0b067c9b), change the first two lines to `version=0b067c9b` and `skill=first-nextjs-export`. For the PostgreSQL guide for Node, set `skill=first-postgres-worker`. For an older copy, such as 1.36.0 or 1.23.0, set `version` to match and use the digest approved for that ZIP. Keep this shell open. Stop on any error.

```sh
version=1.40.0
skill=first-node-csv-worker
expected=REPLACE_WITH_APPROVED_ZIP_SHA256
archive="$PWD/../$skill-$version.zip"
worker_zip_files() {
  printf '%s\n' "$skill/LICENSE" "$skill/SKILL.md"
  if [ "$skill" = approved-job-receipt ]; then
    printf '%s\n' "$skill/references/acceptance.md"
  fi
}
check_worker_zip() {
  printf '%s  %s\n' "$expected" "$archive" | shasum -a 256 -c - &&
  test "$(unzip -Z1 "$archive")" = "$(worker_zip_files)" || {
    echo "Check the archive, skill name and digest." >&2
    return 1
  }
}
check_worker_zip &&
unzip -p "$archive"
```

Expect `OK`, the license and the guide. The approval guide also includes `references/acceptance.md`. Review every file. The ZIP contains no worker runtime. Commands such as `npx` and `uvx` may download and run separate code. Review those dependencies and get permission before running them.

## Add the reviewed copy

Check for an existing copy in your client first. Use a trusted project. These steps keep other skills intact and stop if the selected folder already exists. If setup stops partway through, inspect the folder before continuing.

```sh
(
  set -eu -o pipefail
  umask 077
  check_worker_zip || exit 1
  for folder in .agents .agents/skills; do
    test ! -L "$folder" || exit 1
    test -d "$folder" || mkdir "$folder" || exit 1
  done
  mkdir ".agents/skills/$skill" &&
  unzip -qn "$archive" -d .agents/skills
)
```

Run the comparison below and look for `All files match.` before using the guide. To check later, repeat the first block with the same ZIP and trusted digest, then run only this check.

```sh
(
  set -eu -o pipefail
  check_worker_zip
  for folder in .agents .agents/skills ".agents/skills/$skill"; do
    test ! -L "$folder" || exit 1
  done
  cd "./.agents/skills/$skill"
  set -- LICENSE SKILL.md
  if [ "$skill" = approved-job-receipt ]; then
    test "$(LC_ALL=C ls -1A)" = "$(printf 'LICENSE\nSKILL.md\nreferences')"
    test -d references && test ! -L references || exit 1
    test "$(LC_ALL=C ls -1A references)" = acceptance.md
    set -- "$@" references/acceptance.md
  else
    test "$(LC_ALL=C ls -1A)" = "$(printf 'LICENSE\nSKILL.md')"
  fi
  for file in "$@"; do
    test -f "$file" && test ! -L "$file" || exit 1
    unzip -p "$archive" "$skill/$file" | cmp - "$file"
  done
  echo 'All files match.'
)
```

Use this comparison for ZIP copies and keep the license. The [checkout and GitHub CLI checks](plugins.md#choose-the-check-for-your-copy) expect a different layout and reject the extra license file. For the approval guide, all three methods also check `references/acceptance.md`.

Clients that read `.agents/skills/` can use this project copy. [OpenCode V2](https://opencode.ai/docs/skills/#discovery) looks there too. Remove the matching HTTP source from the project if you intend to use only the local files. In a Git project, GitHub CLI 2.94.0 can show placement with `gh skill list --scope project --agent codex --json skillName,pinned`. Expect the selected name and `pinned: false`. This copy has no GitHub tracking metadata or automatic updates. For a newer version, review its release and compare any local edits before replacing files.

## Try FastAPI with PostgreSQL offline

**Already sent a request and lost the reply?** Don't POST or approve it again. Sign in as the same owner and GET the same URL, such as `/api/reports/march`. Compare `id`, `revision` and `inputSha256` with the original approval. If they match and the report is pending, check again later. If it succeeded, use the saved result. If the receipt is missing or different, stop and investigate. For a job saved in SQLite, check its original store. Changing databases doesn't move jobs.

For a new trial, get `fastapi-postgres-worker.zip` from [its own release](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-postgres-worker-e0ca0c25) before disconnecting. It isn't part of the guide ZIP or the 1.40.0 release. The preview needs Python 3.11+ with SQLite support, but no packages or database.

If you already have [v1.6.0 or v1.6.1 of the GitHub CLI extension](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#use-postgresql-without-a-shared-disk), put the ZIP in a fresh private folder, run `gh fastapi-worker init-postgres` there and follow the preview in its README.

To unpack it by hand, place the ZIP beside the project folder. From the project root, check it and extract it into a new temporary folder.

```sh
report_trial=
report_zip="$PWD/../fastapi-postgres-worker.zip"
printf '%s  %s\n' 33f295d886480f9875ec589d25c84ec0c1721268a368f2a1421452e7db51df2a "$report_zip" |
  shasum -a 256 -c - &&
report_trial="$(mktemp -d "${TMPDIR:-/tmp}/fastapi-postgres-worker.XXXXXXXX")" &&
unzip -q "$report_zip" -d "$report_trial" &&
printf '%s\n' "$report_trial"
```

Stop on any error. Review the files in the printed folder, then run the preview in the same shell.

```sh
(cd "${report_trial:?}/fastapi-postgres-worker" && python3 -EBS -m postgres_reports.preview)
```

Expect `{"minimumInvoices":2}`. Two sample invoices of 6,000 cents match a payment of 12,000 cents.

| Check | What it shows | What it needs |
| --- | --- | --- |
| Preview | The calculation works in memory. It saves no job and doesn't test the API, PostgreSQL or a restart. | Python only |
| Database test | Two simultaneous requests save one row. A new API process reads the result. Another worker finishes a different owner’s report while the first worker is interrupted. | A disposable PostgreSQL database and Python packages |

For the optional database test, follow **Test a restart on a disposable database** in `fastapi-postgres-worker/README.md`. Its `uv` command may download packages on the first run, so it isn't ready for offline use until they are cached. Expect four passes and zero skips. Without `TEST_REPORT_DSN`, the tests skip and show nothing about your database. Never point them at a database you need to keep.

## Test the PostgreSQL routes offline

This optional Node test needs `postgres-worker.zip` and Node 24.24+ on 24.x or 26.15.1+ on 26.x. It needs no npm packages or database. Place the ZIP beside the project folder. From the project root, check it against the digest in the guide and extract it into a new temporary folder.

Download [postgres-worker.zip from postgres-worker-5127c4ed](https://github.com/primitivesystemsdev/examples/releases/tag/postgres-worker-5127c4ed). Older releases use the same filename but have different digests, so this check rejects them.

```sh
starter="$PWD/../postgres-worker.zip"
printf '%s  %s\n' babd5972d7c3e385b8210edd0f8f2abba6ebfbbf1501553351b6b062b27f473c "$starter" |
  shasum -a 256 -c - &&
trial="$(mktemp -d "${TMPDIR:-/tmp}/postgres-worker.XXXXXXXX")" &&
unzip -q "$starter" -d "$trial" &&
printf '%s\n' "$trial"
```

Stop on any error. Review the files in the printed folder, then run the test in the same shell.

```sh
(cd "${trial:?}" && node --test postgres-worker/server/route.test.mjs)
```

The test calls the route handler directly. It checks that a request without an owner gets 401 before its body is read, that wrong methods and unknown paths are refused, and that both POST routes reject invalid or oversized input. It doesn't save or confirm a report, run a worker, or test your app's sign-in.

Testing those saved requests takes a live database and the `pg` driver, which is a separate install. The starter pins `pg` 8.23.1, so prepare its npm packages before disconnecting. [Choose a mode](#choose-a-postgresql-mode-before-sql) before running any SQL. With approval for a disposable PostgreSQL 17 database, follow **From the ZIP** in `postgres-worker/server/README.md`.

## Recover a missing PostgreSQL reply

These steps are for the Node worker. For FastAPI, [GET the original report URL](#try-fastapi-with-postgresql-offline) instead.

**Did you save an approval with the report?** Don't approve it again or use the web routes below. Check the original draft with the [pg check](../examples/approve-report/README.md#check-the-original) or your app's [Prisma `check` action](../examples/prisma-report/README.md#use-two-nextjs-server-actions).

If `POST /reports` timed out or returned 503, the report may already be saved. Stay signed in to the same account and send the original JSON body to `POST /reports/requests/confirm`. This only reads. Never submit again to check.

A 202 means the request is saved. Wait at least `Retry-After` seconds, then GET the `Location` path. Stop when you see `succeeded` or `failed`. If you get 409, find the original input for that ID.

A 404 or 503 leaves the outcome open. Keep the ID and input and confirm again later. For 400, 401 or 403, fix the request or sign-in before confirming again. A new save attempt needs explicit approval.

The sample command `node demo.mjs confirm` only checks `november` for `demo-alice`. Use the web route for your own request.

## Find the skill in your editor

For the Node guide in Copilot CLI, [check which copy the CLI lists](plugins.md#check-the-node-guide-in-copilot-cli).
An older copy in `.github/skills/` can take priority over the one you just copied.

Open the project that contains `.agents/skills/`. The `skills@1.11.0` CLI can miss this shared copy when filtering by `junie` or `windsurf`. Check in the client before installing another copy.

- In [Zed](../examples/own-function/zed/README.md#find-the-worker-skill-in-zed), check **AI → Skills** in the project tab. Keep the Node guide in `.agents/skills/` at the trusted worktree root even when the worker lives in a nested app.
- [JetBrains Junie](https://junie.jetbrains.com/docs/agent-skills.html) reads this project folder by default. Use `/skills` in Junie CLI to check that the guide is enabled.
- In [Devin Desktop](https://docs.devin.ai/desktop/devin-local/customizations) (formerly Windsurf), open **Agents → Customize → Skills** for Devin Local. [Cascade workflows](https://docs.devin.ai/desktop/cascade) use a separate folder and format.

To use the guide, type `/first-node-csv-worker`, `/first-postgres-worker` or `/first-fastapi-worker` in Junie CLI or Devin Local. You can ask “Show me how to recover the same result after closing the app. Ask before downloading anything or running commands.”
