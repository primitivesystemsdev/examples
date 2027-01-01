"""Resample speakers, keeping both recognizers' errors paired."""

from random import Random

# Reference words, baseline errors, candidate errors for speakers a, b, c, d.
SAMPLE = [[6, 2, 0], [4, 0, 1], [3, 1, 0], [3, 0, 0]]
DRAWS = 10_000


def validate(rows):
    if type(rows) is not list or not 2 <= len(rows) <= 2_000:
        raise ValueError("Use an array with 2 to 2,000 speaker rows.")
    for index, row in enumerate(rows, 1):
        # Insertions can push either error count above the word count.
        if (type(row) is not list or len(row) != 3
                or any(type(n) is not int or not 0 <= n <= 1_000_000 for n in row)
                or row[0] == 0):
            raise ValueError(
                f"Row {index} needs [words, baseline errors, candidate errors]. "
                "Use integers from 0 to 1,000,000 and at least one word."
            )
    return rows


def change_pp(rows):
    words, baseline, candidate = map(sum, zip(*rows))
    return 100 * (candidate - baseline) / words


def calculate(batch):
    rows = validate(batch["rows"])
    rng = Random(7)
    changes = sorted(
        change_pp(rng.choices(rows, k=len(rows))) for _ in range(DRAWS)
    )
    # Nearest ranks for 2.5% and 97.5% of 10,000 draws are 250 and 9,750.
    return {
        "change_pp": round(change_pp(rows), 2),
        "middle_95_pp": [round(changes[249], 2), round(changes[9749], 2)],
    }
