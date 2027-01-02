"""Count and sum totals strictly greater than 1000."""


def calculate(batch):
    if type(batch) is not dict or set(batch) != {"totals"}:
        raise ValueError("Provide only totals.")
    totals = batch["totals"]
    if type(totals) is not list or not 1 <= len(totals) <= 1000:
        raise ValueError("Totals must be a list of 1 to 1000 integers.")
    # An exact type check also rejects bool, which is a subclass of int.
    if any(type(n) is not int or not 0 <= n <= 1_000_000 for n in totals):
        raise ValueError("Each total must be an integer from 0 to 1000000.")
    large = [n for n in totals if n > 1000]
    return {"count": len(large), "total": sum(large)}
