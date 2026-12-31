"""Run from the repository root with python3 -EBS -m unittest python.test_observe_exports"""

import asyncio
import json
import subprocess
import sys
import unittest
from pathlib import Path

if __package__:
    from .observe_exports import MAX_JOBS, MAX_MS, MAX_TIME, ExportWindow
else:
    from observe_exports import MAX_JOBS, MAX_MS, MAX_TIME, ExportWindow

MS = 1_000_000
PLAN = Path(__file__).resolve().parents[1] / "examples" / "dify" / "plan.py"


def replay(text):
    run = subprocess.run(
        [sys.executable, "-EBS", str(PLAN), "--timing-log", "100000", "2"],
        input=text, capture_output=True, text=True, check=True, timeout=15,
    )
    return json.loads(run.stdout)


class FakeClock:
    """Starts away from zero so the tests also prove times are relative."""

    def __init__(self):
        self.ns = 5_000 * MS

    def __call__(self):
        return self.ns

    def advance(self, ns):
        self.ns += ns


def rows(window):
    return [tuple(json.loads(line).values()) for line in window.timing_log().splitlines()]


class ObserveExportsTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.clock = FakeClock()
        self.window = ExportWindow(self.clock)

    def run_job(self, ns=0):
        with self.window.arrive():
            self.clock.advance(ns)

    def assert_refused(self, reason, window=None):
        with self.assertRaisesRegex(RuntimeError, f"timings refused: .*{reason}"):
            (window or self.window).timing_log()

    def test_planner_reads_an_85_second_wait(self):
        first = self.window.arrive()
        with first:
            self.clock.advance(10_000 * MS)
            second = self.window.arrive()
            self.clock.advance(80_000 * MS)
        self.clock.advance(5_000 * MS)
        with second:
            self.clock.advance(90_000 * MS)

        text = self.window.timing_log()
        self.assertEqual(
            text,
            '{"arrivedAtMs":0,"startedAtMs":0,"finishedAtMs":90000}\n'
            '{"arrivedAtMs":10000,"startedAtMs":95000,"finishedAtMs":185000}\n',
        )
        result = replay(text)
        self.assertEqual(result["observed"], {
            "maxWaitMs": 85_000, "maxTotalMs": 175_000, "lastFinishMs": 185_000,
        })
        self.assertEqual(result["plan"]["firstOnTimeSlots"], 2)
        self.assertEqual(result["plan"]["comparisons"][0]["maxWaitMs"], 80_000)

    async def test_keeps_arrival_order_for_ties_and_reverse_completions(self):
        async def work(job, gate):
            with job:
                await gate.wait()

        gate_a, gate_b = asyncio.Event(), asyncio.Event()
        a, b = self.window.arrive(), self.window.arrive()
        self.clock.advance(10_900_000)
        c = self.window.arrive()  # 10.9 ms, rounds down to 10
        self.clock.advance(9_100_000)
        task_b = asyncio.create_task(work(b, gate_b))
        await asyncio.sleep(0)  # b starts at 20 ms
        self.clock.advance(5 * MS)
        task_a = asyncio.create_task(work(a, gate_a))
        await asyncio.sleep(0)  # a starts at 25 ms
        self.clock.advance(5 * MS)
        gate_b.set()
        await task_b  # 30 ms
        self.clock.advance(10_500_000)
        with c:  # 40.5 to 42.5 ms
            self.clock.advance(2 * MS)
        self.clock.advance(7_500_000)
        gate_a.set()
        await task_a  # 50 ms

        self.assertEqual(rows(self.window), [(0, 25, 50), (0, 20, 30), (10, 40, 42)])

    def test_rounds_like_the_node_helper(self):
        for elapsed in (0, 1, MS, MS + 1):
            self.run_job(elapsed)
        self.clock.advance(899_998)
        queued = self.window.arrive()  # 2.9 ms
        self.clock.advance(100_000)
        with queued:  # A 0.1 ms wait crosses a millisecond and reads as 1.
            self.clock.advance(MS)
        self.assertEqual(
            rows(self.window), [(0, 0, 1), (0, 0, 1), (0, 0, 1), (1, 1, 3), (2, 3, 4)],
        )

    def test_failed_and_cancelled_work_is_timed_and_raises_the_same_error(self):
        for error in (ValueError("private"), asyncio.CancelledError()):
            with self.assertRaises(type(error)) as caught:
                with self.window.arrive():
                    self.clock.advance(2 * MS)
                    raise error
            self.assertIs(caught.exception, error)
        self.assertEqual(rows(self.window), [(0, 0, 2), (2, 2, 4)])

    def test_each_arrival_starts_once(self):
        job = self.window.arrive()
        with job:
            with self.assertRaisesRegex(RuntimeError, "already been started"):
                with job:
                    self.fail("the work ran twice")
            self.clock.advance(3 * MS)
        with self.assertRaisesRegex(RuntimeError, "already been started"):
            with job:
                self.fail("the work ran twice")
        self.assertEqual(rows(self.window), [(0, 0, 3)])

    def test_refuses_empty_waiting_and_running_windows(self):
        self.assert_refused("no arrivals")
        job = self.window.arrive()
        self.assert_refused("unfinished")
        with job:
            self.assert_refused("unfinished")
        self.assertEqual(rows(self.window), [(0, 0, 1)])

    def test_refuses_one_arrival_too_many_without_blocking_its_work(self):
        for _ in range(MAX_JOBS):
            self.run_job()
        self.assertEqual(replay(self.window.timing_log())["plan"]["count"], MAX_JOBS)

        ran = False
        with self.window.arrive():
            ran = True
        self.assertTrue(ran)
        self.assertEqual(len(self.window._rows), MAX_JOBS)
        self.assert_refused("more than 128 arrivals")

    def test_accepts_a_one_day_run_and_arrival_then_refuses_more(self):
        self.run_job(MAX_MS * MS)
        self.run_job()
        self.assertEqual(rows(self.window), [(0, 0, MAX_MS), (MAX_MS, MAX_MS, MAX_MS + 1)])
        self.clock.advance(MS)
        self.run_job()
        self.assert_refused("an arrival is more than")

        self.window = ExportWindow(self.clock)
        self.run_job(MAX_MS * MS + 1)
        self.assert_refused("a run took more than")

    def test_refuses_a_finish_time_the_planner_cannot_read(self):
        job = self.window.arrive()
        self.clock.advance((MAX_TIME - 1) * MS)
        with job:
            pass
        observed = replay(self.window.timing_log())["observed"]
        self.assertEqual(observed["lastFinishMs"], MAX_TIME)

        late = ExportWindow(self.clock)
        job = late.arrive()
        self.clock.advance(MAX_TIME * MS)
        with job:
            pass
        self.assert_refused("a finish time is more than", late)

    def test_a_bad_clock_spoils_the_log_but_not_the_work(self):
        def broken():
            raise OSError("clock failed")

        error = ValueError("work failed")
        for now in (broken, lambda: 1.0, lambda: True):
            window = ExportWindow(now)
            with self.assertRaises(ValueError) as caught:
                with window.arrive():
                    raise error
            self.assertIs(caught.exception, error)
            self.assert_refused("did not return an int", window)

        self.run_job(-1)
        self.clock.advance(MS)
        self.run_job()
        self.assert_refused("clock went backward")

    def test_default_clock(self):
        window = ExportWindow()
        with window.arrive():
            pass
        [(arrived, started, finished)] = rows(window)
        self.assertEqual(arrived, 0)
        self.assertLess(started, finished)


if __name__ == "__main__":
    unittest.main()
