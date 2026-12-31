// Run from the private example after npm ci. Requires Info-ZIP and hard links.
import { hash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { dirname } from "node:path";
import { linkSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const output = "deploy.zip";
if (lstatSync(output, { throwIfNoEntry: false })) throw Error("deploy.zip already exists");
const sha = bytes => hash("sha256", bytes, "hex");
function read(path) {
  if (!lstatSync(path).isFile()) throw Error("Expected a regular file: " + path);
  return readFileSync(path);
}
const pkg = read("package.json");
if (sha(pkg) !== "ab01dc49253e42af84abcb27d4cb8de9607107487e5cf89e2bc560af3031a67c" ||
    sha(read("package-lock.json")) !== "98a71bbeae75482e1b4d6a9521cd7cac39a2cbae682422af2f187478491ff3b8") {
  throw Error("Use the original extracted trial and its lockfile.");
}

const temp = mkdtempSync(".lambda-");
const root = temp + "/function";
try {
  // The outer directory remains private. Lambda must be able to read the contents.
  process.umask(0o022);
  function put(path, bytes) {
    mkdirSync(dirname(root + "/" + path), { recursive: true, mode: 0o755 });
    writeFileSync(root + "/" + path, bytes, { flag: "wx", mode: 0o644 });
  }
  put("index.mjs", "export { handler } from './examples/lambda-forecast/entry.mjs';\n");
  put("package.json", pkg);
  for (const dir of ["examples", "examples/lambda-forecast", "examples/netlify-forecast", "examples/netlify-forecast/jobs"]) {
    if (!lstatSync(dir).isDirectory()) throw Error("Expected a directory: " + dir);
  }
  for (const file of ["entry", "handler", "approval", "store"]) {
    const path = "examples/lambda-forecast/" + file + ".mjs";
    put(path, read(path));
  }
  for (const path of ["examples/netlify-forecast/forecast.mjs", "examples/netlify-forecast/jobs/stock-year.ts"]) {
    put(path, read(path));
  }

  // This lock has production dependencies only. Hash the copied bytes and paths,
  // ignoring timestamps, file modes and npm's machine-generated hidden lock.
  const lines = [];
  function collect(path) {
    if (lstatSync(path).isDirectory()) {
      for (const name of readdirSync(path)) collect(path + "/" + name);
    } else {
      const bytes = read(path);
      if (path === "node_modules/.package-lock.json") return;
      lines.push(sha(bytes) + "  " + path + "\n");
      put(path, bytes);
    }
  }
  collect("node_modules");
  if (sha(lines.sort().join("")) !== "a228c7dd2c82965fc3e1bc41912da479e9a2da5ef77693d714383f34ac74077e") {
    throw Error("Unexpected dependency tree. Check the extracted trial and clean npm ci install.");
  }
  process.umask(0o077);
  execFileSync("zip", ["-q", "-X", "-r", "../deploy.zip", "."], {
    cwd: root, env: { PATH: process.env.PATH, COPYFILE_DISABLE: "1" },
  });
  linkSync(temp + "/deploy.zip", output);
  console.log("Created deploy.zip for index.handler");
} finally {
  rmSync(temp, { recursive: true, force: true });
}
