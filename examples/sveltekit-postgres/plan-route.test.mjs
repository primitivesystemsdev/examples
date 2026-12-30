import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./plan-route.mjs", import.meta.url));
const viteConfig = `import adapter from '@sveltejs/adapter-auto';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
export default defineConfig({
  plugins: [sveltekit({
    compilerOptions: {
      runes: ({ filename }) => filename.split(/[/\\\\]/).includes('node_modules') ? undefined : true
    },
    adapter: adapter()
  })]
});
`;
const readable = {
  "package.json": JSON.stringify({ type: "module", devDependencies: { "@sveltejs/kit": "^3.7.0" } }),
  "vite.config.ts": viteConfig,
};
const defaults = ["tsconfig.json", ".env", "src/app.html", "src/app.d.ts",
  "src/routes/+layout.svelte", "src/routes/+page.svelte", "static/robots.txt"];

// Files outside the readable set have no read permission. Null removes a readable file.
function fixture(t, paths = [], { files = {}, link, base = defaults } = {}) {
  const root = mkdtempSync(join(tmpdir(), "kit route-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const contents = { ...readable, ...files };
  for (const path of [...base, ...paths, ...Object.keys(contents)]) {
    if (contents[path] === null) continue;
    const target = join(root, path);
    mkdirSync(path.endsWith("/") ? target : dirname(target), { recursive: true });
    if (path.endsWith("/")) continue;
    writeFileSync(target, contents[path] ?? "throw new Error('private-value');\n");
    if (!(path in contents)) chmodSync(target, 0);
  }
  if (link) {
    mkdirSync(join(root, "elsewhere"));
    mkdirSync(dirname(join(root, link)), { recursive: true });
    symlinkSync(join(root, "elsewhere"), join(root, link), "junction");
  }
  return root;
}

function snapshot(root) {
  return readdirSync(root, { recursive: true }).sort().map((path) => {
    const { mode, size, mtimeMs } = lstatSync(join(root, path));
    return { path, mode, size, mtimeMs };
  });
}

function run(root, args = []) {
  const before = snapshot(root);
  const result = spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: "utf8", env: {}, timeout: 10000 });
  assert.ifError(result.error);
  assert.deepEqual(snapshot(root), before);
  const output = result.stdout + result.stderr;
  for (const text of [basename(root), dirname(script), "private-"]) assert.ok(!output.includes(text), "output exposes app details");
  assert.match(output, /After a lost reply, confirm the saved request there\. Do not submit it on another route\./);
  return result;
}

function assertCandidate(result, mount) {
  assert.equal(result.stderr, "");
  assert.equal(result.status, 0);
  const lines = result.stdout.split("\n");
  assert.equal(lines[0], mount === "reports" ? "CANDIDATE_REPORTS" : "CANDIDATE_API_REPORTS");
  assert.equal(lines[1], `Likely free  src/routes/${mount}/[...path]/+server.ts`);
  assert.equal(lines[2], `URL path     /${mount}`);
  assert.match(result.stdout, new RegExp(`^  Mount .*?/${mount}\\b`, "m"));
  return lines;
}

test("suggests /reports for a default app and shows the exact scope", (t) => {
  const root = fixture(t);
  const result = run(root);
  const lines = assertCandidate(result, "reports");
  assert.equal(lines[3], "Checked names in ./, src/, src/routes/, static/");
  assert.equal(lines[4], "Checked markers in package.json, vite.config.ts");
  for (const label of ["Routing", "Auth", "Base path", "Runtime"]) assert.match(result.stdout, new RegExp(`^  ${label} `, "m"));
  assert.equal(run(root).stdout, result.stdout);
});

test("suggests /api/reports beside a simple reports page", (t) => {
  const result = run(fixture(t, [
    "src/routes/reports/+page.svelte", "src/routes/reports/[private-id]/+page.svelte", "src/routes/api/health/+server.ts",
  ]));
  const lines = assertCandidate(result, "api/reports");
  assert.equal(lines[3], "Checked names in ./, src/, src/routes/, src/routes/api/, src/routes/reports/, src/routes/reports/*/, static/");
});

test("accepts server hooks, plain routes and a separate Svelte config", (t) => {
  const result = run(fixture(t, ["src/hooks.server.ts", "src/lib/index.ts", "src/routes/about/+page.svelte"], {
    files: { "svelte.config.js": "export default {};\n" },
  }));
  assertCandidate(result, "reports");
  assert.match(result.stdout, /^Checked markers in package\.json, .*svelte\.config\.js/m);
});

