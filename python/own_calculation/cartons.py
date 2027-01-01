"""Count whole cartons and unused slots for a single shipment."""


def calculate(batch):
    units = batch["units"]
    capacity = batch["slots_per_carton"]
    if type(units) is not int or units < 0 or type(capacity) is not int or capacity < 1:
        raise ValueError("Use a nonnegative unit count and a positive carton capacity.")
    cartons = (units + capacity - 1) // capacity
    return {"cartons": cartons, "empty_slots": cartons * capacity - units}
