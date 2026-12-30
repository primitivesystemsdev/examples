"""Offline hosted comparison tests. A real local forecast and a fake transport."""

import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from threading import Barrier
from unittest.mock import patch

from compare_streamlit import compare
from first_worker import local
from forecasts import connect, current
from inventory_api import Stopped
from test_forecasts import ANSWER, Fixture

RUN_POST = ("POST", "/v1/jobs/inventory/runs")


class CompareTest(unittest.TestCase):
    def setUp(self):
        self.service = Fixture()
        transport = patch("http.client.HTTPSConnection", self.service.connection)
        transport.start()
        self.addCleanup(transport.stop)

        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name).resolve()
        root.chmod(0o700)
        self.shop = root / "shop.db"
        self.revision = local.init(self.shop)
        self.shop.chmod(0o600)

        self.assertEqual(local.approve(self.shop, self.revision)["state"], "pending")
        self.assertEqual(local.work(self.shop, self.revision), ANSWER)
        # The worker has finished, but only status saves the result to the forecast.
        with closing(connect(self.shop)) as db:
            saved = current(db, 1, self.revision)
        self.assertEqual(saved["state"], "pending")
        self.assertNotIn("result", saved)
        saved = local.status(self.shop, self.revision)
        self.assertEqual(saved["state"], "succeeded")
        self.assertEqual(saved["result"], ANSWER)
        self.assertEqual(self.service.calls, [])
        self.before = self.shop.read_bytes()

    def tearDown(self):
        self.assertEqual(self.shop.read_bytes(), self.before)

    def call(self, action, **options):
        return compare(action, self.shop, self.revision, self.service.api, **options)

    def submit_state(self, approval):
        try:
            return self.call("submit", approve=approval)["state"]
        except Stopped:
            return "stopped"

    def assert_run_posts(self, count):
        self.assertEqual(self.service.calls.count(RUN_POST), count)

    def read_without_posting(self):
        self.service.calls.clear()
        result = self.call("read")
        self.assertFalse([c for c in self.service.calls if c[0] != "GET"])
        return result

    def test_quote_reports_the_limit_without_running(self):
        quote = self.call("quote")
        self.assertIsInstance(quote["approval"], str)
        self.assertTrue(quote["approval"])
        self.assertEqual(quote["maxCreditMicroUsd"], 36000)
        self.assertEqual(quote["reservedSeconds"], 360)
        self.assert_run_posts(0)

    def test_missing_or_wrong_approval_never_runs(self):
        approval = self.call("quote")["approval"]
        with self.assertRaises(Stopped):
            self.call("submit")
        for wrong in (None, "", "wrong", approval + "x"):
            with self.subTest(wrong=wrong), self.assertRaises(Stopped):
                self.call("submit", approve=wrong)
        self.assert_run_posts(0)

    def test_repeated_submit_and_read_use_one_run(self):
        approval = self.call("quote")["approval"]
        self.assertEqual(self.call("submit", approve=approval)["state"], "pending")
        self.assertIn(self.submit_state(approval), ("pending", "stopped"))
        self.assert_run_posts(1)
        for _ in range(2):
            result = self.read_without_posting()
            self.assertEqual(result["state"], "succeeded")
            self.assertIs(result["matched"], True)
        self.submit_state(approval)
        self.assertEqual(len(self.service.requests), 1)

    def test_two_approved_callers_can_only_send_one_request(self):
        approval = self.call("quote")["approval"]
        # Each caller has its own SQLite connection. Hold both just before
        # recording intent so both have observed the original ready state.
        both = Barrier(2, timeout=5)
        self.service.on_call = lambda path: both.wait() if path == "/v1/usage" else None
        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(self.submit_state, [approval, approval]))
        self.assertIn("pending", results)
        self.assertLessEqual(set(results), {"pending", "unconfirmed"})
        self.assert_run_posts(1)
        self.assertIs(self.read_without_posting()["matched"], True)

    def test_missing_ledger_cannot_be_replaced_by_submit_or_read(self):
        for action in ("submit", "read"):
            with self.assertRaises(Stopped):
                self.call(action, approve="abc" if action == "submit" else None)
        self.assertEqual(self.service.calls, [])
        self.assertEqual(list(self.shop.parent.iterdir()), [self.shop])

    def test_another_shop_cannot_use_this_approval(self):
        quote = self.call("quote")
        other = self.shop.with_name("other.db")
        revision = local.init(other)
        local.approve(other, revision)
        local.work(other, revision)
        local.status(other, revision)
        compare("quote", other, revision, self.service.api)
        with self.assertRaises(Stopped):
            compare("submit", other, revision, self.service.api, approve=quote["approval"])
        self.assert_run_posts(0)

    def test_stale_or_inconsistent_source_stops_before_estimate(self):
        with self.assertRaises(Stopped):
            compare("quote", self.shop, "0" * 32, self.service.api)
        copy = self.shop.with_name("bad.db")
        copy.touch(mode=0o600)
        copy.write_bytes(self.before)
        with closing(connect(copy)) as db:
            db.execute("UPDATE demo SET answer = replace(answer, '1319085', '1319086')")
        with self.assertRaises(Stopped):
            compare("quote", copy, self.revision, self.service.api)
        self.assertEqual(self.service.calls, [])

    def test_one_unit_difference_is_not_hidden_by_rounding(self):
        changed = {**ANSWER, "totalShortfall": ANSWER["totalShortfall"] + 1}
        averages = [f"{a['totalShortfall'] / a['trials']:.2f}" for a in (ANSWER, changed)]
        self.assertEqual(averages, ["13.19", "13.19"])
        self.service.detail["output"] = changed
        approval = self.call("quote")["approval"]
        self.assertEqual(self.call("submit", approve=approval)["state"], "pending")
        for _ in range(2):
            result = self.read_without_posting()
            self.assertEqual(result["state"], "succeeded")
            self.assertIs(result["matched"], False)
        self.assertEqual(len(self.service.requests), 1)

    def test_lost_reply_stays_unconfirmed_without_a_second_request(self):
        approval = self.call("quote")["approval"]
        self.service.drop = True
        self.assertIn(self.submit_state(approval), ("unconfirmed", "stopped"))
        self.assert_run_posts(1)
        self.assertEqual(self.read_without_posting()["state"], "unconfirmed")
        self.assertIn(self.submit_state(approval), ("unconfirmed", "stopped"))
        self.assertEqual(self.read_without_posting()["state"], "unconfirmed")
        self.assertEqual(len(self.service.requests), 1)

    def test_changed_credit_after_approval_stops_before_running(self):
        approval = self.call("quote")["approval"]
        self.service.quote.update(microUsdPerSecond=0, maxCreditMicroUsd=0)
        self.service.usage["microUsdPerSecond"] = 0
        # Zero is an allowed rate, so the client still accepts this estimate.
        self.assertEqual(self.service.api.estimate()["maxCreditMicroUsd"], 0)
        with self.assertRaises(Stopped):
            self.call("submit", approve=approval)
        self.assert_run_posts(0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
