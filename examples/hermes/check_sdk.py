"""Run with the official Hermes SDK in an isolated Python environment."""

import json
import unittest

from hermes_sdk import CliResult, ToolError
from hermes_sdk.testing import TestHost

from report_slots import plugin


class ReportSlotsTest(unittest.TestCase):
    def test_cli_and_tool_agree(self):
        with TestHost(plugin) as host:
            for gap, slots, wait in ((0, 2, 90000), (34999, 2, 55001), (35000, 1, 55000)):
                args = ["90000", "45000", "100000"]
                values = dict(first_ms=90000, second_ms=45000, deadline_ms=100000)
                if gap:
                    args.extend(["--gap-ms", str(gap)])
                    values["gap_ms"] = gap
                row = host.call_tool("compare_report_slots", values)
                self.assertEqual(json.loads(host.run_command("report-slots", args)), row)
                self.assertEqual(row["firstOnTimeSlots"], slots)
                self.assertEqual(row["minimumGapForOneMs"], 35000)
                self.assertEqual(row["oneSlot"]["secondWaitMs"], wait)

    def test_slow_report_cannot_be_saved_by_extra_slots(self):
        with TestHost(plugin) as host:
            row = json.loads(host.run_command("report-slots", ["90000", "45000", "89999"]))
            self.assertIsNone(row["firstOnTimeSlots"])
            self.assertIsNone(row["minimumGapForOneMs"])
            self.assertEqual(row["lateEvenWithoutWaiting"], 1)

    def test_invalid_arguments(self):
        with TestHost(plugin) as host:
            bad = host.run_command("report-slots", ["1", "-2", "3"])
            self.assertIsInstance(bad, CliResult)
            self.assertEqual(bad.status, 2)
            values = dict(first_ms=1, second_ms=2, deadline_ms=3)
            for field, invalid in [("deadline_ms", 0), ("first_ms", 86400001), ("gap_ms", -1)]:
                self.assertIsInstance(host.call_tool("compare_report_slots", {**values, field: invalid}), ToolError)
            for extra in [{"result": {}}, {"first_ms": True}, {"second_ms": 0.5}]:
                with self.assertRaises(TypeError):
                    host.call_tool("compare_report_slots", {**values, **extra})


if __name__ == "__main__":
    unittest.main()
