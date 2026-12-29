"""Compare the plugin's two-report result to First Worker without installing Hermes."""

import json
import subprocess
import unittest
from itertools import product
from pathlib import Path
from runpy import run_path

ROOT = Path(__file__).resolve().parent
compare = run_path(str(ROOT / "report_slots" / "pair.py"))["compare"]

REPLAY = """
import { readFileSync } from "node:fs";
import { replay } from "../../worker-pilot/replay.mjs";
const rows = JSON.parse(readFileSync(0, "utf8"));
const results = rows.map(([a, b, deadlineMs, gap]) =>
  [1, 2].map(slots => {
    const run = replay([[0, a], [gap, b]], {slots, deadlineMs});
    return {late: run.late, secondWaitMs: run.schedule[1].waitMs, maxTotalMs: run.maxTotalMs};
  }));
process.stdout.write(JSON.stringify(results));
"""


class PairTest(unittest.TestCase):
    def test_replay_and_smallest_gap(self):
        cases = set()
        for a, b in product((1, 2, 45000, 90000, 86400000), repeat=2):
            for deadline in {1, a, b, 100000, min(86400000, a + b), 86400000}:
                threshold = compare(a, b, deadline)["minimumGapForOneMs"]
                for gap in {0, 1, a - 1, a, 86400000, threshold or 0, max(0, (threshold or 0) - 1)}:
                    cases.add((a, b, deadline, gap))
        rows = sorted(cases)
        result = subprocess.run(
            ["node", "--input-type=module", "-e", REPLAY], cwd=ROOT,
            input=json.dumps(rows), capture_output=True, check=True, timeout=10, text=True,
        )
        for values, (one, two) in zip(rows, json.loads(result.stdout), strict=True):
            with self.subTest(values=values):
                row = compare(*values)
                self.assertEqual((row["oneSlot"], row["twoSlots"]), (one, two))
                self.assertEqual(row["lateEvenWithoutWaiting"], two["late"])
                self.assertEqual(row["firstOnTimeSlots"], 1 if not one["late"] else (2 if not two["late"] else None))
                threshold = row["minimumGapForOneMs"]
                self.assertEqual(threshold is None, bool(two["late"]))
                self.assertEqual(not one["late"], threshold is not None and values[3] >= threshold)
        print(f"{len(rows)} cases matched First Worker")

    def test_bad_input(self):
        for i in range(4):
            for bad in [None, "1", True, 0.1, -1, 86400001, {}, []] + ([0] if i != 3 else []):
                values = [1, 2, 3, 0]
                values[i] = bad
                with self.assertRaises(ValueError):
                    compare(*values)


if __name__ == "__main__":
    unittest.main()
