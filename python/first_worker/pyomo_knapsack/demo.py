"""Exercise two approved requests without exposing a server or requiring a login."""

import argparse
import sqlite3
from hashlib import sha256
from typing import Annotated

from fastapi import FastAPI
from pydantic import BaseModel, ConfigDict, Field

from packing_jobs.jobs import encode
from packing_jobs.routes import reports

Positive = Annotated[int, Field(ge=1, le=1_000_000)]
Name = Annotated[str, Field(pattern=r"^[a-z][a-z0-9_-]{0,39}$")]


class Item(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    weight: Positive
    value: Positive


class Packing(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    limit: Positive
    items: dict[Name, Item] = Field(min_length=1, max_length=100)


# The four tool weights and values are from Pyomo's knapsack.dat.
TOOLS = {
    "hammer": {"weight": 5, "value": 8},
    "wrench": {"weight": 7, "value": 3},
    "screwdriver": {"weight": 4, "value": 6},
    "towel": {"weight": 3, "value": 11},
}
CASES = {f"kit-{n}": {"limit": n, "items": TOOLS} for n in (14, 7)}
REVIEWED = "03e5d42c7a227a775e35dadf482b1394690b7d1a740511eb6637b98fd528578b"


def approved(owner, key, revision, batch):
    return owner == 1 and revision == REVIEWED and batch == CASES.get(key)


def main():
    from fastapi.testclient import TestClient

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("submit", "status"))
    parser.add_argument("database")
    args = parser.parse_args()

    # This identity is for TestClient only. Keep your app's real auth dependency.
    app = FastAPI()
    app.include_router(reports(args.database, lambda: 1, approved, batch_model=Packing))
    with TestClient(app) as client:
        for key, batch in CASES.items():
            path = f"/reports/{key}"
            try:
                if args.action == "submit":
                    reply = client.post(path, json=batch)
                else:
                    reply = client.get(path)
            except sqlite3.Error:
                raise SystemExit("Check the original queue and permissions.") from None
            if not reply.is_success:
                raise SystemExit(f"{reply.status_code} {path}. Check the trial folder.")
            receipt = reply.json()
            expected = sha256(encode(batch).encode()).hexdigest()
            saved = (receipt["id"], receipt["revision"], receipt["inputSha256"])
            if saved != (key, REVIEWED, expected):
                raise SystemExit(f"Verify the original database and model for {path}.")
            print(reply.status_code, path, receipt["state"], receipt.get("result", ""))


if __name__ == "__main__":
    main()
