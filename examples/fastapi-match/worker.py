"""Compare a checked November receipt or time one larger synthetic invoice match."""

import argparse
import json
import os
from pathlib import Path
import stat
import sys
from time import perf_counter_ns

sys.path.insert(0, str(Path(__file__).resolve().parent))
from compare import (  # noqa: E402
    ANSWER, RESULT, REVISION, digest, encode, require_private, unique_fields, write_stage,
)


NOVEMBER = {"payment": 125, "invoices": [50, 75, 200]}
LARGE = {"payment": 250_000, "invoices": [2_500] * 98 + [125_000, 125_000]}


def november():
    sample = encode(NOVEMBER).encode()
    expected = {"id": "november", "revision": REVISION, "state": "succeeded",
                "inputSha256": digest(sample), "result": RESULT}
    if sys.stdin is None or sys.stdin.isatty():
        raise SystemExit("Pipe the completed November receipt from the original project.")
    try:
        data = sys.stdin.buffer.read(4097)
        if len(data) > 4096:
            raise ValueError
        receipt = json.loads(data.decode(), object_pairs_hook=unique_fields)
        if encode(receipt) != encode(expected):
            raise ValueError
    except (ValueError, RecursionError):
        raise SystemExit("Expected the completed November sample. Check the original project, "
                         "queue, input and code. Do not save another job.") from None
    return sample, {"receipt": "november"}


def measure():
    from app_jobs.calculation import calculate

    # Two equal invoices suffice. No single invoice can cover the payment.
    batch = LARGE
    start = perf_counter_ns()
    result = calculate(batch)
    elapsed = perf_counter_ns() - start
    if encode(result).encode() != ANSWER:
        raise SystemExit("The larger batch should match two invoices. Check the Python calculation.")
    return encode(batch).encode(), {"invoices": 100, "localCalculationMs": round(elapsed / 1e6, 2)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("case", choices=("november", "measure"))
    parser.add_argument("stage", type=Path, help="new directory inside a private folder")
    args = parser.parse_args()
    if not args.stage.is_absolute() or os.path.lexists(args.stage):
        raise SystemExit("Use a new absolute stage path. Leave the previous comparison in place.")
    try:
        require_private(args.stage.parent, stat.S_ISDIR)
        sample, details = november() if args.case == "november" else measure()
        write_stage(args.stage, sample)
    except OSError:
        raise SystemExit("Check the receipt and private folder. Use a fresh path after a partial write.") from None
    print(json.dumps({"mode": "local", **details, "result": RESULT}))


if __name__ == "__main__":
    main()
