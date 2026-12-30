import json
import sqlite3
import subprocess
import sys
import unittest
from contextlib import closing
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory

SCRIPT = Path(__file__).resolve().with_name("compare.py")
SOURCES = SCRIPT.parents[1] / "django-match/jobs"


def run(*args, body=""):
    return subprocess.run([sys.executable, "-ISB", SCRIPT, *args],
                          input=body, capture_output=True, text=True, timeout=30)


class CompareTest(unittest.TestCase):
    def setUp(self):
        scratch = TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.parent = Path(scratch.name)

    def save(self, parent):
        saved = run("save", parent)
        self.assertEqual(saved.returncode, 0, saved.stderr)
        self.assertEqual(json.loads(saved.stdout)["state"], "pending")
        return parent / "fastapi-match/jobs.sqlite3"

    def test_work_and_retry_after_lost_reply(self):
        queue = self.save(self.parent)
        first = run("work", self.parent, self.parent / "stage")
        self.assertEqual(first.returncode, 0, first.stderr)
        self.assertEqual(json.loads(first.stdout)["result"], {"minimumInvoices": 2})
        finished = queue.read_bytes()

        retry = run("work", self.parent, self.parent / "retry")
        self.assertEqual((retry.returncode, retry.stdout), (0, first.stdout), retry.stderr)
        self.assertNotEqual(run("save", self.parent).returncode, 0)
        self.assertNotEqual(run("work", self.parent, self.parent / "stage").returncode, 0)
        self.assertEqual(queue.read_bytes(), finished)

        for stage in (self.parent / "stage", self.parent / "retry"):
            self.assertEqual((stage / "input.json").read_bytes(),
                             b'{"invoices":[6000,2500,9000,6000,3500],"payment":12000}')
            self.assertEqual((stage / "result.json").read_bytes(), b'{"minimumInvoices":2}')
            proof = json.loads((stage / "comparison.json").read_bytes())
            self.assertEqual(proof.pop("name"), "payment-match")
            for field, name in {
                "inputSha256": "input.json", "resultSha256": "result.json",
                "sourceSha256": "jobs/calculation.ts",
                "entrySha256": "jobs/payment-match.ts",
                "manifestSha256": "jobs/payment-match.json",
            }.items():
                data = (stage / name).read_bytes()
                self.assertEqual(proof.pop(field), sha256(data).hexdigest())
                if name.startswith("jobs/"):
                    self.assertEqual(data, (SOURCES / Path(name).name).read_bytes())
            self.assertEqual(proof, {})

    def test_march_stages_only_the_completed_template_receipt(self):
        sample = b'{"invoices":[50,75],"payment":125}'
        model = SCRIPT.parents[2] / "python/first_worker/app_jobs/calculation.py"
        receipt = {"id": "march", "state": "succeeded", "result": {"minimumInvoices": 2},
                   "revision": sha256(model.read_bytes()).hexdigest(),
                   "inputSha256": sha256(sample).hexdigest()}
        body = json.dumps(receipt)
        stage = self.parent / "stage"
        # The other demo also answers 2 but for a different payment.
        other = b'{"invoices":[6000,2500,9000,6000,3500],"payment":12000}'
        for invalid in [
            body.replace(receipt["inputSha256"], sha256(other).hexdigest()),
            body.replace(receipt["revision"], "old"), body.replace("march", "other"),
            body.replace("succeeded", "pending"), body.replace(": 2", ": 2.0"),
            body.replace(": 2", ": 3"), '{"id":"other",' + body[1:],
            json.dumps(receipt | {"extra": "private"}), "{", "{}", " " * 4097 + body,
        ]:
            with self.subTest(receipt=invalid[:100]):
                result = run("march", stage, body=invalid)
                self.assertNotEqual(result.returncode, 0)
                self.assertNotIn("private", result.stderr)
                self.assertEqual(list(self.parent.iterdir()), [])
        result = run("march", stage, body=body)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(json.loads(result.stdout), receipt)
        self.assertEqual(list(self.parent.iterdir()), [stage])
        self.assertEqual((stage / "input.json").read_bytes(), sample)
        self.assertEqual((stage / "result.json").read_bytes(), b'{"minimumInvoices":2}')
        proof = json.loads((stage / "comparison.json").read_bytes())
        self.assertEqual(proof["inputSha256"], receipt["inputSha256"])
        self.assertNotEqual(run("march", stage, body=body).returncode, 0)
        self.parent.chmod(0o755)
        self.assertNotEqual(run("march", self.parent / "other", body=body).returncode, 0)

    def test_invoice_receipt_and_march_reject_each_other(self):
        model = SCRIPT.parents[2] / "python/first_worker/app_jobs/calculation.py"
        samples = {"march": b'{"invoices":[50,75],"payment":125}',
                   "invoice-receipt": b'{"invoices":[50,75,100],"payment":125}'}
        # Both jobs share an id, revision and answer. Only the input hash differs.
        receipts = {step: {"id": "march", "state": "succeeded", "result": {"minimumInvoices": 2},
                           "revision": sha256(model.read_bytes()).hexdigest(),
                           "inputSha256": sha256(sample).hexdigest()}
                    for step, sample in samples.items()}
        bodies = {step: json.dumps(receipt) for step, receipt in receipts.items()}
        invoice = bodies["invoice-receipt"]
        csv = "125,yes,2\n"
        refused = {
            "march": [invoice, csv],
            "invoice-receipt": [
                bodies["march"], csv, "march," + csv, json.dumps(csv),
                invoice.replace(receipts["march"]["revision"], "old"),
                invoice.replace('"march"', '"other"'),
                invoice.replace("succeeded", "pending"), invoice.replace(": 2", ": 2.0"),
                invoice.replace(": 2", ": 3"), '{"id":"other",' + invoice[1:],
                json.dumps(receipts["invoice-receipt"] | {"extra": "private"}),
                "", "{", "{}", " " * 4097 + invoice,
            ],
        }
        labels = {"march": "March", "invoice-receipt": "invoice"}
        for step, invalid_bodies in refused.items():
            for invalid in invalid_bodies:
                with self.subTest(step=step, receipt=invalid[:100]):
                    result = run(step, self.parent / "stage", body=invalid)
                    self.assertEqual((result.returncode, result.stdout), (1, ""))
                    self.assertEqual(
                        result.stderr,
                        f"Expected the completed 125-cent {labels[step]} receipt. "
                        "Check the original account, queue, input and revision.\n")
                    self.assertEqual(list(self.parent.iterdir()), [])

        for step, sample in samples.items():
            with self.subTest(accepted=step):
                stage = self.parent / step
                result = run(step, stage, body=bodies[step])
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(json.loads(result.stdout), receipts[step])
                self.assertEqual((stage / "input.json").read_bytes(), sample)
                self.assertEqual((stage / "result.json").read_bytes(), b'{"minimumInvoices":2}')
                proof = json.loads((stage / "comparison.json").read_bytes())
                self.assertEqual(proof["inputSha256"], receipts[step]["inputSha256"])
                self.assertNotEqual(run(step, stage, body=bodies[step]).returncode, 0)

        self.assertNotEqual(run("invoice-receipt", "relative", body=invoice).returncode, 0)
        self.parent.chmod(0o755)
        self.assertNotEqual(
            run("invoice-receipt", self.parent / "other", body=invoice).returncode, 0)
        self.assertFalse((self.parent / "other").exists())

    def test_fresh_march_replays_and_refuses_to_replace_the_queue(self):
        trial = run("try-march", self.parent)
        self.assertEqual(trial.returncode, 0, trial.stderr)
        folder = self.parent / "fastapi-match"
        receipt = (folder / "march.json").read_text()
        self.assertEqual(receipt, trial.stdout)
        self.assertEqual(json.loads(receipt)["result"], {"minimumInvoices": 2})
        queue = folder / "jobs.sqlite3"
        saved = queue.read_bytes()
        stage = self.parent / "stage"
        replay = run("march", stage, body=receipt)
        self.assertEqual((replay.returncode, replay.stdout), (0, receipt), replay.stderr)
        self.assertEqual(json.loads((stage / "input.json").read_text()),
                         {"invoices": [50, 75], "payment": 125})
        self.assertNotEqual(run("try-march", self.parent).returncode, 0)
        self.assertEqual(queue.read_bytes(), saved)
        self.assertEqual((folder / "march.json").read_text(), receipt)

    def test_unexpected_records_stop_before_work(self):
        for number, change in enumerate([
            "UPDATE app_jobs SET revision='stale'",
            "UPDATE app_jobs SET owner='int:8'",
            "UPDATE app_jobs SET payload='{}'",
            "UPDATE app_jobs SET result='{\"minimumInvoices\":3}'",
            "INSERT INTO app_jobs SELECT owner, 'other', revision, payload, NULL FROM app_jobs",
        ]):
            with self.subTest(change):
                parent = self.parent / str(number)
                parent.mkdir(mode=0o700)
                queue = self.save(parent)
                with closing(sqlite3.connect(queue)) as db, db:
                    db.execute(change)
                before = queue.read_bytes()
                stopped = run("work", parent, parent / "stage")
                self.assertNotEqual(stopped.returncode, 0)
                self.assertIn("Unexpected or stale", stopped.stderr)
                self.assertEqual(queue.read_bytes(), before)
                self.assertFalse((parent / "stage").exists())

    def test_shared_parent_stops_before_creating_a_queue(self):
        self.parent.chmod(0o755)
        self.assertNotEqual(run("save", self.parent).returncode, 0)
        self.assertNotEqual(run("try-march", self.parent).returncode, 0)
        self.assertEqual(list(self.parent.iterdir()), [])


if __name__ == "__main__":
    unittest.main()
