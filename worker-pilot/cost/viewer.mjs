import { compareChargeAndHold } from "../../examples/compare-charge.mjs";
import { dollars, parseCount } from "./amounts.mjs";

const element = id => document.getElementById(id);
const inputs = ["charge", "limit", "runs", "holds"].map(element);
const invalid = (field, message) => {
  field.setAttribute("aria-invalid", "true");
  throw new RangeError(message);
};

function setAmount(field, amount) {
  field.textContent = dollars(amount);
  field.classList.toggle("long", field.textContent.length > 10);
}

function recalculate() {
  const totals = element("totals");
  const error = element("error");
  for (const field of inputs) field.removeAttribute("aria-invalid");
  try {
    const [charge, limit, runs, holds] = inputs.map(field => {
      const label = field.labels[0].firstChild.textContent.trim();
      try {
        const n = parseCount(field.value);
        if (n === 0 && field.id !== "charge") throw new RangeError("Enter at least 1.");
        return n;
      } catch (problem) {
        if (!(problem instanceof RangeError)) throw problem;
        invalid(field, label + " — " + problem.message);
      }
    });
    if (charge > limit)
      invalid(element("charge"), "The charge exceeds the approved maximum. Check the two amounts on the same run.");
    if (holds > runs)
      invalid(element("holds"), "The most holds at once can’t exceed total runs this month.");
    const result = compareChargeAndHold({
      verifiedCostMicroUsd: charge, maxCreditMicroUsd: limit, runs, overlappingHolds: holds,
    });
    setAmount(element("month"), result.periodChargeMicroUsd);
    setAmount(element("peak"), result.overlappingCreditMicroUsd);
    const count = (n, noun) => n.toLocaleString("en-US") + " " + noun + (n === 1 ? "" : "s");
    element("monthly-math").textContent = count(runs, "run") + " × " + dollars(charge) + " per run";
    element("peak-math").textContent = count(holds, "hold") + " × " + dollars(limit) + " per hold";
    error.hidden = true;
    error.textContent = "";
    totals.hidden = false;
  } catch (problem) {
    totals.hidden = true;
    for (const id of ["month", "peak", "monthly-math", "peak-math"]) element(id).textContent = "";
    if (!(problem instanceof RangeError)) throw problem;
    error.textContent = problem.message;
    error.hidden = false;
  }
}

for (const field of inputs) field.addEventListener("input", recalculate);
element("reset").addEventListener("click", () => {
  for (const field of inputs) field.value = field.defaultValue;
  recalculate();
});
window.addEventListener("pageshow", recalculate);
recalculate();
element("sheet").hidden = false;
