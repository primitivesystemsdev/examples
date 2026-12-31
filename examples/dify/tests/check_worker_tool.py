"""Run with Python 3.12 from worker_planner/ or the extracted plugin."""

import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path.cwd()))
from dify_plugin import DifyPluginEnv
from dify_plugin.core.plugin_registration import PluginRegistration

from planner import plan_json


class WorkerToolTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        registry = PluginRegistration(DifyPluginEnv())
        provider = registry.get_tool_provider_cls("worker_planner")()
        provider.validate_credentials({})
        tool = registry.get_tool_cls("worker_planner", "compare_worker_counts")
        cls.tool = tool.from_credentials({})

    def check_trace(self, trace, expected):
        messages = list(self.tool.invoke({"trace": trace}))
        variable, record, text = (part.message for part in messages)
        self.assertEqual(variable.variable_name, "decision")
        self.assertEqual(variable.variable_value, expected)
        self.assertTrue(text.text)
        if expected == "invalid":
            self.assertEqual(record.json_object, {"error": "invalid_trace"})
            self.assertNotIn("private-marker", repr(messages))
        else:
            self.assertEqual(record.json_object, plan_json(trace))
        return record.json_object, text.text

    def test_one_more_worker_or_a_shorter_job(self):
        def sample(deadline, limit):
            return json.dumps({"source": "example", "deadlineMs": deadline, "maxWorkers": limit})

        result, text = self.check_trace(sample(60_000, 4), "fits")
        self.assertEqual(result["firstOnTimeSlots"], 3)
        self.assertIn("45000 ms", text)
        result, text = self.check_trace(sample(60_000, 2), "add_workers")
        self.assertEqual(result["comparisons"][-1]["late"], 1)
        self.assertIn("62000 ms", text)
        result, _ = self.check_trace(sample(44_000, 4), "shorten_job")
        self.assertEqual(result["lateEvenWithoutWaiting"], 1)

    def test_input_limits(self):
        data = {"source": "timings", "jobs": [{"arrivalMs": 0, "runMs": 5}],
                "deadlineMs": 5, "maxWorkers": 1}
        text = json.dumps(data, indent=2).ljust(8192)
        self.check_trace(text, "fits")
        self.check_trace(text + " ", "invalid")
        self.check_trace('{"private-marker":1}', "invalid")


if __name__ == "__main__":
    unittest.main()
