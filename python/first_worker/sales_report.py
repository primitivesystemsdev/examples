"""May sales trial for a development backend. Keep the approved input on the server."""

import hashlib
import os
import sqlite3
import sys
from uuid import UUID

from sales_jobs.jobs import Conflict, Jobs, encode

# The exact two-line calculation.py in full-stack-fastapi.md, with LF endings.
REVISION = "575d6c9fd885599685bbe7efe7bebcf8c9b0d0a22a2883c8273059e418ecd26c"
KEY = "may"
BATCH = {"amounts": [17, 23]}


def sales_router(database):
    # Only the API needs the template and its dependencies.
    from app.api.deps import CurrentUser
    from pydantic import BaseModel, ConfigDict, Field
    from sales_jobs.routes import reports

    class Sales(BaseModel):
        model_config = ConfigDict(strict=True, extra="forbid")
        amounts: list[int] = Field(min_length=1, max_length=100)

    def current_owner(user: CurrentUser) -> UUID:
        return user.id

    def approved(owner, key, revision, batch):
        return (
            str(owner) == os.environ.get("SALES_APPROVED_OWNER")
            and (key, revision, batch) == (KEY, REVISION, BATCH)
        )

    return reports(database, current_owner, approved, batch_model=Sales)


if __name__ == "__main__":
    if sys.argv[1:] not in (["--check-approved"], ["--finish-approved"]):
        raise SystemExit("Use --check-approved to inspect or --finish-approved to work.")
    # Only an operator with the original approval should take this step.
    try:
        owner = UUID(os.environ["SALES_ORIGINAL_OWNER"])
        jobs = Jobs(os.environ["SALES_DB"])
        if sys.argv[1] == "--check-approved":
            receipt = jobs.read(owner, KEY)
            digest = hashlib.sha256(encode(BATCH).encode()).hexdigest()
            if (jobs.revision != REVISION or receipt is None
                    or receipt["revision"] != REVISION or receipt["inputSha256"] != digest):
                raise Conflict
            print(receipt["state"])
        else:
            saved = jobs.work_approved(owner, KEY, REVISION, BATCH)
            print("Saved the May total." if saved else "The May total was already saved.")
    except (Conflict, KeyError, OSError, RuntimeError, ValueError, sqlite3.Error):
        raise SystemExit(
            "Cannot confirm the May report. Check the original approval, release and queue. Do not resubmit."
        ) from None
