"""One synthetic request on a single private disk. Run from the package parent."""

import os
import sys
from hashlib import sha256
from pathlib import Path
from tempfile import NamedTemporaryFile

from .jobs import Jobs
from .report import check_request, download

OWNER = 7
KEY = "year"
BATCH = {"units": [4, 7, 2] * 121 + [4, 7]}


def main(command):
    jobs = Jobs(Path.cwd() / "sales.sqlite")
    if command == "save":
        jobs.init()  # Refuse to reuse an existing file.
        jobs.submit(OWNER, KEY, BATCH)
    receipt = jobs.read(OWNER, KEY)
    check_request(receipt, KEY, jobs.revision, BATCH)
    if command == "work":
        saved = jobs.work_approved(OWNER, KEY, jobs.revision, BATCH)
        print("Saved." if saved else "Already saved.")
    elif command == "download":
        data = download(receipt, KEY, jobs.revision, BATCH)
        # A reader should never see half a download, even if we stop here.
        with NamedTemporaryFile(dir=".") as target:
            target.write(data)
            target.flush()
            os.link(target.name, "sales.pdf")
        print(sha256(data).hexdigest(), " sales.pdf")
    else:
        print(receipt["state"], receipt["revision"], receipt["inputSha256"])
        if receipt["state"] == "succeeded":
            print(receipt["result"]["sha256"], " saved PDF")


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in ("save", "check", "work", "download"):
        raise SystemExit("Use save, check, work or download.")
    main(sys.argv[1])
