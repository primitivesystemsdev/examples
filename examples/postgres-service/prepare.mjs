// Run from the app root against an unchanged PostgreSQL starter.
// No imports from the app. In particular, never load pool.mjs here.
import { constants, copyFileSync, lstatSync, readFileSync } from "node:fs";

const server = "postgres-worker/server";
const source = new URL("service.mjs", import.meta.url);
const target = `${server}/service.mjs`;
const [action, ...extra] = process.argv.slice(2);

function checkFile(path, expected) {
  if (!lstatSync(path, { throwIfNoEntry: false })?.isFile()) {
    throw Error(`Expected a regular file at ${path}.`);
  }
  if (expected && !readFileSync(path).equals(readFileSync(expected))) {
    throw Error(`${path} differs from this example. Review it manually.`);
  }
}

function prepare() {
  if (extra.length || !["--stage", "--check"].includes(action)) {
    throw Error("Use --stage to add the worker or --check to verify the files.");
  }
  for (const dir of ["postgres-worker", server]) {
    if (!lstatSync(dir, { throwIfNoEntry: false })?.isDirectory()) {
      throw Error(`Expected ${dir}/ in the current app.`);
    }
  }
  for (const file of ["input.mjs", "queue.mjs", "report.mts"]) {
    checkFile(`${server}/${file}`, new URL(`../postgres-worker/${file}`, import.meta.url));
  }
  if (action === "--stage" && !lstatSync(target, { throwIfNoEntry: false })) {
    copyFileSync(source, target, constants.COPYFILE_EXCL);
    console.log(`Added ${target}. Supply a dedicated pool.mjs beside it.`);
  }
  checkFile(target, source);
  if (action === "--check") {
    checkFile(`${server}/pool.mjs`);
    console.log("Worker files match. pool.mjs is present and has not been loaded.");
  }
  console.log(`node ${target}`);
}

try {
  prepare();
} catch (error) {
  console.error(error.code ? "Could not check or copy the worker files." : error.message);
  process.exitCode = 1;
}
