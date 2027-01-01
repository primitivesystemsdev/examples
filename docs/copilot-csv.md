# Check a saved CSV in GitHub Copilot CLI

Did the terminal close while saving your CSV? SQLite can hold a finished
export even if the file on disk is incomplete. Check both from an idle,
trusted local Copilot CLI session outside the starter directory. The checks
run offline without a model call, MCP server or worker.

## Prepare the checks once

Use macOS or Linux with Node 24.24+ on 24.x or 26.15.1+ on 26.x. With
permission, download the [First Worker 0.91.0 archive](https://registry.npmjs.org/@primitivesystemsdev/first-worker/-/first-worker-0.91.0.tgz)
as `worker.tgz` in a new private directory outside the project. From that
directory in a regular terminal, verify the archive before extracting the CLI
and its helpers. On Linux you can replace `shasum -a 256` with `sha256sum`.

```sh
printf '%s  worker.tgz\n' 0dcab8f137a6a409f78e7327262f7f53786626ef4bfd8c325631b94a0ad7bfd4 | shasum -a 256 -c - &&
tar -xzf worker.tgz package/package.json package/examples/first-worker.mjs package/examples/check-job-input.mjs package/examples/first-export/check-csv.mjs package/examples/first-export/save-csv.mjs &&
pwd -P
```

Stop on error. Review the extracted files. Replace `/tools` below with the
printed path. Nothing needs installing in the starter.

## Check the original request

Stop the app and workers. Confirm the original private directory and disk.
Different queues can reuse the same ID and month. Replace `/original/first-export`
with its absolute path. Keep the path quotes and use the original ID, month
and filename. The sample uses `november`, `2026-11` and `november.csv`.

Enter each line yourself at the **Copilot CLI prompt** using the
[`! COMMAND` shortcut](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference#global-shortcuts-in-the-interactive-interface).
The shell command and its output stay out of the conversation context.
If you're unsure your version supports this shortcut, use a regular terminal
instead and omit the leading `!`.

```text
! (cd '/original/first-export' && node '/tools/package/examples/first-worker.mjs' --check-csv november 2026-11)
```

Continue only on exit 0 and `{"status":"succeeded"}`. The stored CSV matches
its byte count and SHA-256. On `pending`, stop. A running job and a restore
that lost all four result fields can both look pending. On error, keep all
SQLite files together. Never resubmit to check.

## Did the file match?

If you already attempted a save, compare the original filename.

```text
! (cd '/original/first-export' && node '/tools/package/examples/first-export/save-csv.mjs' --check november 2026-11 november.csv)
```

Only exit 0 with `"status":"verified"` confirms every byte matches. On a
missing file or a mismatch, stop and keep any existing file. Neither check
loads starter code, prints CSV rows or writes a file.

If you never attempted a save, follow the [manual save steps](first-worker.md#save-a-csv-from-an-older-starter)
separately.