test("leaves a November page without the example client alone", (t) => {
  const result = run(fixture(t, ["src/routes/november/+page.svelte"]));
  const lines = assertCandidate(result, "reports");
  assert.match(lines[3], /src\/routes\/november\//);
});

const page = "src/routes/reports/+page.svelte";
const config = (text) => ({ files: { "vite.config.ts": viteConfig + text } });
const refusals = [
  ["a missing package.json", "NOT_APP_ROOT", [], { files: { "package.json": null } }],
  ["a missing tsconfig.json", "NOT_APP_ROOT", [], { base: ["src/routes/"] }],
  ["invalid package JSON", "NOT_KIT", [], { files: { "package.json": "private-value" } }],
  ["a package without Kit", "NOT_KIT", [], { files: { "package.json": "{}" } }],
  ["a Vite config without Kit", "NOT_KIT", [], { files: { "vite.config.ts": "export default {};" } }],
  ["no Vite config", "CONFIG", [], { files: { "vite.config.ts": null } }],
  ["two Vite configs", "CONFIG", [], { files: { "vite.config.js": viteConfig } }],
  ["a custom routes folder", "CONFIG", [], config("const x = { files: { routes: 'private-routes' } };")],
  ["a configured base path", "CONFIG", [], { files: { "svelte.config.js": "export default { paths: { base: '/private-portal' } };" } }],
  ["a custom Vite root", "CONFIG", [], config("const x = { root: 'private-root' };")],
  ["a config spread", "CONFIG", [], config("const x = { ...shared };")],
  ["a local config import", "CONFIG", [], config("import shared from './private-config';")],
  ["a mapping in the Svelte config", "CONFIG", [], { files: { "svelte.config.js": "export default { kit: { files: {} } };" } }],
  ["no routes folder", "ROUTES_MISSING", [], { base: ["tsconfig.json", "src/"] }],
  ["universal hooks", "REROUTE", ["src/hooks.ts"]],
  ["a universal hooks folder", "REROUTE", ["src/hooks/index.ts"]],
  ["a group", "UNCERTAIN_ROUTE", ["src/routes/(private-group)/reports/+page.svelte"]],
  ["a root parameter", "UNCERTAIN_ROUTE", ["src/routes/[slug]/+page.svelte"]],
  ["an optional root parameter", "UNCERTAIN_ROUTE", ["src/routes/[[lang]]/+page.svelte"]],
  ["a root rest route", "UNCERTAIN_ROUTE", ["src/routes/[...path]/+page.svelte"]],
  ["an encoded folder", "UNCERTAIN_ROUTE", ["src/routes/[x+72]eports/+server.ts"]],
  ["an API rest route", "UNCERTAIN_ROUTE", ["src/routes/api/[...path]/+server.ts"]],
  ["an API group", "UNCERTAIN_ROUTE", ["src/routes/api/(private-group)/reports/+server.ts"]],
  ["different letter case", "NAME_CONFLICT", ["src/routes/Reports/+page.svelte"]],
  ["different API letter case", "NAME_CONFLICT", ["src/routes/API/reports/+server.ts"]],
  ["a reports file", "NAME_CONFLICT", ["src/routes/reports"]],
  ["a reports folder without a page", "UNCERTAIN_ROUTE", ["src/routes/reports/monthly/+page.svelte"]],
  ["a deeper reports folder", "UNCERTAIN_ROUTE", [page, "src/routes/reports/private-a/b/+page.svelte"]],
  ["a reports endpoint", "EXISTING_REPORT", ["src/routes/reports/+server.js"]],
  ["an installed report route", "EXISTING_REPORT", [page, "src/routes/reports/[...path]/+server.ts"]],
  ["a report status endpoint", "EXISTING_REPORT", [page, "src/routes/reports/[id]/+server.ts"]],
  ["a report confirmation route", "EXISTING_REPORT", [page, "src/routes/reports/requests/confirm/+server.ts"]],
  ["an API report route when /reports is free", "EXISTING_REPORT", ["src/routes/api/reports/[...path]/+server.ts"]],
  ["an existing worker", "EXISTING_REPORT", ["postgres-worker/server/route.mjs"]],
  ["an existing client", "EXISTING_REPORT", ["src/lib/order-report.ts"]],
  ["a partially copied factory", "EXISTING_REPORT", ["src/lib/server/report-endpoint.ts"]],
  ["a differently cased factory beside a reports page", "EXISTING_REPORT", [page, "src/lib/server/Report-Endpoint.ts"]],
  ["a collocated November client", "EXISTING_REPORT", [page, "src/routes/november/order-report.ts"]],
  ["an existing server access file", "EXISTING_REPORT", ["src/lib/server/report-access.ts"]],
  ["a static reports file", "OCCUPIED", ["static/reports.html"]],
  ["a static API reports folder", "OCCUPIED", [page, "static/api/reports/index.html"]],
  ["a linked src", "LINK", [], { base: ["tsconfig.json"], link: "src" }],
  ["a linked routes folder", "LINK", [], { base: ["tsconfig.json"], link: "src/routes" }],
  ["any link in routes", "LINK", [], { link: "src/routes/private-link" }],
  ["a linked reports folder", "LINK", [], { link: "src/routes/reports" }],
  ["a linked worker", "LINK", [], { link: "postgres-worker" }],
];

for (const [name, code, paths, options] of refusals) {
  test(`refuses ${name}`, (t) => {
    const result = run(fixture(t, paths, options));
    assert.equal(result.stderr.split("\n")[0], `REFUSED_${code}`);
    assert.equal(result.stdout, "");
    assert.equal(result.status, 2);
    assert.doesNotMatch(result.stderr, /Likely free/);
  });
}

test("refuses arguments without repeating them or checking the app", (t) => {
  const result = run(fixture(t), ["private-argument"]);
  assert.equal(result.status, 2);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /^REFUSED_USAGE\n[^\n]+\nChecked names in no folders\nChecked markers in no files\n/);
});
