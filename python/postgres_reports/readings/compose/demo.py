"""Use save once on a fresh demo with the worker stopped. Recover with check."""

import json
import signal
import sys
import time
from contextlib import closing
from hashlib import sha256
from http.client import HTTPConnection, HTTPException

KEY = "daily-1"
PATH = f"/exports/{KEY}"
RECOVER = "Run python demo.py check against the original database. Never repeat the POST."


def request(path=PATH, *, account="north", method="GET", expect=200):
    with closing(HTTPConnection("127.0.0.1", 8000, timeout=4)) as connection:
        connection.request(method, path, headers={"X-Demo-Account": account})
        with connection.getresponse() as reply:
            if reply.status != expect:
                if account == "south":
                    raise SystemExit("Expected South to receive 404. Stop and check access.")
                if method == "POST":
                    raise SystemExit(f"Save uncertain (HTTP {reply.status}). {RECOVER}")
                if expect == 404:
                    raise SystemExit(f"Save refused (GET returned {reply.status}). {RECOVER}")
                if reply.status == 404:
                    raise SystemExit("Missing receipt, part or access. A 404 does not authorize a save.")
                raise SystemExit(f"GET returned {reply.status}. {RECOVER}")
            if expect != 200:
                return  # Intentionally discard the save reply and all denial bodies.
            part = path != PATH
            limit = 65536 if part else 1024
            data = reply.read(limit + 1)
            media = "text/csv" if part else "application/json"
            if len(data) > limit or reply.headers.get_content_type() != media:
                raise SystemExit("Unexpected response size or type. Stop and check the API.")
            if part and sha256(data).hexdigest() != reply.getheader("X-Part-Sha256"):
                raise SystemExit("Part checksum mismatch. Stop and check the saved export.")
            return data


def receipt():
    saved = json.loads(request())
    if not isinstance(saved, dict) or saved.get("id") != KEY or saved.get("state") not in (
        "pending", "ready", "expired", "too_large"
    ):
        raise SystemExit("Unexpected receipt. Check the original request and database.")
    return saved


def finish():
    while (saved := receipt())["state"] == "pending":
        time.sleep(0.5)
    if saved["state"] != "ready":
        raise SystemExit(f"North export is {saved['state']}. Stop without resubmitting.")

    def row(number):
        return f"{number},2026-03-08T04:05:06.000000Z,9\n".encode("ascii")

    first = b"reading_id,observed_at,level_mm\n" + b"".join(row(i) for i in range(1, 1001))
    parts = [request(f"{PATH}/parts/{n}") for n in (0, 1)]
    if parts != [first, row(1001)]:
        raise SystemExit("CSV bytes differ from the original synthetic readings.")
    csv = b"".join(parts)
    if saved != {
        "id": KEY, "state": "ready", "rows": 1001, "parts": 2,
        "bytes": len(csv), "sha256": sha256(csv).hexdigest(),
    }:
        raise SystemExit("Row count, size or checksum differs from the saved receipt.")
    for path in (PATH, f"{PATH}/parts/0", f"{PATH}/parts/1"):
        request(path, account="south", expect=404)
    print("North verified 1,001 rows, 2 parts and all checksums.")
    print("South received 404 for the receipt and both parts.")


def deadline(*_):
    raise TimeoutError


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in ("save", "check", "finish"):
        raise SystemExit("Usage: python demo.py save|check|finish")
    # Bound the entire command, including slow responses, in the Linux container.
    signal.signal(signal.SIGALRM, deadline)
    signal.alarm(25)
    try:
        if sys.argv[1] == "save":
            # The operator confirms a fresh demo. A 404 alone cannot prove that.
            request(expect=404)
            request(method="POST", expect=202)
            print(f"Accepted. Discarded the save response body. {RECOVER}")
        elif sys.argv[1] == "check":
            print(f"North {KEY} is {receipt()['state']}.")
        else:
            finish()
    except TimeoutError:
        raise SystemExit(f"Timed out. Check the API and worker. {RECOVER}") from None
    except (HTTPException, OSError, ValueError, RecursionError, KeyboardInterrupt):
        raise SystemExit(f"Interrupted or invalid response. {RECOVER}") from None
    finally:
        signal.alarm(0)
