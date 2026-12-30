// Run from a trusted SvelteKit app root. Checks fixed paths, writes nothing and never loads app code.
import { readFileSync, readdirSync } from "node:fs";

const names = new Set();
const markers = new Set();
const refuse = (code, reason) => { throw { refusal: `REFUSED_${code}\n${reason}` }; };
const existing = (path) => refuse("EXISTING_REPORT", `${path} may be an existing report setup. Keep its route and database.`);

// The label replaces any folder name chosen by the app.
function inspect(label, seen, action) {
  let result;
  try { result = action(); } catch { refuse("UNREADABLE", `Could not read ${label}`); }
  seen.add(label);
  return result;
}
const list = (path, label = `${path}/`) => inspect(label, names, () => readdirSync(path, { withFileTypes: true }));
const read = (path) => inspect(path, markers, () => readFileSync(path, "utf8"));

// Some disks treat Reports and reports as one folder, so refuse any other letter case.
function has(entries, path, kind = "directory") {
  const name = path.split("/").at(-1);
  const matches = entries.filter((entry) => entry.name.toLowerCase() === name);
  if (matches.length === 0) return false;
  if (matches.some((entry) => entry.isSymbolicLink())) refuse("LINK", `${path} is a link.`);
  const right = kind === "file" ? matches[0].isFile() : matches[0].isDirectory();
  if (matches.length > 1 || matches[0].name !== name || !right) refuse("NAME_CONFLICT", `${path} has different letter case or is not a ${kind}.`);
  return true;
}

function checkFolders(entries, path, allowParam = false) {
  if (entries.some((entry) => entry.isSymbolicLink())) refuse("LINK", `${path} contains a link.`);
  const known = (entry) => entry.isFile() || (entry.isDirectory() &&
    (/^[\w.-]+$/.test(entry.name) || (allowParam && /^\[[\w=-]+\]$/.test(entry.name))));
  if (!entries.every(known)) refuse("UNCERTAIN_ROUTE", `${path} has a group, dynamic, rest or encoded folder that could overlap.`);
}

