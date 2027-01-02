// Run from the app root before signing up. Offline, read only, no key needed.
// Keep this file beside hosted.mjs so Node resolves the same SDK for both.
import { ok } from "node:assert/strict";
import { lstatSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";

const sdk = "@primitivesystemsdev/sdk";
// Print only this fixed guidance. Caught errors can contain private paths.
let guidance;

try {
  guidance = "Use Node 24.24+ on 24.x or 26.15.1+ on 26.x.";
  const [major, minor, patch] = process.versions.node.split(".").map(Number);
  ok((major === 24 && minor >= 24) ||
    (major === 26 && (minor > 15 || (minor === 15 && patch >= 1))));

  guidance = "Run node examples/bring-a-job/check-app.mjs. Only standalone hosted.mjs callers use --helper-only.";
  const helperOnly = process.argv[2] === "--helper-only";
  ok(process.argv.length === (helperOnly ? 3 : 2));

  guidance = "Run this check from the app root, beside package.json, using the copy in the app's own examples folder.";
  const root = realpathSync(process.cwd());
  // A link would make Node resolve the SDK from the link's target instead.
  const requireFile = (...parts) => {
    const file = join(root, ...parts);
    ok(realpathSync(file) === file && statSync(file).isFile());
  };
  ok(import.meta.filename === join(root, "examples", "bring-a-job", "check-app.mjs"));
  ok(statSync(join(root, "package.json")).isFile());

  if (!helperOnly) {
    guidance = "Copy report.mjs as a regular file to examples/next-hosted-report/ and check again.";
    requireFile("examples", "next-hosted-report", "report.mjs");
  }
  guidance = "Copy hosted.mjs and check-job-input.mjs as regular files to examples/bring-a-job/ and examples/ respectively.";
  requireFile("examples", "bring-a-job", "hosted.mjs");
  requireFile("examples", "check-job-input.mjs");

  // Refuse a nested copy before resolving or loading any SDK, even at the same version.
  guidance = "An SDK inside the examples folder overrides the app's copy. Check both examples/node_modules and examples/bring-a-job/node_modules. Move only a copied rehearsal install outside the app.";
  for (const folder of [join(root, "examples", "bring-a-job"), join(root, "examples")]) {
    ok(!lstatSync(join(folder, "node_modules", sdk), { throwIfNoEntry: false }));
  }

  // Node also sees unrelated ancestor installs. Only follow a declared app dependency.
  guidance = "Install the SDK in the app with approval. For a workspace install, declare @primitivesystemsdev/sdk in the app’s dependencies.";
  let folder = root;
  while (!statSync(join(folder, "node_modules", sdk), { throwIfNoEntry: false })?.isDirectory()) {
    if (folder === root) {
      const app = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
      ok(typeof app.dependencies?.[sdk] === "string");
    }
    ok(folder !== dirname(folder));
    folder = dirname(folder);
  }
  const installed = realpathSync(join(folder, "node_modules", sdk));

  guidance = "Use SDK @primitivesystemsdev/sdk 0.2.4 or 0.2.5. Version 0.2.3 works only on Node 24.";
  const { name, version } = JSON.parse(readFileSync(join(installed, "package.json"), "utf8"));
  ok(name === sdk && (version === "0.2.5" || version === "0.2.4" || (version === "0.2.3" && major === 24)));

  guidance = "The helper does not resolve the app's SDK. Check the app's SDK install and any custom module settings.";
  const entry = import.meta.resolve(sdk);
  ok(realpathSync(fileURLToPath(entry)).startsWith(installed + sep));

  guidance = "The app's SDK could not provide runs.snapshot. Reinstall a supported version and check again.";
  const { Jobs } = await import(entry);
  const jobs = new Jobs({ baseUrl: "https://primitivesystems.dev" });
  ok(typeof jobs.runs.snapshot === "function");
  console.log("Ready to check receipts with SDK " + version);
} catch {
  console.error(guidance);
  process.exitCode = 1;
}
