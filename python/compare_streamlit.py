"""Compare one saved Streamlit forecast with an explicitly approved development run."""

import argparse
import hashlib
import json
import os
import sqlite3
from contextlib import closing, contextmanager
from dataclasses import asdict
from pathlib import Path

from forecasts import _validated_output, current, initialize, record_stock, refresh, start
from inventory_api import Inventory, Stopped, Target, require
from saved_stock import _private_file, saved


def _digest(value):
    raw = json.dumps(value, sort_keys=True, separators=(",", ":"), allow_nan=False)
    return hashlib.sha256(raw.encode()).hexdigest()


@contextmanager
def _ledger(database, original, target, *, create):
    # One fixed sibling file. A submit or read must never create a replacement.
    path = database.absolute().with_name(database.name + ".primitive.sqlite")
    new = False
    if create:
        try:
            path.touch(mode=0o600, exist_ok=False)
            new = True
        except FileExistsError:
            pass
    info = _private_file(path)
    binding = _digest([original, asdict(target)])
    with closing(sqlite3.connect(path.as_uri() + "?mode=rw", uri=True, isolation_level=None)) as db:
        db.row_factory = sqlite3.Row
        if new:
            initialize(db)
            revision = record_stock(db, 1, 1, original["units"], target)
            db.execute("CREATE TABLE comparison AS SELECT ? AS binding, ? AS revision",
                       (binding, revision))
        row, = db.execute("""
            SELECT f.revision FROM comparison c JOIN forecasts f USING (revision)
            JOIN stock USING (owner, item, revision)
            WHERE c.binding=? AND f.owner=1 AND f.item=1 AND f.units=?
              AND f.workspace=? AND f.project=? AND f.version=?
        """, (binding, original["units"], target.workspace, target.project, target.version)).fetchmany(2)
        require(os.path.samestat(info, _private_file(path)))
        yield db, row["revision"], binding


class ApprovedRun:
    """Check the fresh quote inside start(), before recording any intent."""

    def __init__(self, api, approval, binding, revision):
        self.api = api
        self.target = api.target
        self.approval = approval
        self.binding = binding
        self.revision = revision

    def estimate(self):
        quote = self.api.estimate()
        require(quote["available"] and
                self.approval == _digest([self.binding, self.revision, quote]),
                "Review the original shop, target and current estimate before submitting.")
        return quote

    def _submit_prechecked(self, stock, key):
        return self.api._submit_prechecked(stock, key)


def compare(action, database, revision, api, *, approve=None):
    require(action in ("quote", "submit", "read"))
    require(bool(approve) if action == "submit" else approve is None)
    original = saved(database, revision)
    try:
        with _ledger(database, original, api.target, create=action == "quote") as (db, rev, binding):
            state = current(db, 1, rev)
            if action == "quote":
                require(state["state"] == "ready", "Check the existing run with read.")
                quote = api.estimate()
                require(quote["available"], "Check the project and workspace budgets.")
                return {
                    **quote, "target": asdict(api.target), "local": original,
                    "approval": _digest([binding, rev, quote]),
                }
            if action == "submit":
                require(state["state"] == "ready", "Check the existing run with read.")
                approved = ApprovedRun(api, approve, binding, rev)
                state = start(db, approved, 1, rev, retry_unconfirmed=False)
            else:
                state = refresh(db, api, 1, rev)
            if state["state"] == "succeeded":
                _validated_output(state["result"], original["units"])
                return {
                    "state": "succeeded", "local": original["result"], "hosted": state["result"],
                    "matched": state["result"] == original["result"],
                }
            return {"state": state["state"]}
    except (OSError, ValueError, KeyError, TypeError, sqlite3.Error):
        raise Stopped("Check the original shop, comparison file and development project.") from None


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("action", choices=("show", "quote", "submit", "read"))
    parser.add_argument("database", type=Path)
    parser.add_argument("revision")
    parser.add_argument("--approve", help="the reviewed quote's approval, only for submit")
    args = parser.parse_args()
    if (args.action == "submit") != (args.approve is not None):
        parser.error("only submit requires --approve")
    try:
        if args.action == "show":
            print(json.dumps(saved(args.database, args.revision), sort_keys=True))
            return
        target = Target(os.environ["INVENTORY_WORKSPACE"], os.environ["INVENTORY_PROJECT"],
                        os.environ["INVENTORY_VERSION"])
        api = Inventory(target, os.environ["JOBS_API_KEY"])
        result = compare(args.action, args.database, args.revision, api, approve=args.approve)
        print(json.dumps(result, sort_keys=True))
    except KeyError:
        parser.exit(1, "Check the private development environment.\n")
    except Stopped as error:
        parser.exit(1, f"{error} Check Runs if a submission was possible.\n")
    if result.get("matched") is False or result.get("state") in (
        "failed", "cancelled", "timed_out", "unconfirmed",
    ):
        parser.exit(1, "No confirmed match. Check the original request in Runs.\n")


if __name__ == "__main__":
    main()
