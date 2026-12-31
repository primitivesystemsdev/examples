# Worker Planner for Dify

Six reports arrive within ten seconds. Two workers miss one deadline by two seconds. Would a third worker help? This tool compares worker counts using the timings you supply and tells you when a job takes too long even if it starts immediately.

## Try it

Use the [workflow with built-in nodes](https://github.com/primitivesystemsdev/examples/tree/main/examples/dify) for a single check. To reuse the tool across workflows, use your administrator’s approved installation process. Keep signature checks enabled. This source example has been tested with the SDK and CLI. It has no Marketplace listing or live Dify verification.

1. Add **Worker Planner → Compare worker counts** to a private workflow. No account with another service, credentials, model or outgoing API connection is required.
2. Set **Queue timings (JSON)** to the sample below or bind a string variable from the start node.
3. Connect **decision** to an IF/ELSE node. Use the text for a reader or the JSON message for all worker counts.

```json
{"source":"example","deadlineMs":60000,"maxWorkers":4}
```

- `fits` means at least one count worked. The example returns `firstOnTimeSlots` of 3.
- `add_workers` means every job fits alone but no tested count worked. Set `maxWorkers` to 2 to see this. Try a larger pool or stagger requests.
- `shorten_job` means a job already exceeds its deadline with no wait. Change `deadlineMs` to 44000 to see this. Look at `lateEvenWithoutWaiting`.
- `invalid` means the input failed validation. Check the format. No individual jobs are returned.

For your own sample, change the source to `timings` and supply 1–128 jobs in arrival order. Count from a common zero. Each run excludes its queue wait. Use whole milliseconds from 1 to 86,400,000 for runs and the deadline. Arrivals may also be zero. Keep the input within 8,192 characters and the worker limit between 1 and 64. Leave out any other fields.

```json
{"source":"timings","deadlineMs":5000,"maxWorkers":2,"jobs":[{"arrivalMs":0,"runMs":4000},{"arrivalMs":0,"runMs":4000}]}
```

One worker would finish the second job in eight seconds. Two workers finish both in four. A job that finishes exactly on the deadline counts as on time. Jobs start in arrival order, breaking ties in input order. The queue starts empty. Each worker runs one job at a time. The estimate assumes fixed speeds and skips startup, contention and retries.

The tool runs the calculation in the plugin process and submits no jobs. Use non-sensitive timings. The workspace may retain the trace. See the [privacy policy](PRIVACY.md).

## Check a local build

From a clean [source checkout](https://github.com/primitivesystemsdev/examples/tree/main/examples/dify/worker_planner), start at the repository root. Use Python 3.12 and [Dify CLI 0.6.20](https://github.com/langgenius/dify-plugin-daemon/releases/tag/0.6.20). The install downloads Python dependencies. The checks need no network.

```sh
set -eu
root="$PWD/examples/dify"
build=$(mktemp -d)
python3.12 -m venv "$build/venv"
py="$build/venv/bin/python"
"$py" -m pip install -r "$root/worker_planner/requirements.txt"
(cd "$root" && "$py" -B -m unittest test_worker_planner)
(cd "$root/worker_planner" && "$py" -B "$root/tests/check_worker_tool.py")
pkg="$build/worker_planner-0.0.1.difypkg"
dify plugin package "$root/worker_planner" -o "$pkg"
dify plugin checksum "$pkg"
unzip -Z1 "$pkg"
unzip -q "$pkg" -d "$build/extracted"
diff -r -x .difyignore "$root/worker_planner" "$build/extracted"
(cd "$build/extracted" && "$py" -B "$root/tests/check_worker_tool.py")
```

Inspect the archive contents and test in your own authorized Dify workspace before use. [Report a problem to Primitive Systems](https://github.com/primitivesystemsdev/examples/issues) with synthetic timings and the version you used.
