import unittest
from unittest.mock import patch

from .packing import best_order, quote


class PackingTests(unittest.TestCase):
    def test_cheapest_mix(self):
        for gap in range(501):
            # Check every undominated count of large cases against the shortcut.
            options = []
            for large in range((gap + 19) // 20 + 1):
                small = (max(0, gap - 20 * large) + 11) // 12
                options.append((1100 * small + 1750 * large, small, large))
            self.assertEqual(best_order(gap), min(options), gap)

    @patch("stockroom.packing.saved_result")
    def test_recount(self, read):
        read.return_value = {"horizon": 10, "p90": 484}
        self.assertIn("2 x 12 + 14 x 20 = 304 units | $267.00", quote("saved", 180))
        self.assertIn("2 x 12 + 13 x 20 = 284 units | $249.50", quote("saved", 200))
        self.assertIn("0 units | $0.00 | 1 above target", quote("saved", 485))

    @patch("stockroom.packing.saved_result")
    def test_no_quote(self, read):
        for count in (-1, False, 1.5):
            with self.assertRaises(ValueError):
                quote("saved", count)
        with self.assertRaises(ValueError):
            quote("", 180)
        read.assert_not_called()
        read.return_value = {"horizon": 4, "p90": 199}
        with self.assertRaisesRegex(ValueError, "ten-week"):
            quote("saved", 180)
        read.side_effect = SystemExit("pending")
        with self.assertRaisesRegex(ValueError, "succeeded"):
            quote("saved", 180)
