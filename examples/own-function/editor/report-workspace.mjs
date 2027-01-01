// Start a separate VS Code exercise. Never merge files into an existing folder.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const [target, ...extra] = process.argv.slice(2);
if (!target || target.startsWith("-") || extra.length) {
  console.error("Usage: node report-workspace.mjs NEW_FOLDER");
  process.exit(2);
}

const root = resolve(target);
const files = [
  ["src/report.ts", "../src/report.ts"],
  ["report-input.json", "../sample.json"],
  [".vscode/tasks.json", "report-tasks.json"],
  [".github/skills/plan-latency-report/SKILL.md", "plan-latency-report.md"],
].map(([name, source]) => [name, readFileSync(new URL(source, import.meta.url))]);

try {
  mkdirSync(root, { mode: 0o700 });
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.error("Folder already exists. Reopen your original trial or choose a new folder.");
  process.exit(1);
}

for (const [name, content] of files) {
  const path = join(root, name);
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  writeFileSync(path, content, { flag: "wx", mode: 0o600 });
}
console.log("Open this folder in VS Code:", root);
console.log("Review the skill and tasks. No worker, queue or MCP connection was created.");
