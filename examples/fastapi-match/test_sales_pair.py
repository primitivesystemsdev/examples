"""Exercise the local sales handoff with both workers and no running API."""

import json
import shutil
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
EXAMPLES = HERE.parent
JOBS = EXAMPLES.parent / "python/first_worker/app_jobs"
BRING = EXAMPLES / "bring-a-job"
PYTHON = sys.executable
PORT = """export function total({ amounts }: { amounts: number[] }) {
  if (!amounts.length || amounts.length > 100 ||
      amounts.some(n => !Number.isInteger(n) || Math.abs(n) > 1_000_000_000)) {
    throw new Error("Check the amounts")
  }
  return { total: amounts.reduce((sum, n) => sum + n, 0) }
}
"""


class SalesPair(unittest.TestCase):
    def command(self, cwd, *args, data=b"", reject=None):
        run = subprocess.run(args, cwd=cwd, input=data, capture_output=True, timeout=30)
        if reject:
            self.assertNotEqual(run.returncode, 0)
            self.assertIn(reject, run.stderr)
            self.assertEqual(run.stdout, b"")
        else:
            self.assertEqual(run.returncode, 0, run.stderr.decode(errors="replace"))
        return run.stdout

    def test_sales(self):
        root = Path(self.enterContext(TemporaryDirectory())).resolve()
        jobs = root / "report_jobs"
        jobs.mkdir()
        for name in ("__init__.py", "__main__.py", "jobs.py"):
            shutil.copyfile(JOBS / name, jobs / name)
        calc = jobs / "calculation.py"
        (root / "sales.py").write_text("def total(amounts): return sum(amounts)\n")
        calc.write_text('from sales import total\n\ndef calculate(batch):\n'
                        '    return {"total": total(batch["amounts"])}\n')
        database = root / "reports.sqlite"
        worker = [PYTHON, "-EBS", "-m", "report_jobs"]
        self.command(root, *worker, "init", database)
        # Simulate a lost reply. A later process reads the same owner's saved answer.
        caller = "from report_jobs.jobs import Jobs; import json, sys; jobs = Jobs(sys.argv[1]); "
        self.command(root, PYTHON, "-EBS", "-c",
                     caller + 'jobs.submit(7, "may", {"amounts":[17,23]})', database)
        self.command(root, *worker, "work", database)
        saved = self.command(root, PYTHON, "-EBS", "-c",
                             caller + 'print(json.dumps(jobs.read(7, "may")))', database)
        self.assertEqual(json.loads(saved)["result"], {"total": 40})
        receipt = root / "receipt.json"
        receipt.write_bytes(saved)

        for label, amounts, source, expected, reject in (
            ("match", [17, 23], PORT, 40, None),
            ("reordered", [23, 17], PORT, 40, b"approved model_dump"),
            ("wrong", [17, 23], PORT.replace(", 0)", ", 1)"), 41, b"Different totals"),
        ):
            with self.subTest(case=label):
                app = root / label
                app.mkdir()
                (app / "total.mts").write_text(source)
                sample = json.dumps({"amounts": amounts}).encode()
                (app / "sample.json").write_bytes(sample)
                self.command(app, "node", EXAMPLES / "first-worker.mjs", "--init", "--from",
                             "./total.mts#total")
                for action in ("request", "work-checked", "result-checked"):
                    answer = self.command(app, "node", "first-job/worker.mjs", action,
                                          "report-1", data=sample)
                self.assertEqual(json.loads(answer), {"total": expected})
                self.command(app, "node", BRING / "stage.mjs", "report-1", "measure",
                             "review", data=sample)
                replay = self.command(app, "node", BRING / "replay.mjs", "review", data=sample)
                self.assertIs(json.loads(replay)["matchesSavedResult"], True)
                output = self.command(app, PYTHON, "-ISB", HERE / "check_port.py", "may", calc,
                                      receipt, "sample.json", "review", data=answer, reject=reject)
                if not reject:
                    self.assertIs(json.loads(output)["matchesPythonResult"], True)
                if __name__ == "__main__":
                    verdict = "refused" if reject else "matched"
                    print(f"{label} {amounts}  Python 40  TypeScript {expected}  {verdict}")


if __name__ == "__main__":
    unittest.main()
