import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const action = process.argv[2];
const worker = "@primitivesystemsdev/first-worker";
const use = worker + "#primitive-local-forecast";
const read = "Use node demo.mjs read in the original apps/web.";

async function guideOrSetup() {
  if (action === "setup" && lstatSync("forecast-worker", { throwIfNoEntry: false })) {
    throw new Error("Keep the existing forecast-worker. " + read);
  }
  const app = JSON.parse(readFileSync("package.json", "utf8"));
  const version = app.devDependencies?.[worker];
  if (!version || !app.intent?.skills?.includes(use)) {
    throw new Error("This app must declare First Worker and permit " + use);
  }
  const { listIntentSkills, loadIntentSkill } = await import("@tanstack/intent/core");
  // pnpm links the app's dependency to its store. Compare the actual directories.
  const root = realpathSync(dirname(fileURLToPath(import.meta.resolve(worker + "/package.json"))));
  const installed = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  if (installed.name !== worker || installed.version !== version) {
    throw new Error("Check the First Worker package and exact version declared in apps/web.");
  }
  const samePackage = s => s.packageName === worker && realpathSync(s.packageRoot) === root;
  const listed = listIntentSkills().skills.some(s =>
    s.use === use && s.packageVersion === version && samePackage(s));
  if (!listed) throw new Error("Check the declared version, installed package and intent.skills in apps/web.");
  const guide = loadIntentSkill(use);
  if (!samePackage(guide) || guide.version !== version || guide.conflict) {
    throw new Error("Intent and the app must resolve the same First Worker.");
  }
  if (action === "guide") return process.stdout.write(guide.content);

  // Only generate the files. Skip the CLI's separate demo-1 walkthrough.
  execFileSync(process.execPath, [join(root, "examples/first-worker.mjs"), "--init", "--forecast"],
    { stdio: ["ignore", "ignore", "inherit"] });
  console.log("Created forecast-worker with First Worker %s. Review it before saving route-demo-1.", version);
}

try {
  if (process.cwd() !== import.meta.dirname || process.argv.length !== 3 ||
      !["guide", "setup", "save", "read", "work"].includes(action)) {
    throw new Error("From apps/web run node demo.mjs guide, setup, save, read or work.");
  }
  if (action === "guide" || action === "setup") {
    await guideOrSetup();
  } else {
    process.chdir("forecast-worker");
    if (action === "save") {
      // Reserve one attempt even if we lose the reply. Only GET can confirm it.
      if (readdirSync("first-job").some(name => name.startsWith("requests.sqlite"))) {
        throw new Error("Queue already present. " + read);
      }
      writeFileSync("save-attempt", "route-demo-1\n", { flag: "wx", mode: 0o600 });
    }
    const args = action === "work"
      ? ["first-job/worker.mjs", "work-checked", "route-demo-1", "--timeout-ms", "60000", "--input-file", "sample.json"]
      : ["route-demo.mjs", action];
    execFileSync(process.execPath, args, { stdio: "inherit" });
  }
} catch (error) {
  if (error.code === "ERR_MODULE_NOT_FOUND") {
    console.error("Missing dependency. Check the workspace install before setup. For a saved request, run node demo.mjs read.");
  } else if (error.code === "EEXIST") {
    console.error("A save was already attempted. " + read);
  } else if (!error.status) {
    console.error(error.message);
  }
  process.exitCode = 1;
}
