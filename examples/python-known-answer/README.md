# Will my Python report give the same answer on a worker?

Before moving a slow report out of a request, check one case you can work
out by hand. This trial saves the input in a fresh SQLite queue, runs your
function in a second Python process and reads the saved answer. It prints
only a match and the result size. No install, account or server required.

**Lost a reply?** This trial discards its queue. A missing reply leaves the
outcome unknown. Stop and check for a running process before considering
another trial. For a real saved request, [check the original receipt](../../python/first_worker/app_jobs/README.md#check-a-saved-report-after-a-500).
Never use this example to recover or repeat it.

## Try the invoice report

Use a reviewed checkout on macOS or Linux with CPython 3.11+ and SQLite.
Read [the function](report.py) and [the input](input.json) first. The two
unpaid invoices add up to the review threshold exactly. Only a larger
total should trigger review. [The expected answer](expected.json) tests
that boundary.

From the repository root, with permission to run this synthetic case, use

```sh
cd examples/python-known-answer &&
  python3 -ISB compare.py report.py --function build_report \
    --input-file input.json --expect-file expected.json --run-trusted
```

Expect exit 0 and `{"resultMatches": true, "resultBytes": 40}`. The byte count
uses the [worker’s compact JSON encoding](../../python/first_worker/app_jobs/jobs.py).
A mismatch or invalid answer exits nonzero with no result on stdout.

## Check your own function

Keep the same directory and replace the three paths and function name.
Use a standalone, synchronous function that accepts and returns a nonempty
JSON object. Omit `--function` for `calculate(batch)`. Write the expected
answer independently. Object key order can differ. List order matters,
and `false`, `0` and `0.0` are distinct.

Use regular files on a trusted disk. Skip symlinks. The Python file can
be up to 256 KiB. Each UTF-8 JSON file and each compact object must fit in
64 KiB. Avoid duplicate keys, non-finite numbers and decimals that lose
precision as Python floats. Use integer cents for money.

**Trusted code and synthetic data only.** Imports and the function run
with your permissions. Use standard-library imports and avoid writes,
network calls and subprocesses. The trial silences the child’s output and
limits that process to 120 seconds. It provides no sandbox. A crash may
leave temporary files behind.

For a local Python test in this directory, import `compare` from `compare.py`
and call `compare("report.py", "input.json", "expected.json", function="build_report", run_trusted=True)`.
It returns the same dictionary or raises `TrialError`. Run the five offline
checks with `python3 -EBS test_compare.py`.

A match covers one synthetic calculation. To test ownership and recovery
with a persistent queue, [connect the worker to FastAPI](../../python/first_worker/app_jobs/README.md#connect-your-existing-app).
