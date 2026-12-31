"""Finish one approved report from one JSON approval on stdin. See README.md."""

import json
import os
import re
import sys
from contextlib import redirect_stderr, redirect_stdout
from uuid import UUID

LIMIT = 128 * 1024  # Raw input bytes. Jobs also limits the encoded batch to 64 KiB.


def unique(pairs):
    value = dict(pairs)
    if len(value) != len(pairs):
        raise ValueError("Duplicate key.")
    return value


def canonical(kind):
    """Accept only the spelling json.dumps writes. This also refuses NaN and infinity."""
    def parse(text):
        value = kind(text)
        if json.dumps(value, allow_nan=False) != text:
            raise ValueError("Noncanonical number.")
        return value
    return parse


def typed_owner(owner):
    if type(owner) is dict and owner.keys() == {"type", "value"}:
        kind, value = owner["type"], owner["value"]
        if kind == "int" and type(value) is int and 0 < value < 2**63:
            return value
        if kind == "uuid" and type(value) is str and str(UUID(value)) == value:
            return UUID(value)
    raise ValueError("Invalid owner.")


def read_approval(stream):
    raw = stream.read(LIMIT + 1)
    if len(raw) > LIMIT:
        raise ValueError("Input too large.")
    item = json.loads(
        raw.decode("utf-8"), object_pairs_hook=unique, parse_int=canonical(int),
        parse_float=canonical(float), parse_constant=canonical(float),
    )
    if type(item) is not dict or item.keys() != {"owner", "key", "revision", "batch"}:
        raise ValueError("Expected exactly four fields.")
    key, revision, batch = item["key"], item["revision"], item["batch"]
    if type(key) is not str or not key:
        raise ValueError("Invalid key.")
    if type(revision) is not str or not re.fullmatch("[0-9a-f]{64}", revision):
        raise ValueError("Invalid revision.")
    if type(batch) is not dict or not batch:
        raise ValueError("Invalid batch.")
    return typed_owner(item["owner"]), key, revision, batch


def main():
    try:
        if len(sys.argv) != 1:
            raise ValueError("Arguments are not accepted.")
        approval = read_approval(sys.stdin.buffer)
    except Exception:
        # Never echo the reason, which could quote the input.
        print("Refused. Expected one valid approval on stdin and no arguments. "
              "The queue was not opened.", file=sys.stderr)
        return 2

    try:
        # Keep prints and warnings from the calculation out of the terminal.
        with (open(os.devnull, "w", encoding="utf-8") as quiet,
              redirect_stdout(quiet), redirect_stderr(quiet)):
            from report_jobs.jobs import Jobs
            saved = Jobs(os.environ["REPORT_DB"]).work_approved(*approval)
    except BaseException as error:
        # Include Ctrl-C and SystemExit. A commit may already have happened.
        print(f"Stop ({type(error).__name__}). Could not confirm the result. "
              "GET the original report URL as the same owner. Then check the approval, "
              "REPORT_DB and worker release. Do not retry automatically.", file=sys.stderr)
        return 1

    print("Saved. This run saved the result." if saved else
          "Already finished. The matching result was saved earlier. Nothing ran.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
