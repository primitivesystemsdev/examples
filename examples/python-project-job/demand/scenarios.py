from itertools import product


def weekly_totals(daily_units):
    """Each day independently repeats one of seven observed sales counts."""
    if len(daily_units) != 7:
        raise ValueError("Expected one week of daily sales")
    return map(sum, product(daily_units, repeat=7))
