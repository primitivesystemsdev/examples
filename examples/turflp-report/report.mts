import type { Portfolio } from "turflp";

type Survey = { reach: number[][]; size: number };

function readSurvey(input: unknown): Survey {
  if (!input || typeof input !== "object" || !("reach" in input) ||
      !("size" in input) || Object.keys(input).length !== 2) {
    throw new TypeError("Supply only reach and size.");
  }
  const { reach, size } = input;
  if (!Array.isArray(reach) || !reach.length || !reach.every(row =>
    Array.isArray(row) && row.length > 0 && row.length === reach[0].length &&
    row.every(cell => cell === 0 || cell === 1)
  )) {
    throw new TypeError("Use a nonempty rectangular matrix of 0s and 1s.");
  }
  if (typeof size !== "number" || !Number.isInteger(size) || size < 1 || size > reach[0].length) {
    throw new RangeError("Choose a whole number of products between 1 and the column count.");
  }
  return { reach, size };
}

// Recount the selected columns before saving. This checks the totals, not optimality.
export function checkedReport(survey: Survey, result: Portfolio) {
  const { products, respondents, reach, frequency, warnings } = result;
  if (result.size !== survey.size || !Array.isArray(products) || products.length !== survey.size ||
      !products.every((p, i) => Number.isInteger(p) && p >= 0 && p < survey.reach[0].length &&
        (i === 0 || p > products[i - 1]))) {
    throw new Error("Invalid product selection.");
  }
  if (!Array.isArray(warnings) || !warnings.every(warning => typeof warning === "string")) {
    throw new Error("Missing or invalid solver warnings.");
  }
  let people = 0;
  let hits = 0;
  for (const row of survey.reach) {
    const count = products.reduce((sum, p) => sum + row[p], 0);
    if (count > 0) people++;
    hits += count;
  }
  if (respondents !== survey.reach.length || reach !== people || frequency !== hits) {
    throw new Error("Solver totals disagree with the survey.");
  }
  return { products, respondents, reach, frequency, warnings };
}

export async function buildReport(input: unknown) {
  const survey = readSurvey(input);
  const { turf } = await import("turflp");
  const result = await turf(survey.reach, survey.size);
  return checkedReport(survey, result);
}
