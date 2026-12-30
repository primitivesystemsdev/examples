"""May sales trial for a development backend. Keep the approved input on the server."""

import os
import sqlite3
import sys
from uuid import UUID

from sales_jobs.jobs import Conflict, Jobs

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
    if sys.argv[1:] != ["--finish-approved"]:
        raise SystemExit("For one approved May report, use --finish-approved.")
    # Only an operator with the original approval should take this step.
    try:
        owner = UUID(os.environ["SALES_ORIGINAL_OWNER"])
        jobs = Jobs(os.environ["SALES_DB"])
        saved = jobs.work_approved(owner, KEY, REVISION, BATCH)
    except (Conflict, KeyError, OSError, RuntimeError, ValueError, sqlite3.Error):
        raise SystemExit(
            "Check the original sales approval, release and queue. Read the receipt before retrying."
        ) from None
    print("Saved the May total." if saved else "The May total was already saved.")
