import { readFileSync } from "node:fs";
import { packingReport } from "./report.mjs";

const parcels = JSON.parse(readFileSync(new URL("./sample.json", import.meta.url), "utf8"));
console.log(JSON.stringify(await packingReport(parcels)));
