"""Synthetic CLI previews with the real terminal settings check. No SDK or network."""

from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parent))
from compare import INVOICE, MARCH, RESULT, REVISION, encode, write_stage  # noqa: E402


class TrialTest(unittest.TestCase):
    def test_match_input_and_budget_before_saving(self):
        self.check_batch(MARCH, "march", "invoice-receipt")

    def test_csv_receipt_has_its_own_input(self):
        self.check_batch(INVOICE, "invoice-receipt", "march")

    def check_batch(self, batch, sample, other):
        root = Path(self.enterContext(TemporaryDirectory())).resolve()
        stage, records = root / "stage", root / "private records"
        write_stage(stage, encode(batch).encode())
        files = [{"file": "jobs/" + p.name, "bytes": p.stat().st_size,
                  "digest": sha256(p.read_bytes()).hexdigest()} for p in (stage / "jobs").iterdir()]
        for name, operation in [("validate", "validate"), ("preview", "deploy")]:
            (root / f"{name}.json").write_text(json.dumps({
                "schemaVersion": 1, "operation": operation, "mode": "offline", "status": "preview",
                "backend": "local-process", "entry": "jobs/payment-match.ts", "name": "payment-match",
                "timeoutSeconds": 30, "maxAttempts": 1, "priceRevision": "usage-usd-1",
                "maxIncrementalMicroUsd": 0, "maxCreditMicroUsd": 9000, "reservedSeconds": 90,
                "files": files, "bytes": 1, "digest": "a" * 64, "bodyHash": "b" * 64,
            }))

        def run(case=sample, limit="9000", destination=records):
            return subprocess.run([
                sys.executable, "-ISB", Path(__file__).with_name("prepare_trial.py"),
                case, stage, destination, "--max-credit-micro-usd", limit,
            ], capture_output=True, text=True, timeout=30)

        # Both March receipts share the ID and result. Only the input hash differs.
        receipt = root / "saved March.json"
        option = f"--march-receipt={receipt}"
        body = {"id": "march", "revision": REVISION, "state": "succeeded", "result": RESULT,
                "inputSha256": sha256(encode(batch).encode()).hexdigest()}
        crossed = MARCH if batch == INVOICE else INVOICE
        for wrong in ({"inputSha256": sha256(encode(crossed).encode()).hexdigest()},
                      {"revision": "f" * 64}, {"state": "pending"}):
            receipt.write_text(encode(body | wrong))
            self.assertNotEqual(run(option).returncode, 0)
            self.assertFalse(records.exists())
        original = encode(body) + "\n"
        receipt.write_text(original)
        self.assertNotEqual(run(option, "8999").returncode, 0)
        self.assertFalse(records.exists())
        verified = root / "receipt records"
        checked = run(option, destination=verified)
        self.assertEqual(checked.returncode, 0, checked.stderr)
        self.assertEqual(checked.stdout, "payment-match 30 9000\n")
        self.assertEqual(receipt.read_text(), original)
        for name in ("comparison.json", "result.json"):
            self.assertEqual((verified / name).read_bytes(), (stage / name).read_bytes())

        mismatch = run(other)
        self.assertNotEqual(mismatch.returncode, 0)
        self.assertIn("Stage differs", mismatch.stderr)
        self.assertFalse(records.exists())
        self.assertNotEqual(run("november").returncode, 0)  # Same answer, different batch.
        self.assertNotEqual(run(limit="8999").returncode, 0)
        preview = root / "preview.json"
        original = preview.read_bytes()
        changed = json.loads(original)
        changed["maxCreditMicroUsd"] = 8999
        preview.write_text(json.dumps(changed))
        self.assertNotEqual(run().returncode, 0)
        preview.write_bytes(original)
        self.assertFalse(records.exists())
        ready = run()
        self.assertEqual(ready.returncode, 0, ready.stderr)
        self.assertEqual(ready.stdout, "payment-match 30 9000\n")
        self.assertNotEqual(run().returncode, 0)
        self.assertEqual(sorted(p.name for p in records.iterdir()), ["comparison.json", "result.json"])
        for p in records.iterdir():
            self.assertEqual(p.read_bytes(), (stage / p.name).read_bytes())


if __name__ == "__main__":
    unittest.main()
