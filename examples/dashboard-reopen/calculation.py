"""Exact one-sided paired permutation test, with ties included."""

from itertools import combinations


def calculate(batch):
    deltas = batch["savings_ms"]
    if len(deltas) != 24 or any(type(x) is not int for x in deltas):
        raise ValueError("Expected 24 paired, whole-millisecond differences.")

    # Giving a pair the negative sign reduces the all-positive sum by 2|d|.
    # Enumerate subsets of positions, including distinct pairs with equal times.
    sizes = [abs(d) for d in deltas]
    observed = sum(deltas)
    cutoff = (sum(sizes) - observed) // 2
    extreme = sum(
        1
        for k in range(len(sizes) + 1)
        for negatives in combinations(sizes, k)
        if sum(negatives) <= cutoff
    )
    return {"total_ms": observed, "extreme": extreme, "assignments": 2 ** len(sizes)}
