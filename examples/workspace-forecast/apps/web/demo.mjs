import { execFileSync } from "node:child_process";
import { hash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [action, choice = "route"] = process.argv.slice(2);
const worker = "@primitivesystemsdev/first-worker";
// Match the reviewed guides shipped in First Worker 0.58.0, even after a partial install.
const guides = {
  route: {
    skill: "primitive-local-forecast",
    purpose: "Add a local Fetch route on one disk. GET route-demo-1 with node demo.mjs read.",
    sha256: "5cbad7c6f5fcc9b292d44ffe6c5615eb80774503748d01d00ae3720266299bad",
  },
  compare: {
    skill: "primitive-compare-forecast",
    purpose: "Compare locally before choosing a host. Confirm demo-1 with node demo.mjs read compare.",
    sha256: "143156b1077e6995c03c4de2afa6ef0009f8f2226df0fa304cefe41e85bcfd68",
  },
};
const read = "In the original apps/web use node demo.mjs read for route-demo-1 or node demo.mjs read compare for demo-1.";

async function guideOrSetup() {
  if (action === "setup" && lstatSync("forecast-worker", { throwIfNoEntry: false })) {
    throw new Error("Keep the existing forecast-worker. " + read);
  }
  const app = JSON.parse(readFileSync("package.json", "utf8"));
  const version = "0.58.0";
  const permitted = app.intent?.skills;
  if (app.devDependencies?.[worker] !== version || app.devDependencies?.["@tanstack/intent"] !== "0.5.7" ||
      !Array.isArray(permitted)) {
    throw new Error("Check First Worker 0.58.0, Intent 0.5.7 and intent.skills in apps/web/package.json.");
  }

  // Resolve the actual directories, including npm hoists and pnpm links.
  const root = realpathSync(dirname(fileURLToPath(import.meta.resolve(worker + "/package.json"))));
  const installed = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const core = fileURLToPath(import.meta.resolve("@tanstack/intent/core"));
  const intent = JSON.parse(readFileSync(join(dirname(core), "../package.json"), "utf8"));
  if (installed.name !== worker || installed.version !== version ||
      intent.name !== "@tanstack/intent" || intent.version !== "0.5.7") {
    throw new Error("Check the installed packages against the exact versions in apps/web.");
  }
  const { listIntentSkills, loadIntentSkill } = await import("@tanstack/intent/core");
  const options = { audience: "agent", global: false };
  const { skills, conflicts } = listIntentSkills(options);
  if (conflicts.some(c => c.packageName === worker)) throw new Error("Resolve the conflicting First Worker installs.");
  const samePackage = s => s.packageName === worker && realpathSync(s.packageRoot) === root;
  const names = action === "guides" ? Object.keys(guides) : [choice];
  const available = [];
  for (const name of names) {
    const { skill, purpose, sha256 } = guides[name];
    const use = worker + "#" + skill;
    if (!permitted.includes(use)) continue;
    const listed = skills.some(s => s.use === use && s.packageSource === "local" &&
      s.packageVersion === version && samePackage(s));
    if (!listed) throw new Error("Intent did not list " + use + " for this app.");
    const guide = loadIntentSkill(use, options);
    if (!samePackage(guide) || guide.version !== version || guide.conflict ||
        guide.source !== "local" || guide.skillName !== skill || hash("sha256", guide.content) !== sha256) {
      throw new Error("Check the installed guide against First Worker " + version + ". Stop before setup.");
    }
    if (action === "guide") return process.stdout.write(guide.content);
    available.push(`node demo.mjs guide ${name} — ${skill} — ${purpose}`);
  }
  if (!available.length) throw new Error("Check the permitted guide in apps/web/package.json. Do not substitute another.");
  if (action === "guides") return console.log(available.join("\n"));

  // Only generate the files. Skip the CLI's separate demo-1 walkthrough.
  execFileSync(process.execPath, [join(root, "examples/first-worker.mjs"), "--init", "--forecast"],
    { stdio: ["ignore", "ignore", "inherit"] });
  // The comparison skill uses the same generator without choosing this route.
  writeFileSync("forecast-worker/route-ready", "route-demo-1\n", { flag: "wx", mode: 0o600 });
  console.log("Created forecast-worker with First Worker %s. Review it before saving route-demo-1.", version);
}

function readComparison() {
  const status = JSON.parse(execFileSync(process.execPath,
    ["first-job/worker.mjs", "confirm", "demo-1", "--input-file", "sample.json"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }));
  // The worker can exit zero on conflict. Do not treat that as permission to continue.
  if (status.id !== "demo-1" || !["pending", "succeeded"].includes(status.status)) {
    throw new Error("Stop. Check demo-1 for a conflict with the original input or job.");
  }
  console.log(JSON.stringify(status));
}

function route() {
  if (action === "save") {
    if (!lstatSync("route-ready", { throwIfNoEntry: false })?.isFile() ||
        readFileSync("route-ready", "utf8") !== "route-demo-1\n") {
      throw new Error("This folder was not set up for the route. " + read);
    }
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

try {
  const acceptsChoice = action === "guide" || action === "read";
  if (process.cwd() !== import.meta.dirname || !Object.hasOwn(guides, choice) ||
      process.argv.length > (acceptsChoice ? 4 : 3) ||
      !["guides", "guide", "setup", "save", "read", "work"].includes(action)) {
    throw new Error("From apps/web run node demo.mjs guides. Only guide and read accept route or compare.");
  }
  if (action === "guides" || action === "guide" || action === "setup") {
    await guideOrSetup();
  } else {
    if (!lstatSync("forecast-worker", { throwIfNoEntry: false })?.isDirectory()) {
      throw new Error("Keep the original forecast-worker directory. " + read);
    }
    process.chdir("forecast-worker");
    if (choice === "compare") readComparison();
    else route();
  }
} catch (error) {
  if (error.code === "ERR_MODULE_NOT_FOUND") {
    console.error("Missing dependency. Check the workspace install before setup. " + read);
  } else if (error.code === "EEXIST") {
    console.error("A save was already attempted. " + read);
  } else if (!error.status) {
    console.error(error.message);
  }
  process.exitCode = 1;
}