function checkConfig(root) {
  const text = read("package.json");
  let app;
  try { app = JSON.parse(text); } catch { refuse("NOT_KIT", "package.json is not valid JSON."); }
  const kit = app?.dependencies?.["@sveltejs/kit"] ?? app?.devDependencies?.["@sveltejs/kit"];
  if (!kit) refuse("NOT_KIT", "package.json does not list @sveltejs/kit.");
  const configs = root.map(({ name }) => name).filter((name) => /^(vite|svelte)\.config\.[cm]?[jt]s$/i.test(name));
  const vite = configs.filter((name) => /^vite/i.test(name));
  if (vite.length !== 1 || configs.length > 2) refuse("CONFIG", "Expected one Vite config and at most one Svelte config.");
  for (const name of configs) {
    const path = name.toLowerCase();
    has(root, path, "file");
    const config = read(path);
    if (name === vite[0] && !config.includes("@sveltejs/kit/vite")) refuse("NOT_KIT", `${path} does not import @sveltejs/kit/vite.`);
    if (/\b(files|moduleExtensions|root|base)\b|\.\.\.|\b(from|import)\s*["']\.|\b(import|require)\s*\(/.test(config)) {
      refuse("CONFIG", `${path} mentions files, moduleExtensions, root or base, or uses a spread, local or dynamic import.`);
    }
  }
}

// Leave a simple reports page alone. Stop if it may already handle saved reports.
function checkReportsPage(path) {
  const entries = list(path);
  const handler = ({ name }) => /^(\+server\.|\[+\.\.\.|requests$)/i.test(name);
  if (entries.some(handler)) existing(path);
  checkFolders(entries, path, true);
  for (const entry of entries.filter((item) => item.isDirectory())) {
    const children = list(`${path}/${entry.name}`, `${path}/*/`);
    if (children.some(handler)) existing(path);
    if (!children.every((child) => child.isFile())) refuse("UNCERTAIN_ROUTE", `${path} has nested folders or links.`);
  }
  if (!entries.some(({ name }) => /^\+page(@[^.]*)?\.svelte$/.test(name))) refuse("UNCERTAIN_ROUTE", `${path} has no direct page.`);
}

function findMount() {
  const root = list(".");
  const appRoot = has(root, "package.json", "file") && has(root, "tsconfig.json", "file");
  if (!appRoot) refuse("NOT_APP_ROOT", "Run this from the app folder with package.json and tsconfig.json.");
  if (has(root, "postgres-worker")) existing("postgres-worker");
  checkConfig(root);
  const src = has(root, "src") ? list("src") : [];
  if (!has(src, "src/routes")) refuse("ROUTES_MISSING", "src/routes does not exist.");
  if (src.some(({ name }) => /^hooks(\.[cm]?[jt]s)?$/i.test(name))) refuse("REROUTE", "src/hooks may define reroute. Review it by hand.");
  const lib = has(src, "src/lib") ? list("src/lib") : [];
  const server = has(lib, "src/lib/server") ? list("src/lib/server") : [];
  if ([...lib, ...server].some(({ name }) => /^(order-report|report-access|report-endpoint)(\.|$)/i.test(name))) existing("src/lib");
  const routes = list("src/routes");
  checkFolders(routes, "src/routes");
  // The optional November page installs its client beside the page, outside src/lib.
  if (has(routes, "src/routes/november") &&
      list("src/routes/november").some(({ name }) => /^order-report(\.|$)/i.test(name))) {
    existing("src/routes/november");
  }
  const api = has(routes, "src/routes/api") ? list("src/routes/api") : [];
  if (has(api, "src/routes/api/reports")) existing("src/routes/api/reports");
  checkFolders(api, "src/routes/api");
  const moved = has(routes, "src/routes/reports");
  if (moved) checkReportsPage("src/routes/reports");
  const assets = has(root, "static") ? list("static") : [];
  const files = !moved ? assets : has(assets, "static/api") ? list("static/api") : [];
  const mount = moved ? "api/reports" : "reports";
  if (files.some(({ name }) => /^reports(\.html?)?$/i.test(name))) refuse("OCCUPIED", `static/${mount} is already in use.`);
  return mount;
}

const scope = () => `Checked names in ${[...names].join(", ") || "no folders"}
Checked markers in ${[...markers].join(", ") || "no files"}`;
const recovery = `If a report was already sent, keep its original route and database.
After a lost reply, confirm the saved request there. Do not submit it on another route.`;

try {
  if (process.argv.length > 2) refuse("USAGE", "Run this from the app root with no arguments.");
  const mount = findMount();
  console.log(`CANDIDATE_${mount === "reports" ? "REPORTS" : "API_REPORTS"}
Likely free  src/routes/${mount}/[...path]/+server.ts
URL path     /${mount}
${scope()}
Nothing was written. Other folders and files were not checked.

Check by hand before adding it
  Routing    Review handle in hooks.server, service workers, proxies, trailing slashes and vite --config.
  Auth       Check session, permission and POST origin in +server.ts. Layout loads do not protect it.
  Base path  Check that paths.base is empty. This handler needs a root deployment.
  Mount      ${mount === "reports" ? "Keep the handler and client defaults at /reports." : 'Set the fourth argument of handleReportRequest and the client reportPath to "/api/reports".'}
  Runtime    Use an adapter that runs server routes and can reach PostgreSQL.
  Reports    Stop if any existing page, action or endpoint already saves these reports.

${recovery}`);
} catch (error) {
  console.error(`${error?.refusal ?? "REFUSED_UNEXPECTED\nThe layout could not be checked."}
${scope()}
No route was suggested and nothing was written. Review the app by hand.
${recovery}`);
  process.exitCode = 2;
}
