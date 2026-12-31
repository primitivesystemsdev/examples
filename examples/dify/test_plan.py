"""Run from examples/dify with python3 -m unittest test_plan."""

import io
import json
import unittest
from contextlib import redirect_stderr, redirect_stdout

import plan

DAY = 86_400_000


def row(arrived, started, finished):
    return f'{{"arrivedAtMs":{arrived},"startedAtMs":{started},"finishedAtMs":{finished}}}'


def run(args, data=None):
    stdin = None if data is None else io.BytesIO(data)
    out, err = io.StringIO(), io.StringIO()
    with redirect_stdout(out), redirect_stderr(err):
        code = plan.main(args, stdin)
    return code, out.getvalue(), err.getvalue()


def run_log(text, deadline="60000", workers="2"):
    return run(["--timing-log", deadline, workers], text.encode())


class PlanTest(unittest.TestCase):
    def assert_refused(self, result):
        self.assertEqual(result, (2, "", plan.ERROR + "\n"))

    def test_help_and_example_do_not_need_stdin(self):
        self.assertEqual(run(["--help"]), (0, plan.USAGE + "\n", ""))
        code, out, err = run(["--example"])
        output = json.loads(out)
        self.assertEqual((code, err, out.count("\n")), (0, "", 1))
        self.assertEqual(output.keys(), {"decision", "plan", "explanation"})
        self.assertEqual(output["decision"], "fits")
        self.assertEqual(output["plan"]["count"], 6)
        self.assertEqual(output["plan"]["firstOnTimeSlots"], 3)
        self.assertEqual(output["plan"]["deadlineMs"], 60_000)
        self.assertEqual(output["plan"]["maxWorkers"], 4)

    def test_exported_json(self):
        raw = (b'{"source":"timings","deadlineMs":5,"maxWorkers":1,'
               b'"jobs":[{"arrivalMs":0,"runMs":6}]}')
        code, out, err = run([], raw.ljust(8192))
        self.assertEqual((code, err), (1, ""))
        self.assertEqual(json.loads(out)["decision"], "shorten_job")
        self.assertNotIn("observed", json.loads(out))
        for bad in (raw.ljust(8193), raw.ljust(32_769), b"", b"\xff", b'{"private-value":1}'):
            with self.subTest(size=len(bad)):
                self.assert_refused(run([], bad))

    def test_two_reports_that_shared_one_worker(self):
        start = 1_700_000_000_000
        first = row(start, start, start + 40_000)
        second = row(start + 1_000, start + 40_000, start + 65_000)
        code, out, err = run_log(f"{first}\n{second}\n")
        output = json.loads(out)
        self.assertEqual((code, err), (0, ""))
        self.assertEqual(output["plan"]["firstOnTimeSlots"], 2)
        self.assertEqual(output["observed"], {
            "maxWaitMs": 39_000, "maxTotalMs": 64_000, "lastFinishMs": 65_000,
        })
        one_worker = output["plan"]["comparisons"][0]
        self.assertEqual((one_worker["maxWaitMs"], one_worker["maxTotalMs"]), (39_000, 64_000))
        self.assertNotIn("1700000", out)  # Log timestamps stay private.
        self.assertEqual(run_log(f"{second}\r\n{first}"), (code, out, err))

    def test_tied_arrivals_keep_log_order(self):
        long, short = row(10, 10, 14), row(10, 14, 15)
        for lines, wait in (((long, short), 4), ((short, long), 1)):
            output = json.loads(run_log("\n".join(lines))[1])
            self.assertEqual(output["plan"]["comparisons"][0]["maxWaitMs"], wait)
            self.assertEqual(output["observed"]["maxWaitMs"], 4)

    def test_largest_log(self):
        end = 2**53 - 1
        rows = [row(end - 2 * DAY, end - 2 * DAY, end - DAY)] + [row(end - DAY, end - DAY, end)] * 127
        text = "\n".join(rows).ljust(65_536)
        code, out, _ = run_log(text, str(DAY), "64")
        self.assertEqual((code, json.loads(out)["decision"]), (1, "add_workers"))
        self.assertEqual(json.loads(out)["plan"]["count"], 128)
        self.assert_refused(run_log(text + " ", str(DAY), "64"))
        self.assert_refused(run_log("\n".join(rows + rows[-1:]), str(DAY), "64"))

    def test_malformed_logs_are_refused_without_echo(self):
        good = row(0, 1, 2)
        for text in (
            "", "\n", good + "\n\n", good + "\n\n" + good, good + "\r" + good,
            "private-value", good + "\nprivate-value", "\ufeff" + good, f"[{good}]",
            good.replace("startedAtMs", "arrivedAtMs"),
            good.replace("startedAtMs", "private-value"),
            good.replace("}", ',"private-value":1}'),
            row("00", 1, 2), row(-1, 1, 2), row(0, 1, "2.0"), row(0, 1, "\u0662"),
            row(0, 1, '"2"'), row(2**53 - 2, 2**53 - 1, 2**53),
            row(2, 1, 3), row(0, 1, 1), row(0, 0, DAY + 1),
            good + "\n" + row(DAY + 1, DAY + 1, DAY + 2),
        ):
            with self.subTest(text=text):
                self.assert_refused(run_log(text))
        self.assert_refused(run(["--timing-log", "60000", "2"], b"\xff"))

    def test_bad_arguments_are_refused_without_echo(self):
        good = row(0, 1, 2).encode()
        for args in (
            ["private-value"], ["--example", "private-value"], ["--timing-log", "60000"],
            ["--timing-log", "private-value", "2"], ["--timing-log", "1.5", "2"],
            ["--timing-log", "0", "2"], ["--timing-log", str(DAY + 1), "2"],
            ["--timing-log", "60000", "65"], ["--timing-log", "60000", "2", "--example"],
        ):
            with self.subTest(args=args):
                self.assert_refused(run(args, good))


if __name__ == "__main__":
    unittest.main()
