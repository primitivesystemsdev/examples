"""Run from python/ with python -m unittest postgres_reports.readings.test_csv_reader."""

import json
import unittest
from hashlib import sha256

from .csv_reader import CsvReader, ExportError, TransportInterrupted

BASE = "/exports/daily-1"
HEADER = b"reading_id,observed_at,level_mm\n"


def row(number, level=9):
    return f"{number},2026-03-08T04:05:06.000000Z,{level}\n".encode("ascii")


PARTS = (HEADER + b"".join(row(n) for n in range(1, 1001)), row(1001))


class Server:
    """Serve synthetic parts. Each before[n] hook runs once, ahead of call n."""

    def __init__(self, parts=PARTS, rows=1001):
        self.parts = list(parts)
        self.digests = [sha256(part).hexdigest() for part in parts]
        data = b"".join(parts)
        self.receipt = {
            "id": "daily-1", "state": "ready", "rows": rows, "parts": len(parts),
            "bytes": len(data), "sha256": sha256(data).hexdigest(),
        }
        self.revoked = False
        self.before = {}
        self.calls = []
        self.reader = CsvReader("daily-1", self.receipt, self.get)

    def get(self, path, max_bytes):
        call = len(self.calls)
        self.calls.append((path, max_bytes))
        if call in self.before:
            self.before[call](self)
        if self.revoked:
            return 404, "application/json", None, b""
        if path == BASE:
            return 200, "application/json", None, json.dumps(self.receipt).encode()
        part = int(path.removeprefix(f"{BASE}/parts/"))
        return 200, "text/csv", self.digests[part], self.parts[part]


def interrupt(server):
    raise TransportInterrupted("private detail")


def revoke(server):
    server.revoked = True


def mutate(server):
    server.receipt["sha256"] = "0" * 64


class CsvReaderTests(unittest.TestCase):
    def fails(self, server, code):
        with self.assertRaises(ExportError) as caught:
            server.reader.read()
        self.assertEqual(caught.exception.code, code)
        self.assertEqual(str(caught.exception), f"Export {code}")
        self.assertIsNone(caught.exception.__context__)
        self.assertEqual(server.reader.verified_parts, 1 if code == "interrupted" else 0)

    def test_interruption_resumes_from_part_one(self):
        server = Server()
        server.before[2] = interrupt
        self.fails(server, "interrupted")
        self.assertEqual(server.reader.read(), b"".join(PARTS))
        self.assertEqual(server.reader.verified_parts, 0)
        receipt, first, second = (BASE, 1024), (f"{BASE}/parts/0", 65536), (f"{BASE}/parts/1", 65536)
        self.assertEqual(server.calls, [receipt, first, second, receipt, second, receipt])

    def test_empty_day_has_only_a_header(self):
        self.assertEqual(Server([HEADER], rows=0).reader.read(), HEADER)

    def test_revoked_or_mutated_receipt_is_rejected(self):
        for change in (revoke, mutate):
            for resuming in (True, False):
                with self.subTest(change=change.__name__, resuming=resuming):
                    server = Server()
                    server.before[3] = change
                    if resuming:
                        server.before[2] = interrupt
                        self.fails(server, "interrupted")
                    self.fails(server, "rejected")
                    self.assertEqual(len(server.calls), 4)
                    self.assertEqual(server.calls[-1][0], BASE)

    def test_wrong_part_is_rejected(self):
        other = row(1001, level=8)
        for digest in (sha256(PARTS[1]).hexdigest(), sha256(other).hexdigest(), None):
            with self.subTest(digest=digest):
                server = Server()
                server.parts[1], server.digests[1] = other, digest
                self.fails(server, "rejected")

    def test_malformed_csv_is_rejected_even_when_hashes_match(self):
        cases = {
            "header": (PARTS[0].replace(b"level_mm", b"level_cm"), PARTS[1]),
            "repeated header": (PARTS[0], HEADER),
            "CRLF": (PARTS[0], PARTS[1].replace(b"\n", b"\r\n")),
            "missing newline": (PARTS[0], PARTS[1].rstrip()),
            "zero ID": (PARTS[0], row(0)),
            "timestamp": (PARTS[0], PARTS[1].replace(b".000000Z", b"")),
            "cell expression": (PARTS[0], row(1001, level="=1+1")),
            "missing field": (PARTS[0], b"1001,9\n"),
            "extra row": (PARTS[0], PARTS[1] + row(1002)),
            "oversized part": (PARTS[0], row(1001, level="9" * 65536)),
        }
        for name, parts in cases.items():
            with self.subTest(name):
                self.fails(Server(parts), "rejected")

    def test_worker_integer_extremes(self):
        body = HEADER + row(9223372036854775807, level=-2147483648)
        self.assertEqual(Server([body], rows=1).reader.read(), body)

    def test_only_unambiguous_receipts(self):
        server = Server()
        for bad in (list(server.receipt.items()), dict(server.receipt, parts=2.0), None):
            with self.assertRaises(ExportError):
                CsvReader("daily-1", bad, server.get)

        def duplicate(path, limit):
            status, media, digest, body = server.get(path, limit)
            return status, media, digest, body.replace(b'{', b'{"state":"expired",', 1)

        server.reader = CsvReader("daily-1", server.receipt, duplicate)
        self.fails(server, "rejected")
        self.assertEqual(server.calls, [(BASE, 1024)])

    def test_interrupted_last_check_only_gets_the_receipt_again(self):
        server = Server()
        server.before[3] = interrupt
        with self.assertRaises(ExportError) as caught:
            server.reader.read()
        self.assertEqual(caught.exception.code, "interrupted")
        self.assertEqual(server.reader.verified_parts, 2)
        self.assertEqual(server.reader.read(), b"".join(PARTS))
        self.assertEqual([path for path, _ in server.calls[4:]], [BASE, BASE])

    def test_discard_releases_parts_and_stops_reads(self):
        server = Server()
        server.before[2] = interrupt
        self.fails(server, "interrupted")
        server.reader.discard()
        self.fails(server, "discarded")
        self.assertEqual(len(server.calls), 3)

        active = Server()
        active.before[3] = lambda server: server.reader.discard()
        self.fails(active, "discarded")

    def test_programmer_errors_stay_visible(self):
        def bug(server):
            raise LookupError("callback bug")

        server = Server()
        server.before[2] = bug
        with self.assertRaisesRegex(LookupError, "callback bug"):
            server.reader.read()
        self.assertEqual(server.reader.verified_parts, 0)
        with self.assertRaises(ValueError):
            CsvReader("../daily-1", server.receipt, server.get)
        with self.assertRaises(ExportError):
            CsvReader("daily-2", server.receipt, server.get)


if __name__ == "__main__":
    unittest.main()
