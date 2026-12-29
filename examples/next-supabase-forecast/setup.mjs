// Node 24.24+. Read two local checkouts. No network, package manager or SQL.
import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const source = dirname(fileURLToPath(import.meta.url));
const stat = path => lstatSync(path, { throwIfNoEntry: false });

function resolveRoot(path, name) {
  try {
    return realpathSync(path);
  } catch {
    throw new Error("Cannot resolve " + name);
  }
}

// Check every component below the root so a copied source never comes through a symlink.
function readSource(root, relative) {
  const parts = relative.split("/");
  for (let length = 1; length <= parts.length; length++) {
    const path = parts.slice(0, length).join("/");
    const info = stat(join(root, path));
    if (!(length < parts.length ? info?.isDirectory() : info?.isFile()))
      throw new Error("Missing source, unexpected type or symlink " + path);
  }
  return readFileSync(join(root, relative));
}

// Git blob IDs from primitivesystemsdev/typescript-sdk at fc89986f7a673adbba8b2076a2131806273d8d9f
const pins = {
  "LICENSE": "58b36954bb44092b35260d826773ebd8ffc0c284",
  "examples/forecast/jobs/demand.ts": "140efd965006f0914240bcb97d83179aa847926b",
  "examples/forecast/jobs/package.json": "e986b24bbae58b2e6d308a8186e3347e92314fe4",
  "examples/forecast/input.json": "a0d8b3cc9b51874f085ad8eaff9acfbd036f344f",
  "examples/forecast-next.mts": "ead133ba480cb29908aad9f2f87bdb40e39957d3",
  "examples/forecast-proposal.mts": "19dc09fe9be1d6ffd0d98f39db9938d3acc075d7",
  "examples/forecast-status.mts": "82f13d1ede7b28f340c5409a9b71e996c8d0a1d9",
  "examples/forecast-submit.mts": "0d77b52b131d777d06023bcd782aa7196145e296",
  "examples/forecast-store.mts": "c650181ef085af1a3c831de2cdbe5e025a6aee63",
  "examples/forecast-store.sql": "545210da4dd5a5b45f9c412fa004d02ede6a2b78"
};
const template = [
  "lib/primitive-forecast/routes.mts",
  "lib/primitive-forecast/server.ts",
  "app/api/forecasts/route.ts",
  "app/api/forecasts/[id]/approve/route.ts",
  "app/api/forecasts/[id]/route.ts",
  "app/forecasts/page.tsx",
  "app/forecasts/[id]/page.tsx",
  "lib/primitive-forecast/routes.test.mts"
];
let writing = false;

function setup(args) {
  const usage = "Usage: node setup.mjs APP_ROOT TYPESCRIPT_SDK_ROOT [--check]";
  if (args.length === 1 && args[0] === "--help") {
    console.log(usage);
    console.log("Use --check to list files without installing them.");
    return;
  }
  const [appPath, sdkPath, option] = args;
  const check = args.length === 3 && option === "--check";
  if ((args.length !== 2 && !check) || [appPath, sdkPath].some(path => !path || path.startsWith("-")))
    throw new Error(usage);

  const app = resolveRoot(appPath, "APP_ROOT");
  const sdk = resolveRoot(sdkPath, "TYPESCRIPT_SDK_ROOT");
  for (const parent of ["app", "lib", "lib/supabase"]) {
    if (!stat(join(app, parent))?.isDirectory())
      throw new Error("Expected a with-supabase App Router project. Check " + parent);
  }
  if (!stat(join(app, "lib/supabase/server.ts"))?.isFile())
    throw new Error("Expected lib/supabase/server.ts in the app");
  const src = stat(join(app, "src"));
  if (src && (!src.isDirectory() || stat(join(app, "src/app"))))
    throw new Error("Check src. Use a single app/ at the package root.");
  const api = stat(join(app, "app/api"));
  if (api && !api.isDirectory()) throw new Error("Unexpected path or symlink app/api");

  const output = new Map();
  for (const [relative, expected] of Object.entries(pins)) {
    const bytes = readSource(sdk, relative);
    const actual = createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
    if (actual !== expected) throw new Error("Expected pinned SDK bytes for " + relative);
    output.set("lib/primitive-forecast/sdk/" + relative.replace(/^examples\//, ""), bytes);
  }
  for (const relative of template) {
    const file = relative.replace("/[id]/", "/by-id/");
    output.set(relative, readSource(source, "overlay/" + file));
  }

  for (const root of ["app/forecasts", "app/api/forecasts", "lib/primitive-forecast"]) {
    if (stat(join(app, root))) throw new Error("Refusing to overwrite " + root);
  }

  if (check) {
    for (const relative of [...output.keys()].sort()) console.log(relative);
    console.log("Check passed. Setup would add", output.size, "files. No files were written.");
    return;
  }

  writing = true;
  for (const [relative, bytes] of output) {
    const destination = join(app, relative);
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, bytes, { flag: "wx" });
  }
  console.log("Added", output.size, "files under app/forecasts, app/api/forecasts and lib/primitive-forecast.");
}

try {
  setup(process.argv.slice(2));
} catch (error) {
  // Filesystem errors and stack traces can contain absolute paths.
  console.error(error.code ? "Filesystem error " + error.code : error.message);
  console.error(writing ? "Setup stopped while writing. Some files may have been added." : "No files were written.");
  process.exitCode = 1;
}
