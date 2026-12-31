"""Run with python3 -B python/test_process_exports.py from the repository root."""

import io
import json
import subprocess
import sys
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path

if __package__:
    from . import process_exports as example
else:
    import process_exports as example

HERE = Path(__file__).resolve().parent


def run(*args, stdin=""):
    return subprocess.run([sys.executable, "-EBS", *map(str, args)], cwd=HERE,
                          input=stdin, capture_output=True, text=True, timeout=120)


def run_replaced(function, jobs):
    """Swap the calculation and capture everything the parent and workers print."""
    return run("-c", "import os, process_exports as p\n"
               f"p.calculate, p.JOBS = {function}, {jobs!r}\n"
               "raise SystemExit(p.main(['1']))")


class ProcessExportsTest(unittest.TestCase):
    def test_calculation(self):
        months = example.calculate((1, 13))
        self.assertEqual(len(months), 12)
        self.assertEqual(months[:2], [6380 + 6820, 6416])  # Invoices 0 and 12, then 1.

    def test_rounding(self):
        for readings, expected in (((10, 10, 10), [0, 0, 1]), ((10, 2_000_009, 3_000_011), [0, 1, 4])):
            self.assertEqual(list(example._row(*readings).values()), expected)
        with self.assertRaises(ValueError):
            example._row(10, 9, 11)

    def test_reject_unsupported_batches_before_creating_workers(self):
        for jobs, workers in (([], 1), ([0] * 129, 1), ((1,), True), ((1,), 3)):
            with self.assertRaises(ValueError):
                example.measure(int, jobs, workers)
        with self.assertRaises(ValueError):
            example._row(0, 0, 86_400_000_000_001)

    def test_one_worker_keeps_job_order(self):
        rows = example.measure(example.calculate, [(n, 10) for n in range(5)], 1)
        starts = [row["startedAtMs"] for row in rows]
        self.assertEqual(len(starts), 5)
        self.assertEqual(starts, sorted(starts))

    def test_planner_accepts_both_process_counts(self):
        for count in ("1", "2"):
            timed = run(HERE / "process_exports.py", count)
            self.assertEqual((timed.returncode, timed.stderr), (0, ""))
            plan = run(HERE.parent / "examples/dify/plan.py", "--timing-log", 86_400_000, 2, stdin=timed.stdout)
            self.assertEqual(plan.returncode, 0)
            self.assertEqual(json.loads(plan.stdout)["plan"]["count"], len(example.JOBS))

    def test_worker_output_stays_out_of_trace(self):
        result = run_replaced("print", ("private-input",))
        self.assertEqual((result.returncode, result.stderr), (0, ""))
        self.assertEqual(json.loads(result.stdout).keys(), {"arrivedAtMs", "startedAtMs", "finishedAtMs"})

    def test_failure_prints_no_rows_or_inputs(self):
        # The first case fails after a success. os._exit kills only the child.
        for function, jobs in (("int", (1, "private-input")), ("os._exit", (3,)), ("iter", ("private-input",))):
            result = run_replaced(function, jobs)
            self.assertEqual((result.returncode, result.stdout, result.stderr), (1, "", example.FAILED + "\n"))

    def test_bad_invocation(self):
        for args in ([], ["0"], ["3"], ["1", "2"], ["private-input"]):
            with redirect_stdout(io.StringIO()) as out, redirect_stderr(io.StringIO()) as err:
                self.assertEqual(example.main(args), 2)
            self.assertEqual((out.getvalue(), err.getvalue()), ("", example.USAGE + "\n"))


if __name__ == "__main__":
    unittest.main()
