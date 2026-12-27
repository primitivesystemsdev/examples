"""Compare two case sizes against the saved ten-week Stockroom forecast."""

import argparse
import sqlite3
from pathlib import Path

from inventory_api import Stopped
from .result import saved_result


def best_order(gap):
    """Return (cost in cents, cases of 12, cases of 20) for a unit shortfall."""
    if type(gap) is not int or gap < 0:
        raise ValueError("Use a nonnegative whole number of units.")

    # Five small cases and three large ones both hold 60 units.
    # The large cases save $2.50, so an optimum uses at most four small ones.
    choices = []
    for small in range(5):
        large = (max(0, gap - 12 * small) + 19) // 20
        choices.append((1100 * small + 1750 * large, small, large))
    return min(choices)


def quote(revision, available):
    """Read the original local batch. Never run the worker or place an order."""
    if type(available) is not int or available < 0:
        raise ValueError("Use a nonnegative whole number of available units.")
    if not isinstance(revision, str) or not revision.strip():
        raise ValueError("Enter the saved revision.")
    try:
        report = saved_result(Path.home() / "stockroom-ten", revision.strip())
    except (OSError, sqlite3.Error, Stopped, ValueError, RecursionError, SystemExit):
        raise ValueError("Check the original folder, revision and succeeded status.") from None
    if report["horizon"] != 10:
        raise ValueError("Check the lead time. This exercise needs the ten-week batch.")

    target = report["p90"]
    gap = max(0, target - available)
    cents, small, large = best_order(gap)
    units = 12 * small + 20 * large
    return (
        f"10-week p90 {target} | available {available} | gap {gap}\n"
        f"{small} x 12 + {large} x 20 = {units} units | "
        f"${cents // 100}.{cents % 100:02d} | {available + units - target} above target"
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("revision", help="The revision you approved")
    parser.add_argument("available", type=int, help="Units available after commitments")
    args = parser.parse_args()
    try:
        print(quote(args.revision, args.available))
    except ValueError as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
