"""Compare a completed FastAPI receipt with a staged TypeScript worker's saved totals."""

import argparse
import json
import re
import stat
import sys
from hashlib import sha256
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "python/first_worker"))
from app_jobs.jobs import encode  # noqa: E402


def read(path, limit):
    info = path.lstat()
    if not stat.S_ISREG(info.st_mode) or info.st_size > limit:
        raise ValueError
    return path.read_bytes()


def unique(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError
    return obj


def reject_number(_):
    raise ValueError


def parse(raw):
    return json.loads(raw.decode(), object_pairs_hook=unique,
                      parse_float=reject_number, parse_constant=reject_number)


def totals(value):
    return (isinstance(value, dict) and bool(value) and "artifactId" not in value
            and all(type(n) is int and abs(n) < 2**53 for n in value.values()))


def difference(saved, port):
    # Both results can be private. Report counts only, never names or amounts.
    missing = len(saved.keys() - port.keys())
    extra = len(port.keys() - saved.keys())
    changed = sum(saved[name] != port[name] for name in saved.keys() & port.keys())
    if not changed:
        hint = "Compare the result shape."
    elif not missing and not extra:
        hint = "Recheck the calculation and defaults."
    else:
        hint = "Compare the result shape and recheck the calculation and defaults."
    return (f"Different totals. TypeScript has {missing} missing, {extra} extra and "
            f"{changed} changed. {hint} Keep both results.")


def check(args):
    receipt = parse(read(args.receipt, 128 * 1024))
    if not isinstance(receipt, dict) or receipt.get("state") != "succeeded":
        raise SystemExit("Read the completed receipt as the original owner. Do not submit again.")
    if (not re.fullmatch(r"[a-zA-Z0-9_-]{1,64}", args.key)
            or receipt.get("id") != args.key
            or receipt.get("revision") != sha256(read(args.calculation, 1024 * 1024)).hexdigest()):
        raise SystemExit("Check the approved request ID and original calculation.py.")

    # Python hashes the validated model dump. The TypeScript worker hashes the file bytes.
    sample = read(args.sample, 256 * 1024)
    if sha256(encode(parse(sample)).encode()).hexdigest() != receipt.get("inputSha256"):
        raise SystemExit("Use the approved model_dump() including defaults and field names.")
    proof = parse(read(args.stage / "comparison.json", 4096))
    answer = sys.stdin.buffer.read(65538).removesuffix(b"\n")
    if (not isinstance(proof, dict) or len(answer) > 65536
            or proof.get("inputSha256") != sha256(sample).hexdigest()
            or proof.get("resultSha256") != sha256(answer).hexdigest()):
        raise SystemExit("Check the stage, exact sample bytes and result-checked output.")

    saved = receipt.get("result")
    port = parse(answer)
    if not totals(saved) or not totals(port):
        raise SystemExit("Use nonempty objects of safe integer totals without artifactId.")
    if saved != port:
        raise SystemExit(difference(saved, port))
    print('{"mode":"local","matchesPythonResult":true}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("key")
    for name in ("calculation", "receipt", "sample", "stage"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    if sys.stdin.isatty():
        parser.error("Pipe the original TypeScript worker's result-checked output into this command.")
    try:
        check(args)
    except (OSError, ValueError, RecursionError):
        raise SystemExit(
            "Check the files. Use UTF-8 JSON without duplicate keys and only integers for numbers."
        ) from None


if __name__ == "__main__":
    main()
