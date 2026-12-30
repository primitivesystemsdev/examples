// Use exactly the published 1.10.0 worker in a disposable trial, without shadcn.
import { hash } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const digest = "7ae4cfbf7f434285c2d2cdf7aca2186fd0993c122fe31f0f24ed3f08067396d7";
const files = [
  "LICENSE", ".gitignore", "README.md", "app.mjs", "invoices.mjs", "stage.mjs",
  "first-job/job.json", "first-job/client.mjs", "first-job/worker.mjs",
  "first-job/check-job-input.mjs", "first-job/_serve.mjs",
  "stream/.gitignore", "stream/import.mjs", "stream/approval.mjs", "stream/try.mjs",
];

export function prepareRegistryTrial(cwd) {
  if (dirname(cwd) !== import.meta.dirname || !basename(cwd).startsWith(".trial-") ||
      !lstatSync(cwd).isDirectory() || readdirSync(cwd).length) {
    throw Error("Use a new, empty trial directory beside the scripts.");
  }
  const bytes = readFileSync(new URL("./csv-batch-worker.json", import.meta.url));
  if (hash("sha256", bytes) !== digest) {
    throw Error("Expected the unchanged csv-batch-worker.json from registry-v1.10.0.");
  }
  const item = JSON.parse(bytes);
  const contents = new Map(item.files.map(file => [file.target, file.content]));
  if (item.name !== "csv-batch-worker" || item.files.length !== files.length ||
      !files.every(name => typeof contents.get(`~/csv-batch-worker/${name}`) === "string")) {
    throw Error("Incomplete CSV batch worker.");
  }
  const parser = new URL("./node_modules/csv-parse/package.json", import.meta.url);
  if (JSON.parse(readFileSync(parser)).version !== "7.0.3") {
    throw Error("Install csv-parse@7.0.3 beside the scripts.");
  }
  for (const name of ["stream", "first-job"]) mkdirSync(join(cwd, name), { mode: 0o700 });
  for (const name of files) {
    writeFileSync(join(cwd, name), contents.get(`~/csv-batch-worker/${name}`), { flag: "wx", mode: 0o600 });
  }
}
