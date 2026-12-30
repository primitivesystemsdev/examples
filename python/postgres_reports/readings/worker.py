"""Build or expire one daily CSV export per call, each in one transaction."""

import argparse
import hashlib
import os
import sys

from ..db import transaction

CHUNK_ROWS = 1_000
MAX_ROWS = 200_000
HEADER = "reading_id,observed_at,level_mm\n"

# PostgreSQL formats the timestamp so the session time zone cannot affect it.
READINGS = """
    SELECT reading_id,
           to_char(observed_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
           level_mm
    FROM readings
    WHERE owner_key = %(owner)s AND station_id = %(station)s
      AND observed_at >= %(day)s::date::timestamp AT TIME ZONE 'UTC'
      AND observed_at < (%(day)s::date + 1)::timestamp AT TIME ZONE 'UTC'
    ORDER BY observed_at, reading_id
"""


def _delete_parts(db, key):
    db.execute("DELETE FROM daily_parts WHERE owner_key = %s AND request_id = %s", key)


def work_one(database):
    """Return idle, ready or too_large. Any error rolls back and leaves the job pending."""
    with transaction(database) as db:
        job = db.execute("""
            SELECT owner_key, request_id, station_id, day FROM daily_exports
            WHERE state = 'pending'
            ORDER BY created_at, owner_key, request_id
            LIMIT 1
            FOR UPDATE SKIP LOCKED
        """).fetchone()
        if job is None:
            return "idle"

        owner, request_id, station, day = job
        key = (owner, request_id)
        digest = hashlib.sha256()
        rows = parts = size = 0

        # One cursor keeps one snapshot across all fetches, even in READ COMMITTED.
        with db.cursor(name="daily_readings") as cursor:
            cursor.execute(READINGS, {"owner": owner, "station": station, "day": day})
            # The first pass always runs so an empty day still gets its header.
            while (chunk := cursor.fetchmany(CHUNK_ROWS)) or parts == 0:
                rows += len(chunk)
                if rows > MAX_ROWS:
                    break
                text = "" if parts else HEADER
                text += "".join(f"{reading},{at},{level}\n" for reading, at, level in chunk)
                data = text.encode("ascii")
                db.execute("""
                    INSERT INTO daily_parts (owner_key, request_id, part, data, sha256)
                    VALUES (%s, %s, %s, %s, %s)
                """, (*key, parts, data, hashlib.sha256(data).hexdigest()))
                digest.update(data)
                size += len(data)
                parts += 1

        if rows > MAX_ROWS:
            _delete_parts(db, key)
            db.execute("""
                UPDATE daily_exports SET state = 'too_large'
                WHERE owner_key = %s AND request_id = %s
            """, key)
            return "too_large"

        # now() is the transaction start, so use the clock for a full 24 hours.
        db.execute("""
            UPDATE daily_exports
            SET state = 'ready', rows = %s, parts = %s, bytes = %s, sha256 = %s,
                expires_at = clock_timestamp() + interval '24 hours'
            WHERE owner_key = %s AND request_id = %s
        """, (rows, parts, size, digest.hexdigest(), *key))
        return "ready"


def expire_one(database):
    """Delete one expired export's parts and keep its request row. Return whether one was found."""
    with transaction(database) as db:
        key = db.execute("""
            SELECT owner_key, request_id FROM daily_exports
            WHERE state = 'ready' AND expires_at <= now()
            ORDER BY expires_at, owner_key, request_id
            LIMIT 1
            FOR UPDATE SKIP LOCKED
        """).fetchone()
        if key is None:
            return False
        _delete_parts(db, key)
        db.execute("""
            UPDATE daily_exports SET state = 'expired'
            WHERE owner_key = %s AND request_id = %s
        """, key)
        return True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("work", "expire"))
    command = parser.parse_args().command
    database = os.environ.get("REPORT_DSN", "")
    if not database.strip():
        parser.error("Set REPORT_DSN to the app database.")

    try:
        if command == "work":
            outcome = work_one(database)
        else:
            outcome = "expired" if expire_one(database) else "idle"
    except Exception as error:
        # Driver messages can contain connection details or row values.
        code = getattr(error, "sqlstate", None) or "no SQLSTATE"
        print(f"{command} failed ({type(error).__name__}, {code})", file=sys.stderr)
        return 1
    print(outcome)
    return 0


if __name__ == "__main__":
    sys.exit(main())
