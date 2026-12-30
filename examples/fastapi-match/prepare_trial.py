"""Check one synthetic Python invoice stage and save the terminal SDK's two local files."""

import argparse
import os
from pathlib import Path
import stat
import subprocess
import sys
from tempfile import TemporaryDirectory

sys.path.insert(0, str(Path(__file__).resolve().parent))
from compare import (  # noqa: E402
    BATCH, INVOICE, MARCH, ROOT, checked_march, encode, require_private, write_stage,
)
from worker import LARGE, NOVEMBER  # noqa: E402

SAMPLES = {
    "march": MARCH, "invoice-receipt": INVOICE, "november": NOVEMBER,
    "measure": LARGE, "equal-invoices": BATCH,
}


def read(path, limit):
    info = path.lstat()
    if not stat.S_ISREG(info.st_mode) or info.st_size > limit or path.resolve() != path:
        raise SystemExit("Use the original regular files without links.")
    return path.read_bytes()


def prepare(stage, case, records, limit, *, march_receipt=None):
    if (not stage.is_absolute() or not records.is_absolute() or records.resolve() != records
            or stage in records.parents or os.path.lexists(records)):
        raise SystemExit("Use absolute paths and a new records directory. Keep any earlier trial.")
    require_private(stage.parent, stat.S_ISDIR)
    require_private(stage, stat.S_ISDIR)

    # The shared checker expects review/ next to two previews. Rebuild that
    # layout privately from the known fixture, without running either worker.
    with TemporaryDirectory() as scratch:
        root = Path(scratch)
        review = root / "review"
        if march_receipt is not None:
            _, sample = checked_march(read(march_receipt, 4096), (MARCH, INVOICE))
        else:
            sample = encode(SAMPLES[case]).encode()
        write_stage(review, sample)
        for name in ("comparison.json", "input.json", "result.json", "package.json",
                     "jobs/payment-match.json", "jobs/payment-match.ts", "jobs/calculation.ts"):
            if read(stage / name, 65536) != (review / name).read_bytes():
                raise SystemExit("Stage differs from the selected invoice example. Check the original files.")
        for name in ("validate.json", "preview.json"):
            (root / name).write_bytes(read(stage.parent / name, 1024 * 1024))

        # Python already saved the exact result and comparison in the stage.
        checker = ROOT / "examples/bring-a-job/check-preview.mjs"
        checked = subprocess.run([
            "node", checker, "--trial-settings", root, stage, stage / "input.json",
            "--max-credit-micro-usd", limit, "--terminal",
        ], check=True, stdout=subprocess.PIPE, text=True, timeout=15)
        records.mkdir(mode=0o700)
        for name in ("comparison.json", "result.json"):
            with (records / name).open("xb") as destination:
                destination.write((review / name).read_bytes())
        return checked.stdout.strip()


if __name__ == "__main__":
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("case", nargs="?", choices=SAMPLES)
    source.add_argument("--march-receipt", type=Path, metavar="FILE",
                        help="Use the completed synthetic March JSON receipt to select the batch.")
    parser.add_argument("stage", type=Path)
    parser.add_argument("records", type=Path)
    parser.add_argument("--max-credit-micro-usd", required=True)
    args = parser.parse_args()
    try:
        print(prepare(args.stage, args.case, args.records, args.max_credit_micro_usd,
                      march_receipt=args.march_receipt))
    except (OSError, subprocess.SubprocessError):
        sys.exit("Stop. Check Node, the original files, previews and limit. Keep any partial records.")
