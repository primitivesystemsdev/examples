"""Count weeks that run out of stock under a simple demand model."""

from .scenarios import weekly_totals


def shortage_weeks(daily_units, stock):
    return sum(total > stock for total in weekly_totals(daily_units))
