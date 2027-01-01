import json
import subprocess
import sys
import unittest
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory

SCRIPT = Path(__file__).resolve().with_name("check_port.py")


class SavedPort(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        # Never import either app. Totals can use different key orders.
        self.source = b'raise AssertionError("application code ran")'
        (self.root / "calculation.py").write_bytes(self.source)
        self.sample = b'{ "tax": 0, "amounts": [17, 23] }\n'
        self.answer = b'{"total":40,"count":2}'
        self.receipt = {
            "id": "may", "revision": sha256(self.source).hexdigest(), "state": "succeeded",
            "inputSha256": sha256(b'{"amounts":[17,23],"tax":0}').hexdigest(),
            "result": {"count": 2, "total": 40},
        }

    def compare(self, *, original=None, saved=None, **changes):
        receipt = json.dumps(self.receipt | changes)
        proof = {
            "inputSha256": sha256(self.sample if original is None else original).hexdigest(),
            "resultSha256": sha256(self.answer if saved is None else saved).hexdigest(),
        }
        (self.root / "receipt.json").write_text(receipt)
        (self.root / "sample.json").write_bytes(self.sample)
        (self.root / "comparison.json").write_text(json.dumps(proof))
        before = {file: file.read_bytes() for file in self.root.iterdir()}
        result = subprocess.run([
            sys.executable, "-ISB", SCRIPT, "may", "calculation.py", "receipt.json",
            "sample.json", ".",
        ], cwd=self.root, input=self.answer + b"\n", capture_output=True, timeout=10)
        self.assertEqual(before, {file: file.read_bytes() for file in self.root.iterdir()})
        return result

    def test_read_saved_totals(self):
        result = self.compare()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(json.loads(result.stdout), {"mode": "local", "matchesPythonResult": True})

    def test_wrong_port_can_still_match_its_own_saved_answer(self):
        self.answer = b'{"total":41,"count":2}'
        result = self.compare()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(b"Different totals", result.stderr)

    def assert_different(self, result, counts, hint):
        # An exact match also rules out tracebacks and any leaked detail.
        self.assertEqual(result.returncode, 1)
        self.assertEqual(result.stdout, b"")
        self.assertEqual(result.stderr.decode().splitlines(), [
            f"Different totals. TypeScript has {counts}. {hint} Keep both results.",
        ])

    def test_changed_number_points_to_calculation(self):
        self.answer = b'{"total":41,"count":2}'
        self.assert_different(self.compare(), "0 missing, 0 extra and 1 changed",
                              "Recheck the calculation and defaults.")

    def test_different_fields_point_to_result_shape(self):
        for answer, counts in (
            (b'{"total":40}', "1 missing, 0 extra and 0 changed"),
            (b'{"total":40,"count":2,"fee":0}', "0 missing, 1 extra and 0 changed"),
            (b'{"total":40,"items":2}', "1 missing, 1 extra and 0 changed"),
        ):
            with self.subTest(answer=answer):
                self.answer = answer
                self.assert_different(self.compare(), counts, "Compare the result shape.")

    def test_mixed_difference_keeps_private_details_out(self):
        saved = {"same": 50505, "acmePayroll": 918273, "bobSalary": 64209, "janeBonus": 73311}
        port = {"same": 50505, "acmePayroll": 918274, "carolFee": 82417,
                "daveRefund": -39916, "erinTax": 27183}
        self.answer = json.dumps(port).encode()
        result = self.compare(result=saved)
        self.assert_different(
            result, "2 missing, 3 extra and 1 changed",
            "Compare the result shape and recheck the calculation and defaults.",
        )
        output = (result.stdout + result.stderr).decode()
        private = [*saved, *port, *map(str, [*saved.values(), *port.values()]),
                   str(self.root), "receipt.json", "amounts", "17", "23",
                   self.receipt["revision"], self.receipt["inputSha256"],
                   sha256(self.sample).hexdigest(), sha256(self.answer).hexdigest()]
        for detail in private:
            with self.subTest(detail=detail):
                self.assertNotIn(detail, output)

    def test_check_request_and_both_byte_digests(self):
        for change in (dict(id="june"), dict(revision="stale"), dict(state="pending"),
                       dict(inputSha256="changed"), dict(original=self.sample.strip()),
                       dict(saved=self.answer + b" "), dict(result={"total": 40})):
            with self.subTest(change=change):
                result = self.compare(**change)
                self.assertNotEqual(result.returncode, 0)
                self.assertEqual(result.stdout, b"")

    def test_ambiguous_numbers_and_fields_never_match(self):
        for value in (b'{"total":0,"total":1}', b'{"total":true}', b'{"total":1.0}',
                      b'{"total":9007199254740992}', b'{"artifactId":1}'):
            with self.subTest(value=value):
                self.answer = value
                self.assertNotEqual(self.compare(result=json.loads(value)).returncode, 0)


if __name__ == "__main__":
    unittest.main()
