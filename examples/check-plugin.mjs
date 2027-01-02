import assert from "node:assert/strict";
import { hash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { relative as relativePath, sep } from "node:path";
import { fileURLToPath } from "node:url";

const repo = new URL("../", import.meta.url);
const root = new URL("plugins/primitive-systems/", repo);
const load = async (base, file) => JSON.parse(await readFile(new URL(file, base), "utf8"));
const cfg = await load(root, "plugin.json");
const cc = await load(root, ".claude-plugin/plugin.json");
const c = await load(repo, ".claude-plugin/marketplace.json");
const o = await load(repo, ".agents/plugins/marketplace.json");
assert.equal(cfg.name, "primitive-systems");
assert.equal(c.name, "primitive-tools");
assert.equal(o.name, c.name);
assert.equal(o.plugins.length, 2);
assert.equal(c.plugins.length, 4);
const worker = c.plugins[1];
const workerSkills = [
  "first-node-csv-worker", "first-fastapi-worker", "first-django-worker",
  "approved-job-receipt", "first-pydantic-ai-worker", "first-postgres-worker",
  "first-typescript-worker", "first-python-worker", "first-javascript-worker",
];
assert.deepEqual(worker, {
  name: "first-worker",
  source: "./skills",
  description: worker.description,
  skills: workerSkills.map(name => "./" + name),
  license: "MIT",
});
assert.match(worker.description, /Python.*TypeScript.*JavaScript.*CSV.*PostgreSQL.*FastAPI.*Django.*AI SDK.*Pydantic AI/);
for (const plugin of [cc, o.plugins[0], c.plugins[0]]) assert.equal(plugin.name, cfg.name);
for (const item of [cc, c.plugins[0]]) {
  assert.equal(item.version, cfg.version);
  assert.equal(item.description, cfg.description);
}
for (const source of [c.plugins[0].source, o.plugins[0].source.path]) {
  assert.equal(new URL(source + "/", repo).href, root.href);
}
assert.equal(o.plugins[0].policy.installation, "AVAILABLE");
// Copilot reads .github/plugin before .claude-plugin. Keep existing installs working.
const github = await load(repo, ".github/plugin/marketplace.json");
assert.equal(github.name, c.name);
assert.equal(github.owner.name, c.owner.name);
assert.equal(github.plugins.length, 3);
assert.deepEqual(github.plugins[0], c.plugins[0]);
const diagnostic = github.plugins[1];
assert.equal(diagnostic.name, "worker-delay");
assert.equal(diagnostic.version, "0.1.4");
assert.match(diagnostic.description, /delayed starts/);
assert.equal(diagnostic.repository, "https://github.com/primitivesystemsdev/worker-delay");
assert.deepEqual(diagnostic.source, {
  source: "github",
  repo: "primitivesystemsdev/worker-delay",
  ref: "v" + diagnostic.version,
  sha: "673cf3e1ca5ce6bfbb5510050a71fea7063f05bf",
});
const readme = await readFile(new URL("README.md", repo), "utf8");
const release = "https://github.com/primitivesystemsdev/examples/releases/tag/plugin-v" + cfg.version;
assert.ok(readme.includes("](" + release + ")"), "README.md: review the plugin ZIP link for " + cfg.version);
const guide = await readFile(new URL("docs/plugins.md", repo), "utf8");
// First Worker is a single local skill. It must not activate the docs plugin or any tools.
const first = new URL("examples/first-worker-plugin/", repo);
const firstCfg = await load(first, "plugin.json");
assert.deepEqual(o.plugins[1], {
  name: "first-worker",
  source: { source: "local", path: "./examples/first-worker-plugin" },
  policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" },
  category: "Developer Tools",
});
assert.equal(firstCfg.name, o.plugins[1].name);
assert.deepEqual(github.plugins[2], {
  name: firstCfg.name,
  source: o.plugins[1].source.path,
  description: firstCfg.description,
  version: firstCfg.version,
});
// Keep Claude's existing /first-worker commands. Give the shared skill its own namespace.
const quickstart = c.plugins[2];
assert.deepEqual(quickstart, { ...github.plugins[2], name: "worker-quickstart" });
assert.ok(guide.includes(quickstart.name + "@" + c.name + "` version `" + quickstart.version + "`"));
assert.ok(guide.includes("claude plugin install --scope local " + quickstart.name + "@" + c.name));
assert.ok(guide.includes("/" + quickstart.name + ":add-background-job"));
assert.ok(guide.includes("copilot plugin install " + firstCfg.name + "@" + github.name));
assert.equal(firstCfg.version, "1.1.0");
// Only the Claude marketplace points to the desktop bundle. Keep the other clients independent.
const plannerRoot = new URL("plugins/worker-planner/", repo);
const planner = await load(plannerRoot, ".claude-plugin/plugin.json");
const plannerSource = new URL("examples/worker-planner/", repo);
const registryBytes = await readFile(new URL("server.json", plannerSource));
const registry = JSON.parse(registryBytes);
assert.equal(registry.name, "io.github.primitivesystemsdev/worker-planner");
assert.equal(registry.version, "1.13.0");
assert.equal(registry.remotes, undefined);
assert.equal(registry.packages.length, 2);
assert.deepEqual(registry.packages[0], {
  registryType: "npm",
  identifier: "@primitivesystemsdev/first-worker",
  version: "0.101.0",
  transport: { type: "stdio" },
  packageArguments: [{ type: "positional", value: "--mcp" }],
});
const plannerDownload = version =>
  `https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v${version}/primitive-worker-planner-${version}.mcpb`;
assert.deepEqual(registry.packages[1], {
  registryType: "mcpb",
  identifier: plannerDownload(registry.version),
  fileSha256: "e107163867e697029b4f8b93e7af8673cc0ce6cb1cde8766ae4c25b86b7f9dfc",
  transport: { type: "stdio" },
});
// Keep the older manual setup and JetBrains download checks pinned separately.
const bundleVersion = "1.3.1";
const bundle = {
  identifier: plannerDownload(bundleVersion),
  fileSha256: "ca12b1036fdce684508ac03591babd10d9f851acc74055618b71bc3bdb99f8b1",
};
const plannerVersion = "1.13.0";
const pluginSha = "e107163867e697029b4f8b93e7af8673cc0ce6cb1cde8766ae4c25b86b7f9dfc";
assert.deepEqual(planner, {
  name: "worker-planner",
  version: plannerVersion,
  description: planner.description,
  author: { name: "Primitive Systems", url: "https://primitivesystems.dev" },
  homepage: registry.websiteUrl,
  repository: registry.repository.url,
  license: "MIT",
  network: { hosts: ["github.com", "release-assets.githubusercontent.com"] },
  mcpServers: plannerDownload(plannerVersion),
});
assert.deepEqual(c.plugins[3], {
  name: planner.name,
  source: "./plugins/worker-planner",
  description: planner.description,
  version: planner.version,
});
assert.deepEqual((await readdir(plannerRoot, { recursive: true })).map(path => path.split(sep).join("/")).sort(),
  [".claude-plugin", ".claude-plugin/icon.png", ".claude-plugin/plugin.json", "LICENSE", "README.md"]);
assert.deepEqual(await readFile(new URL(".claude-plugin/icon.png", plannerRoot)),
  await readFile(new URL(".claude-plugin/icon.png", root)));
assert.deepEqual(await readFile(new URL("LICENSE", plannerRoot)), await readFile(new URL("LICENSE", repo)));
const plannerGuide = await readFile(new URL("README.md", plannerRoot), "utf8");
assert.ok(plannerGuide.includes("claude plugin install --scope local " + planner.name + "@" + c.name));
assert.ok(plannerGuide.includes("claude mcp list"));
assert.ok(plannerGuide.includes("plugin:" + planner.name + ":primitive-worker-planner"));
assert.ok(plannerGuide.includes("compare_worker_counts"));
assert.ok(plannerGuide.includes("choose_worker_placement"));
assert.ok(plannerGuide.includes("includeExample"));
const plannerManifest = await load(plannerSource, "manifest.json");
// Source builds can advance before the Claude plugin and registry bundle.
const sourceVersion = "1.13.0";
assert.equal(plannerManifest.version, sourceVersion);
assert.equal((await load(plannerSource, "package.json")).version, sourceVersion);
const plannerLock = await load(plannerSource, "package-lock.json");
assert.equal(plannerLock.version, sourceVersion);
assert.equal(plannerLock.packages[""].version, sourceVersion);
assert.deepEqual(plannerManifest.tools.map(tool => tool.name), ["compare_worker_counts", "choose_worker_placement"]);
assert.ok(plannerGuide.includes("**unsigned**"));
assert.ok(plannerGuide.includes(planner.mcpServers));
// Existing installs keep their pins. A new install uses the reviewed registry bundle.
assert.equal(planner.mcpServers, registry.packages[1].identifier);
assert.equal(pluginSha, registry.packages[1].fileSha256);
assert.ok(plannerGuide.includes(pluginSha));
assert.ok(plannerGuide.includes(`**installed** version \`${planner.version}\``));
const monthlyPrompt = plannerGuide.match(/^\{.*"exampleFor":"nextjs_monthly".*\}$/m);
assert.ok(monthlyPrompt);
assert.deepEqual(JSON.parse(monthlyPrompt[0]), {
  mayRunInRequest: false, existingQueueMeetsDeadline: false, mayRunInBrowser: false,
  sharedPrivateDisk: false, calculation: "other", jobSize: "unknown", data: "sensitive",
  exampleFor: "nextjs_monthly",
});
const sveltePrompt = plannerGuide.match(/^\{.*"exampleFor":"sveltekit_latency".*\}$/m);
assert.ok(sveltePrompt);
assert.deepEqual(JSON.parse(sveltePrompt[0]), {
  mayRunInRequest: false, existingQueueMeetsDeadline: false, mayRunInBrowser: false,
  sharedPrivateDisk: false, calculation: "standalone_typescript", jobSize: "small",
  data: "non_sensitive", exampleFor: "sveltekit_latency",
});
const fastifyPrompt = plannerGuide.match(/^\{.*"exampleFor":"fastify_approved".*\}$/m);
assert.ok(fastifyPrompt);
assert.deepEqual(JSON.parse(fastifyPrompt[0]), {
  mayRunInRequest: false, existingQueueMeetsDeadline: false, mayRunInBrowser: false,
  sharedPrivateDisk: true, calculation: "standalone_typescript", jobSize: "small",
  data: "non_sensitive", exampleFor: "fastify_approved",
});
assert.ok(plannerGuide.includes("](https://github.com/primitivesystemsdev/examples/releases/tag/approved-build-ee2c25ce)"));
const billsPrompt = plannerGuide.match(/^\{.*"exampleFor":"postgres_bills".*\}$/m);
assert.ok(billsPrompt);
assert.deepEqual(JSON.parse(billsPrompt[0]), {
  mayRunInRequest: false, existingQueueMeetsDeadline: false, mayRunInBrowser: false,
  sharedPrivateDisk: false, calculation: "other", jobSize: "small",
  data: "non_sensitive", exampleFor: "postgres_bills",
});
assert.ok(plannerGuide.includes("](https://github.com/primitivesystemsdev/examples/releases/tag/saved-bills-8430bb14)"));
for (const [exampleFor, sharedPrivateDisk, jobSize, data, calculation = "other"] of [
  ["typescript_function", false, "small", "non_sensitive", "standalone_typescript"],
  ["python_function", true, "small", "non_sensitive"],
  ["lambda_forecast", false, "small", "non_sensitive", "standalone_typescript"],
  ["fastapi_csv", false, "large", "sensitive"],
  ["nicegui_invoice", true, "small", "non_sensitive"],
]) {
  const prompts = plannerGuide.split("\n").filter(line => line.startsWith("{") &&
    line.includes(`"exampleFor":"${exampleFor}"`));
  assert.equal(prompts.length, 1, exampleFor);
  assert.deepEqual(JSON.parse(prompts[0]), {
    mayRunInRequest: false, existingQueueMeetsDeadline: false, mayRunInBrowser: false,
    sharedPrivateDisk, calculation, jobSize, data, exampleFor,
  });
}
const filename = bundle.identifier.split("/").at(-1);
const plannerSetup = await readFile(new URL("README.md", plannerSource), "utf8");
// Both download guides use the tagged helper. Check the checkout helper separately.
// https://github.com/primitivesystemsdev/examples/blob/0d83501aa1efb54b003da192a4af6bd976ea7340/examples/worker-planner/connect.mjs
const publishedHelperSha = "1897d5eb6677baa826e7a87b46d982a89581b1f1f1348025b68bf984d931b994";
assert.equal(hash("sha256", await readFile(new URL("connect.mjs", plannerSource))),
  "e8e37adc7289d59fbbef027c7b26d5c34e148e7f204fe4c5462edd41a7156b02", "Review the source build helper for Worker Planner " + sourceVersion);
assert.ok(plannerSetup.includes(bundle.identifier));
assert.ok(plannerSetup.includes(`shasum -a 256 ${filename}\n# ${bundle.fileSha256}`));
assert.ok(plannerSetup.includes(`https://raw.githubusercontent.com/primitivesystemsdev/examples/worker-planner-v${bundleVersion}/examples/worker-planner/connect.mjs`));
for (const setup of [plannerSetup, await readFile(new URL("docs/jetbrains-worker.md", repo), "utf8")]) {
  assert.ok(setup.includes(`${bundle.fileSha256}  ${filename}`));
  assert.ok(setup.includes(`${publishedHelperSha}  connect.mjs`));
}
// Keep the previous download and the current registry instructions independently verifiable.
for (const [version, archive, helper] of [
  ["1.7.0", "d01d6487aaf8f7f4f753f24f76040ec1bc7e78382810c65f00c448a462a055e8", "5d3576c95f0cdffdc671cfcebaf232f6c7a67557a40ed89aa22d1c76b64f456d"],
  ["1.8.0", "1e925e621553356ba001aefc6516507d483f1a46cdb396367b6e352829e07e3e", "ed9cdaf0d1e61fed6c746dfb882bc2b0c9fc0e60bd38b1f1d4bb118c2d1c3831"],
  ["1.8.1", "6fe02af73ebd099fd9789db487246bb8782cf79af4d8b3615e5818d1552fda47", "b9e3d49920cb590396e2cf371ac1fb28f7c3c82e2e37f8a842036b9d1e4ad6be"],
  ["1.9.0", "3e460590f8822ef783700996c46ee88d8f60cee8265429386fe51a27e56417eb", "54d8ad025f5f2bf6c38de45b3ab015bee24f436167df39b70cc40369c3c41483"],
  ["1.10.0", "9c94f95904a8a81a3e8933a8b8b50dc2f0df949a61c98b26fc804e3c25da728d", "5e8522287480fa353ec50203b1e591635073383e6d92672f2b14f62dff096123"],
  ["1.10.1", "668c972b5c5f5a7da3712c0f51630e65251ab5df2eb8098dce4dbf4b86643de5", "4739b5b51dc0f1d817db6a1677cec3afc3f7ae63c5543f97c06ac5e2e51eeca5"],
  ["1.11.0", "f8c052a836e9b80a895592d24bc50513467696ce4b246d8f71a9bbe19d4466ef", "a27adfa77c508be957d1402b8e4c7642da253aa7f1cbc70465b1a09de02de0df"],
  ["1.11.1", "22d063b6346221de1c550b17c35aa5e925faf8e5468ba3d8ef87303cdf6bd518", "4a40835526bde971ae3269399493a5d5312417f9ff08c4f39092d896139e99fe"],
  ["1.11.2", "811be92dfc498d42a878b1666160ce1716699ec9a1d61f60581d5c9f20639b3f", "88d5d3d9cc42de28526cecd5d8f3ed8b96bb6277d775c9732692dd88b8e181c5"],
  ["1.12.0", "4bc29fc8667fe74a5c52a134090cc4f70dbf68889d264365155a0554128c667a", "ebea60b5dcc3cdec723af2f8458a31b6417136298cbdd05d4502b9db1bf25c48"],
  [registry.version, registry.packages[1].fileSha256, "e8e37adc7289d59fbbef027c7b26d5c34e148e7f204fe4c5462edd41a7156b02"],
]) {
  const title = `## Connect Worker Planner ${version}`;
  const parts = plannerSetup.split(`\n${title}\n`);
  assert.equal(parts.length, 2, `Worker Planner README needs one "${title}" section`);
  const setup = parts[1].split("\n## ")[0];
  for (const pin of [
    `https://raw.githubusercontent.com/primitivesystemsdev/examples/worker-planner-v${version}/examples/worker-planner/connect.mjs`,
    plannerDownload(version),
    `${helper}  connect.mjs`,
    `${archive}  primitive-worker-planner-${version}.mcpb`,
  ]) assert.ok(setup.includes(pin), `${title} is missing ${pin}`);
}
const functionPrompts = plannerSetup.split("\n").filter(line =>
  line.startsWith("{") && line.includes('"exampleFor":"typescript_function"'));
assert.equal(functionPrompts.length, 1);
assert.deepEqual(JSON.parse(functionPrompts[0]), {
  mayRunInRequest: false, existingQueueMeetsDeadline: false, mayRunInBrowser: false,
  sharedPrivateDisk: false, calculation: "standalone_typescript",
  jobSize: "small", data: "non_sensitive", exampleFor: "typescript_function",
});
for (const source of [plannerSetup, plannerGuide]) {
  const setupPrompts = source.split("\n").filter(line =>
    line.startsWith("{") && line.includes('"exampleFor":"typescript_setup"'));
  assert.equal(setupPrompts.length, 1);
  assert.deepEqual(JSON.parse(setupPrompts[0]), {
    mayRunInRequest: false, existingQueueMeetsDeadline: false, mayRunInBrowser: false,
    sharedPrivateDisk: true, calculation: "standalone_typescript",
    jobSize: "small", data: "non_sensitive", exampleFor: "typescript_setup",
  });
}

const calculationPrompts = plannerSetup.split("\n").filter(line =>
  line.startsWith("{") && line.includes('"exampleFor":"python_function"'));
assert.equal(calculationPrompts.length, 1);
assert.deepEqual(JSON.parse(calculationPrompts[0]), {
  mayRunInRequest: false, existingQueueMeetsDeadline: false, mayRunInBrowser: false,
  sharedPrivateDisk: true, calculation: "other",
  jobSize: "small", data: "non_sensitive", exampleFor: "python_function",
});
const manualAnchor = "#connect-worker-planner-" + registry.version.replaceAll(".", "");
// A catalog version alone cannot identify the server a client will run.
const plannerCommit = plannerGuide.match(/\[server source\]\(https:\/\/github\.com\/primitivesystemsdev\/examples\/blob\/([a-f0-9]{40})\/examples\/worker-planner\/server\.mjs\)/);
assert.ok(plannerCommit);
const plannerFiles = "https://github.com/primitivesystemsdev/examples/blob/" + plannerCommit[1] + "/";
const currentSetup = plannerSetup.split("\n## Connect Worker Planner " + registry.version + "\n")[1].split("\n## ")[0];
assert.ok(currentSetup.includes(plannerFiles + "examples/worker-planner/server.mjs"));
const pythonSetup = plannerSetup.split("\n## Try a Python worker from source\n")[1].split("\n## ")[0];
assert.ok(pythonSetup.includes(`[Worker Planner ${registry.version} bundle](${manualAnchor})`));
assert.ok(pythonSetup.includes(`[First Worker ${registry.packages[0].version} over npm](../../docs/mcp-clients.md#plan-a-python-worker-with-npm)`));
const emacsSetup = await readFile(new URL("docs/worker-in-emacs.md", repo), "utf8");
assert.ok(plannerGuide.includes(`[manual setup](https://github.com/primitivesystemsdev/examples/blob/main/examples/worker-planner/README.md${manualAnchor})`));
assert.ok(emacsSetup.includes(`Worker Planner ${registry.version}](../examples/worker-planner/README.md${manualAnchor})`));
const publishPlanner = await readFile(new URL(".github/workflows/publish-worker-planner.yml", repo), "utf8");
assert.ok(publishPlanner.includes(`.version == "${registry.version}"`));
assert.ok(publishPlanner.includes(`${hash("sha256", registryBytes)}  server.json`));
const [plannerNpm, plannerDesktop] = registry.packages;
assert.ok(publishPlanner.includes(`.version == "${plannerNpm.version}"`));
assert.ok(publishPlanner.includes(`/@primitivesystemsdev%2ffirst-worker/${plannerNpm.version}" npm.json`));
assert.ok(publishPlanner.includes(`/first-worker-${plannerNpm.version}.tgz"`));
assert.ok(publishPlanner.includes(`.identifier == "${plannerDesktop.identifier}"`));
assert.ok(publishPlanner.includes(`.fileSha256 == "${plannerDesktop.fileSha256}"`));
assert.match(publishPlanner, /\.dist\.integrity == "sha512-[A-Za-z0-9+/]{86}=="/);
assert.match(publishPlanner, /[0-9a-f]{64}  worker\.tgz/);

assert.deepEqual(Object.keys(firstCfg).sort(), [
  "$schema", "author", "description", "extensions", "homepage", "keywords", "license", "name", "repository", "version",
]);
assert.equal(firstCfg.license, "MIT");
assert.deepEqual(Object.keys(firstCfg.extensions), ["com.openai"]);
assert.deepEqual(Object.keys(firstCfg.extensions["com.openai"]), ["interface"]);
assert.equal(firstCfg.extensions["com.openai"].interface.displayName, "First Worker");
const firstSkill = "skills/add-background-job/SKILL.md";
const firstFiles = (await readdir(first, { recursive: true, withFileTypes: true })).map(entry => {
  assert.ok(entry.isDirectory() || entry.isFile());
  return relativePath(fileURLToPath(first), entry.parentPath + sep + entry.name).split(sep).join("/");
});
// Droid uses the Claude marketplace entry but reads its own plugin metadata.
assert.deepEqual(await load(first, ".factory-plugin/plugin.json"), {
  name: quickstart.name,
  version: quickstart.version,
});
assert.deepEqual(firstFiles.sort(), [
  ".factory-plugin", ".factory-plugin/plugin.json", "LICENSE", "plugin.json",
  "skills", "skills/add-background-job", firstSkill,
]);
assert.deepEqual(await readFile(new URL("LICENSE", first)), await readFile(new URL("LICENSE", repo)));
const installedGuide = await readFile(new URL(firstSkill, first), "utf8");
const openCodeInstall = guide.split("## Add a first worker in OpenCode V2\n")[1].split("\n## ")[0];
const sourceRevision = openCodeInstall.match(/\n  rev=([a-f0-9]{40}) &&\n/)[1];
const sourcePath = "examples/first-worker-plugin/" + firstSkill;
assert.ok(openCodeInstall.includes("/blob/" + sourceRevision + "/" + sourcePath));
assert.equal(firstCfg.homepage,
  "https://github.com/primitivesystemsdev/examples/blob/" + sourceRevision + "/" + sourcePath + "#use-a-function-from-the-app");
assert.ok(installedGuide.includes("\n## Try a restart in Node\n"));
assert.doesNotMatch(installedGuide, /github\.com\/primitivesystemsdev\/examples\/(?:blob|tree)\/(?:main|master)\//);
assert.ok(openCodeInstall.includes("https://raw.githubusercontent.com/primitivesystemsdev/examples/$rev/" + sourcePath));
assert.ok(openCodeInstall.includes(hash("sha256", installedGuide) + " | shasum -a 256 -c -"),
  "The OpenCode install must verify the same skill that ships with the plugin");
assert.match(installedGuide, /^---\nname: add-background-job\ndescription: [^\n]+\n---\n/);
assert.doesNotMatch(installedGuide, /!\x60|\$\d/);
// Keep the older one-file recipes available to readers with saved requests.
const skillGuide = await readFile(new URL("examples/fixtures/add-background-job-1.0.26.txt", repo), "utf8");
assert.equal(hash("sha256", skillGuide), "bf8bb732a35fdc49f60ec2da48f649cd638410ef520445e51501b759e295165b");
const titles = text => text.match(/^#+ .+$/gm).sort();
assert.deepEqual(titles(installedGuide), titles(skillGuide), "Keep existing deep links");
assert.ok(Buffer.byteLength(installedGuide) <= 16384);
const invoiceCli = "0.98.0";
const setupPrefix = "npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@" + invoiceCli;
const skillCommands = [...installedGuide.matchAll(/`{3}sh\n([\s\S]*?)\n`{3}/g)].map(m => m[1]);
assert.deepEqual(skillCommands, [
  setupPrefix + " --init --from './src/report.mts#buildReport'",
  "node first-job/worker.mjs check-module",
  "node first-job/worker.mjs request demo-1 < sample.json",
  "node first-job/worker.mjs confirm demo-1 < sample.json",
  "node first-job/worker.mjs work-checked demo-1 --timeout-ms 120000 < sample.json",
  "node first-job/worker.mjs result-checked demo-1 < sample.json",
  setupPrefix.replace("npx ", "npx --offline ") + " --help app",
  setupPrefix + " --local-sample",
]);
assert.match(installedGuide, /Stop on `conflict` even at exit 0/);
assert.match(installedGuide, /requestJobChecked\(id, bytes\)[\s\S]*readJobChecked\(id, bytes\)/);
assert.match(installedGuide, /Already tried\? Use only step 3/);
assert.ok(installedGuide.includes("POST the original JSON only to `/invoices/requests/confirm`"));
assert.ok(installedGuide.includes("REVIEW_BEFORE_SETUP"));
assert.ok(installedGuide.includes("node route-demo.mjs read"));
assert.ok(installedGuide.includes("gh first-worker demo --wait"));
assert.ok(installedGuide.includes("Never relaunch."));
for (const section of ["Try a first worker in Codex", "Add a first worker in OpenCode V2", "Build a worker in Claude Code"]) {
  const instructions = guide.split("\n## " + section + "\n")[1].split("\n## ")[0];
  assert.ok(instructions.includes("first-worker " + invoiceCli + "."), section);
}

// Regression checks for the pinned 1.0.26 walkthroughs linked from the shorter skill.
assert.ok(skillGuide.includes("confirm report-1 < sample.json"));
assert.ok(skillGuide.includes("POST /invoices/requests/confirm"));
assert.ok(skillGuide.includes("route.d.mts"));
// A serverless app can still use a separate worker on the same Postgres primary.
const firstChoices = skillGuide.split("**Adding your first worker?**")[1].split("For an app, check")[0];
assert.match(firstChoices, /#use-existing-postgresql[\s\S]*#start-without-a-persistent-disk/);
const pgInstructions = skillGuide.split("## Use existing PostgreSQL\n")[1].split("## FastAPI or Django")[0];
const [pgRecovery, pgExamples] = pgInstructions.split("### Run your own PostgreSQL query\n");
const querySetup = pgExamples.split("### Generate one worker\n")[0];
assert.match(pgRecovery, /#check-a-worker-after-an-interrupted-deploy[\s\S]+approved copy[\s\S]+confirm\(pool,/);
assert.ok(pgRecovery.includes("confirm(pool, { owner, id, input })"));
assert.ok(pgRecovery.includes("node postgres-worker/server/demo.mjs confirm due-1 alice < sample.json"));
assert.match(pgRecovery, /checkBills\(id\).+Never click Start to recover/);
assert.match(querySetup, /Check the original[\s\S]*overdue-bills[\s\S]*SHA-256 `[a-f0-9]{64}`/);
assert.match(querySetup, /bind `job.owner`[\s\S]+--report[\s\S]+server\/report\.mjs[\s\S]+server\/job\.json[\s\S]+stop/);
assert.ok(guide.includes("SKILL.md#run-your-own-postgresql-query"));
assert.ok(pgRecovery.includes("node examples/drizzle-report/trial.mts check"));
assert.ok(pgInstructions.includes("bigint[]"));
assert.ok(pgRecovery.includes("node demo.mjs confirm"));
assert.ok(pgRecovery.includes("POST /reports/requests/confirm"));
assert.ok(pgRecovery.includes("orderReport(id, month).confirm()"));
assert.match(pgRecovery, /ownerKey.+omit `demoStartFor`/);
assert.match(pgRecovery, /Check report.+next-november.+Check.+november.+viewKey/);
assert.match(pgRecovery, /Never resubmit or switch paths/);
assert.ok(pgRecovery.includes("POST /api/reports/requests/confirm"));
assert.doesNotMatch(pgRecovery, /--init|npx |service\.mjs|saveOnce|POST \/(?:api\/)?reports(?!\/requests\/confirm\b)\b|node demo\.mjs (?:save|submit|work)\b/);
const setup = pgInstructions.split("### Generate one worker\n")[1].split("### Standalone PostgreSQL trial")[0];
assert.match(setup, /create-t3-app.+src\/app\/.+t3-postgres\/README\.md.+instead of the table/);
const npmPin = "first-worker@0.92.1";
const npmWorker = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/" + npmPin;
const pgCommand = npmWorker + " --init --postgres";
const installers = [...setup.matchAll(/^\| (\[[^\]]+\]|Standalone).*? \| `([^`]+)` \|$/gm)];
assert.deepEqual(installers.map(m => [m[1], m[2]]), [
  ["[Next.js 16 App Router]", pgCommand + " --nextjs"],
  ["[TanStack Start]", pgCommand + " --tanstack"],
  ["Standalone", pgCommand],
]);
assert.deepEqual([...pgInstructions.matchAll(/`((?:npx |gh first-worker postgres)[^`]*)`/g)].map(m => m[1]),
  [
    pgCommand + " --report './bills.mts#buildReport'",
    "gh first-worker postgres",
    ...installers.map(m => m[2]),
  ]);
// Explain the route folder substitution before the only setup command.
const [beforeReportSetup, afterReportSetup] = querySetup.split(pgCommand + " --report './bills.mts#buildReport'");
assert.ok(beforeReportSetup.includes(
  "replace only `'./bills.mts#buildReport'` with the quoted literal path, such as `'./app/(finance)/reports/[id]/bills.mts#buildReport'`"));
assert.ok(beforeReportSetup.includes("Run the edited command once in place of the sample."));
assert.match(afterReportSetup, /without loading it[\s\S]+With permission, run `node postgres-worker\/server\/report\.mjs`[\s\S]+mismatch here or at pickup, stop/);
assert.equal(querySetup.split("--init").length, 2);
for (const step of [
  "node --test postgres-worker/server/route.test.mjs", "src/lib/report-access.server.ts",
  "`route.ts.template` to `src/routes/reports.$.ts`", "`client.ts.template` to `src/lib/order-report.ts`",
  "`lib/report-access.ts`", "`route.ts.template` to `app/reports/[[...path]]/route.ts`",
  "`client.ts.template` to `lib/order-report.ts`", "`NovemberReport.tsx.template` to `app/NovemberReport.tsx`",
  "`app/api/reports/[[...path]]/route.ts`", "`src/routes/api.reports.$.ts`",
  "postgres-worker/server/SERVICE.md", "`pool.mjs`", "`node postgres-worker/server/service.mjs --once`",
  "postgres-worker/server/route.md", "`reportPath`", "`handleReportRequest`",
  "`authorizedReportOwner`", "`reportOrigin`", "`pool`",
]) assert.ok(setup.includes(step), step);
assert.doesNotMatch(pgInstructions, /`{3}sh|saveOnce|POST \/(?:api\/)?reports(?!\/requests\/confirm\b)\b/);
assert.doesNotMatch(setup, /POST \/(?:api\/)?reports|node demo\.mjs/);
const fastapi = skillGuide.split("## FastAPI or Django")[1];
const existingReport = fastapi.split("For a new report")[0];
assert.ok(existingReport.includes("GET /api/v1/reports/march"));
assert.ok(existingReport.includes("GET /api/reports/march"));
assert.doesNotMatch(existingReport, /POST |--init/);
assert.ok(fastapi.includes("/releases/tag/fastapi-template-reports-691756d6"));
assert.ok(fastapi.includes("efa8093893b24998c40e616f5378baa9cd68d4a13e97f493a14586804a6d2f32"));
assert.ok(fastapi.includes("disposable development database"));
assert.doesNotMatch(fastapi, /POST \/reports\/requests\/confirm/);
assert.ok(guide.includes("SKILL.md#use-existing-postgresql"));
const waitingTitle = "## Start the worker before the first job";
const demo = skillGuide.split("## See a job survive an exit")[1].split(waitingTitle)[0];
assert.deepEqual([...demo.matchAll(/`{3}sh\n([\s\S]*?)\n`{3}/g)].map(m => m[1]), ["gh first-worker demo"]);
assert.deepEqual(JSON.parse(demo.split("```json")[1].split("```")[0]), {
  id: "demo-1", before: "pending", after: "succeeded",
  result: { count: 3, total: 250 }, queue: { pending: 0, completed: 1 },
});
assert.doesNotMatch(demo, /request report-1|--init|--run-free-sample/);
const waiting = skillGuide.split(waitingTitle)[1].split("## Will one worker be enough?")[0];
const invoice = "node ./invoice-worker/first-job/worker.mjs ";
const input = " wait-1 --input-file ./invoice-worker/sample.json";
assert.deepEqual([...waiting.matchAll(/\x60{3}sh\n([\s\S]*?)\n\x60{3}/g)].map(m => m[1]), [
  "gh first-worker demo --wait",
  invoice + "serve --max-jobs 1 --idle-timeout-ms 60000",
  invoice + "request" + input,
  invoice + "confirm" + input,
  invoice + "result-checked" + input + " &&\n" + invoice + "summary",
  invoice + "work-checked" + input,
]);
assert.deepEqual(JSON.parse(waiting.split("```json")[1].split("```")[0]), {
  id: "wait-1", workerReadyBeforeRequest: true, after: "succeeded",
  result: { count: 3, total: 250 }, queue: { pending: 0, completed: 1 },
});
assert.ok(waiting.includes("Never serve an existing or nonempty queue"));
assert.ok(waiting.includes("Idle limit reached. Stopped after 0 completed."));
assert.ok(waiting.includes("never submit again"));
assert.ok(guide.includes("gh first-worker demo --wait"));
const sizing = skillGuide.split("## Will one worker be enough?")[1].split("## Start in VS Code or with gh")[0];
assert.ok(sizing.includes("gh first-worker size 60000 4 --demo"));
assert.ok(sizing.includes("gh first-worker size 60000 4 < timings.csv"));
assert.doesNotMatch(sizing, /--init|--run-free-sample|primitive-save/);
const editor = skillGuide.split("## Start in VS Code or with gh")[1].split("## Check a saved forecast")[0];
assert.ok(editor.includes("gh extension install primitivesystemsdev/gh-first-worker --pin v1.22.0"));
assert.ok(skillGuide.includes("gh first-worker try './src/report.mts#buildReport' --input-file sample.json"));
assert.ok(skillGuide.includes("The saved export is incomplete"));
assert.ok(editor.includes("gh first-worker invoice --vscode"));
for (const task of ["preview", "save", "confirm", "run-saved", "read-saved"]) {
  assert.ok(editor.includes("primitive-" + task));
}
const editorRecovery = editor.split("### Lost the save reply?")[1];
assert.deepEqual([...editorRecovery.matchAll(/\x60{3}sh\n([\s\S]*?)\n\x60{3}/g)].map(m => m[1]),
  ["node first-job/worker.mjs confirm editor-demo --input-file sample.json"]);
assert.doesNotMatch(editor, /\bdemo-1\b|--run-free-sample/);
assert.ok(skillGuide.includes("SKILL.md#try-an-app-function-before-choosing-a-queue"));
assert.ok(skillGuide.includes("'./app/(reports)/[id]/report.mts#buildReport'"));
assert.ok(skillGuide.includes("gh first-worker check './src/report.mts#buildReport'"));
assert.ok(skillGuide.includes("gh first-worker init './src/report.mts#buildReport'"));
const workerPackages = skillGuide.match(/@primitivesystemsdev\/first-worker[^\s`]*/g);
assert.deepEqual([...new Set(workerPackages)], ["@primitivesystemsdev/" + npmPin]);
assert.ok(!skillGuide.includes("0.59.0"), "Update prose that names the previous npm pin");
const csvTrial = skillGuide.split("## Try a CSV export\n")[1].split("\n## ")[0];
assert.ok(csvTrial.includes("gh first-worker csv"));
assert.ok(csvTrial.includes("node worker.mjs work november"));
assert.doesNotMatch(csvTrial, /work-next/);
const csv = skillGuide.split("## Check a saved CSV\n")[1].split("\n## ")[0];
assert.ok(csv.includes("0.39.0 and later"));
assert.match(csv, /node worker\.mjs status november[\s\S]*node save-csv\.mjs --help[\s\S]*Only if it lists/);
assert.deepEqual([...csv.matchAll(/`{3}sh\n([\s\S]*?)\n`{3}/g)].map(m => m[1]), [
  "node save-csv.mjs --check november 2026-11 november.csv",
]);
assert.doesNotMatch(csv, /--init|node worker\.mjs (?:request|work)|node save-csv\.mjs (?!--help|--check)/);
// Recovery must remain a read of the original records, even without gh.
const recovery = skillGuide.split("## Recover a terminal trial\n")[1].split("\n## ")[0];
assert.deepEqual([...recovery.matchAll(/\x60{3}sh\n([\s\S]*?)\n\x60{3}/g)].map(m => m[1]), [
  "set +x\nunset JOBS_API_KEY",
  'gh first-worker inspect-trial "$records"',
  npmWorker + ' --inspect-trial "$records"',
]);
assert.ok(recovery.includes('node "$trial" read "$records"'));
assert.ok(recovery.includes("#restore-a-missing-local-answer"));
assert.ok(recovery.includes("Leave any existing file untouched"));
assert.doesNotMatch(recovery, /--init|--run-free-sample|node "\$trial" (?:submit|prepare)|Read and run/);
const comparison = skillGuide.split("## Compare a saved TypeScript job\n")[1].split("\n## ")[0];
assert.ok(comparison.includes('--max-credit-micro-usd 18000 --development-project "${JOBS_PROJECT_ID:?}"'));
assert.ok(comparison.includes("--scopes read,deploy"));
assert.match(comparison, /matchesSavedResult[\s\S]*Get approval to upload[\s\S]*Ask separately before sending/);
assert.match(comparison, /\[terminal\]: https:\/\/github\.com\/primitivesystemsdev\/examples\/blob\/[a-f0-9]{40}\/examples\/bring-a-job\/TERMINAL\.md/);
const savedForecast = skillGuide.split("## Check a saved forecast")[1].split("## Check a saved comparison")[0];
const commands = Array.from(savedForecast.matchAll(/`{3}sh\n([\s\S]*?)\n`{3}/g), match => match[1]);
assert.equal(commands.length, 2);
assert.equal(commands[0], "(cd ./forecast-worker && node route-demo.mjs read)");
assert.match(commands[1], /work-checked route-demo-1 --timeout-ms 60000 < sample\.json/);
assert.doesNotMatch(commands.join("\n"), /--init|route-demo\.mjs save|work-next|npx/);
assert.ok(guide.includes("Check route-demo-1"));
const savedComparison = skillGuide.split("## Check a saved comparison")[1].split("## Start without a persistent disk")[0];
assert.deepEqual([...savedComparison.matchAll(/`{3}sh\n([\s\S]*?)\n`{3}/g)].map(m => m[1]), [
  "(cd ./forecast-worker && node first-job/worker.mjs confirm demo-1 < sample.json)",
  "(cd ./forecast-worker && node first-job/worker.mjs result-checked demo-1 < sample.json)",
  "(cd ./forecast-worker && " + npmWorker + " --check-stage demo-1 measure review < sample.json)",
]);
assert.match(savedComparison, /conflict.*exit with code 0/);
assert.match(savedComparison, /primitive-compare-forecast.*compare-forecast-skill\.md#finish-that-request/);
assert.match(savedComparison, /### Check the staged copy[\s\S]*Require exit 0 and `Match\. All 5 files`/);
assert.ok(guide.includes("SKILL.md#check-the-staged-copy"));
assert.ok(guide.includes("compare-forecast-skill.md#check-for-earlier-work-first"));
const forecast = skillGuide.split("## Start without a persistent disk")[1].split("## Try a restart in Node")[0];
assert.deepEqual([...forecast.matchAll(/`{3}sh\n([\s\S]*?)\n`{3}/g)].map(m => m[1]), [
  npmWorker + " --where --demo forecast",
  npmWorker + " --init --forecast &&\n" +
    "cat forecast-worker/forecast.ts forecast-worker/sample.json forecast-worker/package.json forecast-worker/first-job/job.json",
  "(cd ./forecast-worker && node first-job/worker.mjs request demo-1 < sample.json)",
  "(cd ./forecast-worker && test ! -e review && test ! -L review &&\n  " +
    npmWorker + " --stage-job demo-1 measure review < sample.json)",
  "(cd ./forecast-worker && " + npmWorker + " --compare-job review < sample.json)",
]);
assert.match(forecast, /#check-the-staged-copy[\s\S]*### Review and compare[\s\S]*Ask before each comparison/);
assert.ok(forecast.includes("sh examples/check-routes.sh"));
assert.ok(forecast.includes("routes.md#run-it-offline"));
assert.ok(forecast.includes("A lost reply stays unresolved"));
assert.doesNotMatch(forecast, /--init --example|--run-free-sample/);
// A fresh shell can start in the parent even if the previous call changed directory.
const trial = skillGuide.split("## Try a restart in Node")[1].split("## Use a function from the app")[0];
assert.ok(trial.includes("node ./invoice-worker/first-job/worker.mjs work-checked demo-1 < ./invoice-worker/sample.json"));
assert.ok(trial.includes("node ./invoice-worker/first-job/worker.mjs result-checked demo-1 < ./invoice-worker/sample.json"));
const own = skillGuide.split("## Use a function from the app")[1].split("## Did the request save?")[0];
assert.match(own, /Skip the temporary trial[\s\S]*gh first-worker try/);
assert.ok(own.includes("substitute that literal path for `'./src/report.mts#buildReport'` in `--check-entry`"));
for (const flag of ["--check-entry", "--init --from"]) {
  assert.ok(own.includes("`" + npmWorker + " " + flag + " './src/report.mts#buildReport'`"), flag);
}
assert.match(own, /90-second report with a known answer, skip preview/);
assert.match(own, /no worker or child is still running/);
assert.ok(own.includes("--timeout-ms 1200000"));
assert.ok(own.includes("serve --timeout-ms 120000`"));
assert.ok(own.includes("approval to process the whole queue"));
const steps = [
  "preview < sample.json", "request report-1 < sample.json",
  "confirm report-1 < sample.json", "For `succeeded`, skip pickup.",
  "work-checked report-1 --timeout-ms 120000 < sample.json",
  "Confirm again.", "result-checked report-1 < sample.json", "worker.mjs summary", "](#connect-the-app)",
];
let cursor = -1;
for (const step of steps) {
  const next = own.indexOf(step);
  assert.ok(next > cursor, "Run the saved example before wiring HTTP. Missing or misplaced " + step);
  cursor = next;
}
assert.equal(own.split("request report-1 < sample.json").length, 2);
const queueLink = "](#which-worker-saved-the-request)";
const namedQueue = own.split("### Which worker saved the request?")[1].split("### Save a function’s CSV")[0];
assert.ok(namedQueue.includes("--name report"));
assert.ok(namedQueue.includes("node first-job-report/worker.mjs confirm report-1 < sample.json"));
assert.ok(namedQueue.includes("node first-job-report/save-text.mjs --check report-1 sample.json units.csv"));
assert.ok(namedQueue.includes("gh first-worker check-text report-1 sample.json units.csv --name report"));
const ownRecovery = skillGuide.split("## Did the request save?")[1].split("### Older workers")[0];
assert.ok(ownRecovery.split("node first-job/worker.mjs confirm")[0].includes(queueLink));
const savedFile = own.split("### Save a function’s CSV")[1];
assert.ok(savedFile.split("node first-job/save-text.mjs")[0].includes(queueLink));
assert.ok(savedFile.includes("node first-job/save-text.mjs --check report-1 sample.json report.csv"));
assert.ok(savedFile.includes("gh first-worker check-text report-1 sample.json report.csv"));
assert.ok(comparison.includes("hostedTrialIssue"));
assert.ok(trial.includes("confirm demo-1 < ./invoice-worker/sample.json"));
assert.doesNotMatch(trial, /^\s*cd |node (?:\.\/)?first-job\/|< (?:\.\/)?sample\.json/m);
assert.ok(guide.includes("first-worker@primitive-tools` version `" + firstCfg.version + "`"));
assert.ok(guide.includes("codex plugin add first-worker@primitive-tools"));
assert.ok(guide.includes("first-worker:add-background-job"));

assert.ok(guide.includes("](" + release + ")"), "docs/plugins.md: review the plugin ZIP link for " + cfg.version);
const skills = new URL(worker.source + "/", repo);
assert.ok(guide.includes("claude plugin install --scope local " + worker.name + "@" + c.name));
const { folders } = await load(repo, "context7.json");
for (const name of workerSkills) {
  assert.ok(folders.includes("skills/" + name), "Missing Context7 folder for " + name);
  const text = await readFile(new URL(name + "/SKILL.md", skills), "utf8");
  assert.ok(text.startsWith("---\nname: " + name + "\n"));
  assert.match(text, /^---\nname: [\w-]+\n(?:license: MIT\n)?description: .+\n---\n/);
  assert.doesNotMatch(text, /!\x60/);
  assert.ok(guide.includes("/" + worker.name + ":" + name));
  if (name === "first-pydantic-ai-worker") {
    const setup = await readFile(new URL("python/CHAT.md", repo), "utf8");
    const archive = text.match(/https:\/\/github\.com\/primitivesystemsdev\/examples\/releases\/tag\/pydantic-chat-[a-f0-9]{8}/);
    const digest = text.match(/\b[a-f0-9]{64}\b/);
    assert.ok(archive && setup.includes(archive[0]), "Use the Pydantic AI download in the guide");
    assert.ok(digest && setup.includes(digest[0]), "Use the published Pydantic AI ZIP digest");
  }
  if (name === "first-django-worker") {
    const setup = await readFile(new URL("python/django_invoice/README.md", repo), "utf8");
    const archive = text.match(/https:\/\/github\.com\/primitivesystemsdev\/examples\/releases\/download\/django-invoice-[a-f0-9]{8}\/django-invoice\.zip/);
    const digest = text.match(/\b[a-f0-9]{64}\b/);
    assert.ok(archive && setup.includes(archive[0]), "Use the Django guide's reviewed download");
    assert.ok(digest && setup.includes(digest[0]), "Use the Django guide's ZIP digest");
  }
  if (name === "first-fastapi-worker") {
    const setup = await readFile(new URL("python/first_worker/README.md", repo), "utf8");
    const command = text.match(/^uvx --isolated --from 'git\+https:\/\/github\.com\/primitivesystemsdev\/examples\.git@[0-9a-f]{40}#subdirectory=python' primitive-forecast-init my-worker$/m);
    assert.ok(command && setup.includes(command[0]), "Install the same reviewed project as the FastAPI guide");
    assert.match(text, /HTTP 200.*pending/);
  }
  if (name === "first-node-csv-worker") {
    const starter = await readFile(new URL("examples/first-export/worker.mjs", repo), "utf8");
    const edit = text.match(/(?:Change|Edit) `(\w+)` in `first-export\/worker\.mjs`/);
    assert.ok(edit, "Point to the calculation in the generated starter");
    assert.ok(starter.includes("const { csv, rows } = " + edit[1] + "(saved.month)"),
      "The worker must use the calculation named in the skill");
  }
}
assert.deepEqual(await readFile(new URL("LICENSE", skills)), await readFile(new URL("LICENSE", repo)));
assert.ok(guide.includes("worker-delay@" + github.name + " (v" + diagnostic.version + ")"));
assert.ok(guide.includes(diagnostic.repository + "/blob/" + diagnostic.source.sha + "/skills/node-worker-stalls/SKILL.md"));
assert.ok(guide.includes(diagnostic.repository + "/tree/" + diagnostic.source.sha));
assert.ok(guide.includes(diagnostic.repository + "/blob/" + diagnostic.source.sha + "/examples/OCCUPANCY.md"));
const url = "https://primitivesystems.dev/mcp";
assert.deepEqual((await load(root, "mcp.json")).mcpServers, { docs: { type: "streamable-http", url } });
assert.deepEqual(await load(root, ".mcp.json"), { mcpServers: { docs: { type: "http", url } } });
assert.deepEqual((await load(repo, "server.json")).remotes, [{ type: "streamable-http", url }]);
// The MCP endpoint accepts POST. A reader following an ordinary link gets an empty 405.
for (const path of ["README.md", "docs/field-guide.md", "docs/plugins.md", "docs/mcp-clients.md", "docs/mcp.md", "plugins/primitive-systems/README.md"]) {
  const doc = await readFile(new URL(path, repo), "utf8");
  assert.ok(!doc.includes("](" + url + ")"), path + ": link readers to /agents#documentation-mcp");
}
const allowed = new Set(["plugin.json", "mcp.json", ".mcp.json", ".claude-plugin/plugin.json", ".claude-plugin/icon.png", "README.md", "LICENSE"]);
// These are examples in Markdown only. Never edit or read an actual client profile.
const clients = await readFile(new URL("docs/mcp-clients.md", repo), "utf8");
assert.ok(clients.includes(plannerFiles + "examples/worker-planner/placement-example.mjs"));
const [pythonPlanner, deepChat, plannerInput, ...configs] = [...clients.matchAll(/\x60{3}json\n([\s\S]*?)\n\x60{3}/g)].map(m => JSON.parse(m[1]));
assert.deepEqual(pythonPlanner, {
  command: "npx",
  args: ["--workspaces=false", "--ignore-scripts", "--yes", `@primitivesystemsdev/first-worker@${plannerNpm.version}`, "--mcp"],
});
// Claude's session-only command must launch the same pinned stdio server.
const plannerSession = clients.match(/^claude --mcp-config '(.+)'$/m);
assert.ok(plannerSession);
assert.deepEqual(JSON.parse(plannerSession[1]), { mcpServers: { worker_planner: pythonPlanner } });
assert.ok(clients.includes(`| ${registry.version} | \`npx -y @primitivesystemsdev/first-worker@${plannerNpm.version} --mcp\` | ${registry.version} |`));
const tools = ["search", "fetch", "job_limits", "estimate_job", "get_example"];
const codex = [...clients.matchAll(/\x60{3}toml\n([\s\S]*?)\n\x60{3}/g)].map(m => m[1]);
assert.deepEqual(codex, [[
  "[mcp_servers.primitive_docs]",
  'url = "' + url + '"',
  "enabled_tools = " + JSON.stringify(tools).replaceAll(",", ", "),
  "startup_timeout_sec = 20.0",
].join("\n")]);
assert.deepEqual(clients.match(/^claude mcp .+$/gm), [
  "claude mcp add --transport http --scope local primitive_docs " + url,
  "claude mcp get primitive_docs",
]);
assert.ok(clients.includes("claude mcp remove --scope local primitive_docs"));
const layout = clients.split("## Validate the worker before deployment\n")[1].split("\n## ")[0];
assert.deepEqual(layout.match(/^\x60{3}sh\n([\s\S]+?)\n\x60{3}/m)[1].split("\n"), [
  "./node_modules/.bin/primitivectl validate jobs/inventory-report.ts --json",
  "node examples/check-inventory.mjs",
]);
assert.ok(layout.includes("https://primitivesystems.dev/docs/install"));
const report = await load(repo, "jobs/inventory-report.json");
assert.equal(report.name, "inventory-report");
assert.equal((await readFile(new URL("jobs/inventory-report.ts", repo), "utf8")).includes('from "./inventory.ts"'), true);
for (const name of ["inventory-report.ts", "inventory-report.json", "inventory.ts"]) {
  assert.ok(layout.includes("](../jobs/" + name + ")"));
}
assert.ok((await readFile(new URL("saas-starter/README.md", repo), "utf8")).includes(
  "](../docs/mcp-clients.md#validate-the-worker-before-deployment)",
));
const kiro = { url, headers: { "X-Primitive-Telemetry": "off" }, disabled: false, autoApprove: [] };
const install = "https://kiro.dev/launch/mcp/add/?name=primitiveDocs&config=" + encodeURIComponent(JSON.stringify(kiro));
assert.ok(clients.includes("](" + install + ")"), "Kiro install link must match the workspace settings");
// DeepChat runs the extracted server locally, then the user supplies timing data.
assert.deepEqual(deepChat, {
  mcpServers: {
    worker_planner: { type: "stdio", command: "node", args: ["C:/Users/Alex/Worker Planner/server.mjs"] },
  },
});
assert.deepEqual(plannerInput, {
  source: "timings",
  deadlineMs: 24000,
  maxWorkers: 3,
  jobs: [0, 6000, 12000].map(arrivalMs => ({ arrivalMs, runMs: 18000 })),
});
assert.deepEqual(configs, [
  { mcpServers: { primitive: { url } } },
  { mcpServers: { primitiveDocs: { url, headers: { "X-Primitive-Telemetry": "off" } } } },
  { mcpServers: { primitiveDocs: { url, headers: { "X-Primitive-Telemetry": "off" }, enabled_tools: ["get_example"] } } },
  { mcpServers: { primitiveDocs: { type: "http", url, tools } } },
  { mcpServers: { primitiveDocs: { httpUrl: url, includeTools: tools } } },
  { mcpServers: { primitiveDocs: kiro } },
]);
const policyPath = "docs/documentation-privacy.md";
assert.equal(cc.privacyPolicyUrl, cc.repository + "/blob/main/" + policyPath);
const policy = await readFile(new URL(policyPath, repo), "utf8");
assert.ok(policy.includes(url) && policy.includes("https://primitivesystems.dev/privacy"));
assert.ok((await readFile(new URL("README.md", root), "utf8")).includes(cc.privacyPolicyUrl));
const license = await readFile(new URL("LICENSE", root), "utf8");
const scope = license.split("\n").filter((l) => l.startsWith("  ")).map((l) => l.trim());
assert.deepEqual(scope.sort(), [
  "plugin.json", "mcp.json", ".claude-plugin/plugin.json", ".mcp.json",
  "skills/primitive-background-jobs/SKILL.md", "skills/diagnose-job-retries/SKILL.md",
].sort());
assert.match(license, /MIT License\n\nCopyright \(c\) 2026 Agentic Commerce Inc\./);
const icon = await readFile(new URL(".claude-plugin/icon.png", root));
assert.equal(icon.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
assert(icon.byteLength < 2 * 1024 * 1024);
assert.equal(icon.readUInt32BE(16), icon.readUInt32BE(20));
assert(icon.readUInt32BE(16) >= 512 && icon.readUInt32BE(16) <= 2048);
const ui = cfg.extensions["com.openai"].interface;
assert(ui.shortDescription.length > 0 && ui.shortDescription.length <= 30);
assert.equal(ui.privacyPolicyURL, "https://primitivesystems.dev/privacy");
assert.equal(ui.supportURL, "https://primitivesystems.dev/support");
// Directory packages are documentation only. Standalone helpers have separate
// checksums verified against the publisher's index by verify-skills.mjs.
const reviewed = {
  "diagnose-job-retries": "ba987f294624472acc0a5e7bf8e8504f9b9ed3a5b51d9112cfd1d380405a7c7c",
  "primitive-background-jobs": "c744cc3be2de32c8d1579cb9426cb19d7781c018274902bfcbae45c91e9d8f94",
};
for (const name of ["primitive-background-jobs", "diagnose-job-retries"]) {
  const skill = "skills/" + name + "/SKILL.md";
  allowed.add(skill);
  const text = await readFile(new URL(skill, root), "utf8");
  assert.equal(hash("sha256", text), reviewed[name]);
  assert(text.startsWith("---\nname: " + name + "\ndescription: "));
  assert.doesNotMatch(text, /\b(?:curl|wget|npx|npm|bash|powershell)\b|\.mjs\b/i);
  assert.match(text, /[Ss]ynthetic|[Ss]anitized/);
  for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
    assert.equal(new URL(match[1]).origin, "https://primitivesystems.dev");
  }
}
// Claude caches the whole source directory, including the two unselected checklists.
const cached = new Set(["LICENSE", "approved-job-receipt/references/acceptance.md"]);
cached.add("index.json");
for (const name of [...workerSkills, ...Object.keys(reviewed)]) cached.add(name + "/SKILL.md");
for (const [dir, files] of [[root, allowed], [skills, cached]]) {
  for (const entry of await readdir(dir, { recursive: true, withFileTypes: true })) {
    if (entry.isDirectory()) continue;
    const relative = relativePath(fileURLToPath(dir), entry.parentPath + "/" + entry.name).split(sep).join("/");
    assert.ok(entry.isFile() && files.delete(relative), relative);
  }
  assert.equal(files.size, 0);
}
// OpenCode downloads every entry. Advertise only the implementation skills.
// Each version includes the SHA-256 of every downloaded file, in listed order.
// The guide ZIPs cap each uncompressed file, including the shared license.
async function guideFile(path) {
  const bytes = await readFile(new URL(path, skills));
  assert.ok(bytes.length > 0 && bytes.length <= 32 * 1024,
    path + " is " + bytes.length + " bytes. Guide ZIP entries must be 1 to 32768 bytes.");
  return bytes;
}
await guideFile("LICENSE");
const catalog = [];
for (const name of workerSkills) {
  const files = ["SKILL.md"];
  if (name === "approved-job-receipt") files.push("references/acceptance.md");
  const digests = [];
  for (const file of files) {
    digests.push(hash("sha256", await guideFile(name + "/" + file)));
  }
  catalog.push({ name, version: digests.join("."), files });
}
const expectedIndex = Buffer.from(JSON.stringify({ skills: catalog }, null, 2) + "\n");
assert.ok((await readFile(new URL("index.json", skills))).equals(expectedIndex),
  "skills/index.json must match the exact OpenCode sources and versions");
console.log(firstCfg.name, firstCfg.version, "1 skill shared by Codex, Copilot CLI and Claude Code, no hooks or servers");
console.log(worker.name, workerSkills.length, "Claude Code implementation skills, no hooks or servers");
console.log(cfg.name, cfg.version, "2 verified documentation skills, 1 public MCP server, no executables or hooks");
