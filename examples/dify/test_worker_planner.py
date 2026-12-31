"""Run from dify/ with python -m unittest test_worker_planner."""

import json
import unittest

from worker_planner.planner import plan_json


def timings(pairs, deadline, workers):
    return json.dumps({
        "source": "timings",
        "deadlineMs": deadline,
        "maxWorkers": workers,
        "jobs": [{"arrivalMs": arrival, "runMs": run} for arrival, run in pairs],
    })


class PlannerTest(unittest.TestCase):
    def test_example(self):
        raw = '{"source":"example","deadlineMs":45000,"maxWorkers":3}'
        result = plan_json(raw.ljust(8192))
        self.assertEqual(result, {
            "source": "example", "deadlineMs": 45000, "maxWorkers": 3,
            "count": 6, "lateEvenWithoutWaiting": 0, "firstOnTimeSlots": 3,
            "comparisons": [
                {"slots": 1, "late": 5, "p95WaitMs": 105000, "p95TotalMs": 120000,
                 "maxWaitMs": 105000, "maxTotalMs": 120000, "lastFinishMs": 130000},
                {"slots": 2, "late": 4, "p95WaitMs": 47000, "p95TotalMs": 62000,
                 "maxWaitMs": 47000, "maxTotalMs": 62000, "lastFinishMs": 72000},
                {"slots": 3, "late": 0, "p95WaitMs": 20000, "p95TotalMs": 45000,
                 "maxWaitMs": 20000, "maxTotalMs": 45000, "lastFinishMs": 45000},
            ],
        })

    def test_queue_delay_and_slow_job_are_different(self):
        jobs = [(0, 4000), (0, 4000), (1000, 2000), (9000, 1000)]
        self.assertEqual(plan_json(timings(jobs, 5000, 2))["firstOnTimeSlots"], 2)
        for deadline, too_slow in [(4999, 0), (3999, 2)]:
            result = plan_json(timings(jobs, deadline, 2))
            self.assertIsNone(result["firstOnTimeSlots"])
            self.assertEqual(result["lateEvenWithoutWaiting"], too_slow)

    def test_nearest_rank_and_maximum_trace(self):
        day = 86_400_000
        result = plan_json(timings([(day, day)] * 128, day, 64))
        self.assertEqual(len(result["comparisons"]), 64)
        first, last = result["comparisons"][0], result["comparisons"][-1]
        self.assertEqual(first["p95WaitMs"], 121 * day)
        self.assertEqual(first["p95TotalMs"], 122 * day)
        self.assertEqual(first["lastFinishMs"], 129 * day)
        self.assertEqual(last["late"], 64)

    def test_invalid_input_is_never_echoed(self):
        example = '{"source":"example","deadlineMs":1,"maxWorkers":1}'
        for raw in [
            None, b"{}", "private-value", "[", "null", "[]", "[" * 2000 + "]" * 2000,
            example.ljust(8193), example.replace("example", "timings"),
            example[:-1] + ',"jobs":[]}', example[:-1] + ',"source":"example"}',
            example.replace("example", "private-value"),
            timings([(0, 1)], 1, 1).replace('"runMs"', '"runMs":1,"runMs"'),
            timings([], 1, 1), timings([(0, 1)] * 129, 1, 1),
            timings([(1, 1), (0, 1)], 1, 1), timings([(0, 0)], 1, 1),
            timings([(False, 1)], 1, 1), timings([(0, True)], 1, 1),
            timings([(0, 1)], True, 1), timings([(0, 1)], 1, True),
            timings([(0, 1)], 1, 65), timings([(0, 1)], 86_400_001, 1),
            *[example.replace(":1,", ":" + value + ",")
              for value in ("NaN", "Infinity", "-Infinity", "1e999", "0", "1.5", '"1"')],
        ]:
            with self.assertRaisesRegex(ValueError, r"^Invalid worker planner input\.$"):
                plan_json(raw)
