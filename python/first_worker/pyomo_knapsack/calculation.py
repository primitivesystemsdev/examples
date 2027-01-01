"""Rebuild one 0/1 knapsack model from the saved inputs, only in the worker."""


def calculate(batch):
    import pyomo.environ as pyo

    items = batch["items"]
    model = pyo.ConcreteModel()
    model.take = pyo.Var(sorted(items), domain=pyo.Binary)

    def total(field):
        return sum(row[field] * model.take[name] for name, row in items.items())

    model.capacity = pyo.Constraint(expr=total("weight") <= batch["limit"])
    model.benefit = pyo.Objective(expr=total("value"), sense=pyo.maximize)
    outcome = pyo.SolverFactory("highs").solve(
        model,
        options={"threads": 1, "mip_rel_gap": 0.0, "mip_abs_gap": 0.0},
    )
    pyo.assert_optimal_termination(outcome)

    chosen = [name for name in model.take if pyo.value(model.take[name]) > 0.5]
    return {
        "chosen": chosen,
        "weight": sum(items[name]["weight"] for name in chosen),
        "value": sum(items[name]["value"] for name in chosen),
    }
