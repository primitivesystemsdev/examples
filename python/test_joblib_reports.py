import importlib.util
import io
import itertools
import json
import threading
import unittest
from contextlib import redirect_stderr, redirect_stdout
from functools import partial
from unittest import mock

if __package__:
    from . import joblib_reports
else:
    import joblib_reports

timing_log = joblib_reports.timing_log


def rows(log):
    return [json.loads(line) for line in log.splitlines()]


async def later():
    pass


@unittest.skipUnless(importlib.util.find_spec("joblib"), "Requires the optional joblib package")
class JoblibReportsTest(unittest.TestCase):
    def test_pre_dispatch_controls_overlap(self):
        # The first job reports whether the second starts while it is running.
        for mode, timeout, overlaps in ((1, 0.05, False), (2, 10, True)):
            with self.subTest(mode=mode):
                second, seen = threading.Event(), []
                jobs = [lambda: seen.append(second.wait(timeout)), second.set]
                log = rows(timing_log(jobs, pre_dispatch=mode))
                self.assertEqual(seen, [overlaps])
                if mode == 1:
                    self.assertGreater(log[1]["startedAtMs"], log[0]["startedAtMs"])

    def test_keeps_submission_order_and_runs_once(self):
        clock, calls, last_ran = threading.local(), [], threading.Event()

        def job(number):
            if number == 1:
                self.assertTrue(last_ran.wait(10))
            calls.append(number)
            clock.now = getattr(clock, "now", 0) + number * 1_000_000
            if number == 4:
                last_ran.set()

        with mock.patch.object(joblib_reports, "monotonic_ns", lambda: getattr(clock, "now", 0)):
            log = rows(timing_log([partial(job, n) for n in range(1, 5)], pre_dispatch=2))
        self.assertEqual(calls, [2, 3, 4, 1])
        self.assertEqual([row["finishedAtMs"] - row["startedAtMs"] for row in log], [1, 2, 3, 4])

    def test_rounding_and_exact_fields(self):
        for end, finished in ((1_999_999, 2), (3_000_000, 3)):
            with mock.patch.object(joblib_reports, "monotonic_ns", side_effect=[7, 2_000_006, end + 7]):
                log = timing_log([lambda: "private result"], pre_dispatch=1)
            self.assertEqual(log, f'{{"arrivedAtMs":0,"startedAtMs":1,"finishedAtMs":{finished}}}\n')
        too_long = [0, 0, joblib_reports.MAX_RUN_MS * 1_000_000 + 1]
        with mock.patch.object(joblib_reports, "monotonic_ns", side_effect=too_long):
            self.assertRaises(ValueError, timing_log, [int], pre_dispatch=1)

    def test_refuses_unusable_timings(self):
        for readings in ([1, 0, 2], [0, 2, 1], [0, 2 ** 53 * 1_000_000, 2 ** 53 * 1_000_000]):
            with mock.patch.object(joblib_reports, "monotonic_ns", side_effect=readings):
                self.assertRaises(ValueError, timing_log, [int], pre_dispatch=1)

    def test_rejects_bad_input_before_running(self):
        ran, endless = [], itertools.count()
        good = partial(ran.append, 1)
        for jobs in (endless, iter([good]), [], [good] * 129, [good, None], [good, later]):
            self.assertRaises((TypeError, ValueError), timing_log, jobs, pre_dispatch=2)
        for mode in (0, 3, True, "2*n_jobs"):
            self.assertRaises(ValueError, timing_log, [good], pre_dispatch=mode)
        self.assertEqual((ran, next(endless)), ([], 0))
        self.assertEqual(len(rows(timing_log([good] * 128, pre_dispatch=2))), 128)

    def test_failures_reach_the_caller_once(self):
        calls = []

        def fail():
            calls.append(1)
            raise RuntimeError("failed")

        self.assertRaises(RuntimeError, timing_log, [int, fail, int], pre_dispatch=1)
        self.assertEqual(calls, [1])
        for unfinished in (lambda: later(), lambda: iter([])):
            self.assertRaises(TypeError, timing_log, [unfinished], pre_dispatch=1)

    def test_cli(self):
        for args, code, count in (([], 2, 0), (["3"], 2, 0), (["1", "2"], 2, 0), (["2"], 0, 6)):
            with redirect_stdout(io.StringIO()) as out, redirect_stderr(io.StringIO()):
                self.assertEqual(joblib_reports.main(args), code)
            self.assertEqual(len(rows(out.getvalue())), count)


if __name__ == "__main__":
    unittest.main()
