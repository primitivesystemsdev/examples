// Build a standalone calculator without external scripts or styles.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const read = file => readFileSync(new URL(file, import.meta.url), "utf8").replaceAll("\r\n", "\n");
const hash = text => createHash("sha256").update(text).digest("base64");
const view = read("viewer.mjs");
const imports = [
  'import { compareChargeAndHold } from "../../examples/compare-charge.mjs";',
  'import { dollars, parseCount } from "./amounts.mjs";',
  "",
].join("\n");
if (!view.startsWith(imports)) throw new Error("Check the calculator imports.");
const code = [
  '"use strict";',
  read("../../examples/compare-charge.mjs"),
  read("amounts.mjs"),
  view.slice(imports.length),
].join("\n").replace(/^export function /gm, "function ");
const css = read("cost.css");
if (/<\/script/i.test(code) || /<\/style/i.test(css)) throw new Error("Unexpected closing tag.");
process.stdout.write(read("index.template.html")
  .replace("SCRIPT_HASH", () => hash(code))
  .replace("STYLE_HASH", () => hash(css))
  .replace("/* STYLES */", () => css)
  .replace("/* SCRIPT */", () => code));
