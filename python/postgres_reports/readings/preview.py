"""Run python -m postgres_reports.readings.preview against a disposable TEST_REPORT_DSN."""

import os

from ..db import transaction
from .test_routes import HEADER, PENDING, DailyExportsTest, digest
from .worker import work_one


def download(fixture, number):
    response = fixture.call(200, part=number)
    fixture.assertEqual(digest(response.content), response.headers["X-Part-Sha256"])
    return response.content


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
    first = download(fixture, 0)
    print("Worker finished. Kept part 0 and its receipt.")

    # Change the live data before reconnecting. Only the private fixture schema is visible.
    with transaction(fixture.database) as db:
        changed = db.execute("UPDATE readings SET level_mm = 25 WHERE level_mm = 9")
        fixture.assertEqual(changed.rowcount, saved["rows"])
    fixture.assertEqual(fixture.call(200).json(), saved)
    last = download(fixture, 1)
    fixture.assertEqual(last, b"1001,2026-03-08T04:05:06.000000Z,9\n")

    csv = first + last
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
