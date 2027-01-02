"""An existing report function with no worker imports."""


def build_report(batch):
    unpaid = sum(row["cents"] for row in batch["invoices"] if not row["paid"])
    return {"unpaidCents": unpaid, "needsReview": unpaid > batch["reviewAboveCents"]}
