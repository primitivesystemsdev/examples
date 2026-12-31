"""Run python -m postgres_reports.readings.preview against a disposable TEST_REPORT_DSN."""

import os

from ..db import transaction
from .csv_reader import CsvReader, ExportError, TransportInterrupted
from .test_routes import HEADER, PENDING, DailyExportsTest, digest
from .worker import work_one


def preview(fixture):
    # The fixture inserts 1,001 synthetic readings and discards one POST response.
    # Each call uses a fresh FastAPI app with HTTPX's in-memory ASGI transport.
    fixture.seed_two_parts()
    fixture.assertEqual(fixture.call(200).json(), PENDING)
    print("Recovered the pending export with GET after losing the save response.")

    # In a deployed app a separate worker would pick this up.
    fixture.assertEqual(work_one(fixture.database), "ready")
    saved = fixture.call(200).json()
    fixture.assertEqual((saved["id"], saved["state"]), (PENDING["id"], "ready"))
    fixture.assertEqual((saved["rows"], saved["parts"]), (1001, 2))
    root = f"/exports/{saved['id']}"
    calls = []

    def get(path, max_bytes):
        part = {root: None, f"{root}/parts/0": 0, f"{root}/parts/1": 1}[path]
        calls.append(part)
        response = fixture.call(200, "GET", part=part)
        if part == 1 and calls.count(1) == 1:
            # Simulate a broken connection. The response never reached the caller.
            raise TransportInterrupted
        media = response.headers["Content-Type"].split(";")[0]
        return 200, media, response.headers.get("X-Part-Sha256"), response.content[:max_bytes + 1]

    reader = CsvReader(PENDING["id"], saved, get)
    with fixture.assertRaises(ExportError) as caught:
        reader.read()
    fixture.assertEqual(caught.exception.code, "interrupted")
    fixture.assertEqual(reader.verified_parts, 1)
    fixture.assertEqual(calls, [None, 0, 1])
    print("Worker finished. Kept part 0 and its receipt.")

    # Change the live data before reconnecting. Only the private fixture schema is visible.
    with transaction(fixture.database) as db:
        changed = db.execute("UPDATE readings SET level_mm = 25 WHERE level_mm = 9")
        fixture.assertEqual(changed.rowcount, saved["rows"])
    csv = reader.read()
    # Each None is a receipt check. Part 0 was requested just once.
    fixture.assertEqual(calls, [None, 0, 1, None, 1, None])
    fixture.assertEqual(reader.verified_parts, 0)
    fixture.assertTrue(csv.endswith(b"1001,2026-03-08T04:05:06.000000Z,9\n"))
    fixture.assertTrue(csv.startswith(HEADER))
    fixture.assertEqual(csv.count(b"\n"), saved["rows"] + 1)
    fixture.assertEqual((len(csv), digest(csv)), (saved["bytes"], saved["sha256"]))
    print("Resumed at part 1 after the readings changed.")
    print(f"Verified {saved['rows']:,} rows, both part checksums and the full CSV checksum.")


def main():
    if not os.environ.get("TEST_REPORT_DSN", "").strip():
        raise SystemExit("Set TEST_REPORT_DSN to a disposable PostgreSQL database.")
    fixture = DailyExportsTest()
    failure = "Cannot create the preview schema. Check the disposable database and privileges."
    try:
        fixture.setUp()
        failure = "Preview failed before the resumed CSV could be verified."
        preview(fixture)
    except Exception:
        # Database errors can contain connection details or row values.
        raise SystemExit(failure) from None
    finally:
        if not fixture.doCleanups():
            raise SystemExit("Cleanup failed. Check the disposable test database.")
    print("Removed the temporary schema.")


if __name__ == "__main__":
    main()
