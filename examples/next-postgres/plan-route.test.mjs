import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, posix } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./plan-route.mjs", import.meta.url));

// A trailing slash makes a folder. Files are unreadable where the platform supports it.
function fixture(t, paths, link) {
  const root = mkdtempSync(join(tmpdir(), "plan route-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const path of paths) {
    const target = join(root, path);
    mkdirSync(path.endsWith("/") ? target : dirname(target), { recursive: true });
    if (!path.endsWith("/")) {
      writeFileSync(target, "throw new Error('app code ran');\n");
      chmodSync(target, 0);
    }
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

function launch(root, args = []) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: root, encoding: "utf8", env: {}, timeout: 10000,
  });
  assert.ifError(result.error);
  for (const secret of [basename(root), dirname(script)]) {
    assert.ok(!(result.stdout + result.stderr).includes(secret), "output contains a local path");
  }
  return result;
}

function run(root, args) {
  const before = snapshot(root);
  const result = launch(root, args);
  assert.deepEqual(snapshot(root), before);
  return result;
}

function assertRefused(result, code) {
  assert.equal(result.stderr.split("\n")[0], `REFUSED_${code}`);
  assert.equal(result.status, 2);
  assert.equal(result.stdout, "");
}

const plans = [
  {
    name: "app with /reports",
    paths: ["app/page.tsx", "app/_parts/", "app/api/health/route.ts"],
    code: "PLAN_REPORTS", mount: "/reports",
    route: "app/reports/[[...path]]/route.ts", lib: "lib",
  },
  {
    name: "src/app with /reports",
    paths: ["src/app/page.tsx", "src/lib/db.ts"],
    code: "PLAN_REPORTS", mount: "/reports",
    route: "src/app/reports/[[...path]]/route.ts", lib: "src/lib",
  },
  {
    name: "app with an existing reports page",
    paths: ["app/reports/page.tsx", "app/reports/[id]/page.tsx", "app/api/health/route.ts"],
    code: "PLAN_API_REPORTS", mount: "/api/reports",
    route: "app/api/reports/[[...path]]/route.ts", lib: "lib",
  },
  {
    name: "src/app with an existing reports page",
    paths: ["src/app/reports/page.jsx"],
    code: "PLAN_API_REPORTS", mount: "/api/reports",
    route: "src/app/api/reports/[[...path]]/route.ts", lib: "src/lib",
  },
];

for (const expected of plans) {
  test(`plans ${expected.name}`, (t) => {
    const root = fixture(t, ["package.json", ...expected.paths]);
    const result = run(root);
    assert.equal(result.stderr, "");
    assert.equal(result.status, 0);
    const lines = result.stdout.split("\n");
    assert.equal(lines[0], expected.code);
    const parent = posix.dirname(expected.route);
    const toLib = posix.relative(parent, expected.lib);
    const toWorker = posix.relative(parent, "postgres-worker");
    for (const line of [
      "Worker  postgres-worker/ (missing, add it first)",
      `Route   ${expected.route}`,
      `Panel   ${expected.route.startsWith("src/") ? "src/" : ""}app/NovemberReport.tsx`,
      `Client  ${expected.lib}/order-report.ts`,
      `Access  ${expected.lib}/report-access.ts`,
      `  import { authorizedReportOwner, pool, reportOrigin } from "${toLib}/report-access";`,
      `  import { handleReportRequest } from "${toWorker}/server/route.mjs";`,
      expected.mount === "/api/reports"
        ? 'Set reportPath in the client to "/api/reports". Stop if the client lacks that export.'
        : 'Keep the default client path "/reports".',
    ]) assert.ok(lines.includes(line), line);

    const moved = expected.mount === "/api/reports";
    assert.equal(lines.includes(`  import { reportPath } from "${toLib}/order-report";`), moved);
    assert.equal(lines.includes("  return handleReportRequest(request, owner, pool, reportPath);"), moved);
    assert.match(result.stdout, /Names only/);
    assert.match(result.stdout, /Keep the original path and database/);
    assert.equal(run(root).stdout, result.stdout);
  });
}

test("unrelated route groups leave both plans and all imports unchanged", (t) => {
  for (const [app, extra] of [["app", []], ["src/app", ["src/app/reports/page.tsx"]]]) {
    const paths = ["package.json", `${app}/`, ...extra];
    const plain = run(fixture(t, paths));
    const grouped = run(fixture(t, [
      ...paths, `${app}/(marketing)/page.tsx`, `${app}/(private-name)/(landing)/(content)/news/[slug]/page.tsx`,
    ]));
    assert.equal(plain.status, 0);
    assert.equal(grouped.status, 0);
    assert.equal(grouped.stderr, "");
    assert.equal(grouped.stdout, plain.stdout);
  }
});

test("keeps an existing worker", (t) => {
  const result = run(fixture(t, [
    "package.json", "app/", "postgres-worker/server/route.mjs", "postgres-worker/check-job-input.mjs",
  ]));
  assert.equal(result.status, 0);
  assert.match(result.stdout, /^Worker {2}postgres-worker\/ \(found, review and keep it\)$/m);
});

test("ignores a catch-all under api when /reports is free", (t) => {
  const result = run(fixture(t, ["package.json", "app/api/[...slug]/route.ts"]));
  assert.equal(result.status, 0);
  assert.match(result.stdout, /^PLAN_REPORTS\n/);
});

const refusals = [
  ["no package.json", "NOT_PACKAGE_ROOT", ["app/"], undefined, false],
  ["no app folder", "APP_MISSING", ["src/"]],
  ["both app folders", "APP_AMBIGUOUS", ["app/", "src/app/"]],
  ["root pages", "PAGES_ROUTER", ["app/", "pages/"]],
  ["src pages", "PAGES_ROUTER", ["src/app/", "src/pages/"]],
  ["a top-level group", "UNCERTAIN_ROUTE", ["app/(private-name)/reports/page.tsx"]],
  ["a nested grouped report", "UNCERTAIN_ROUTE", ["src/app/(outer)/(private-name)/Reports/page.tsx"]],
  ["a grouped API", "UNCERTAIN_ROUTE", ["app/(private-name)/api/reports/route.ts"]],
  ["a grouped API report when /reports is free", "UNCERTAIN_ROUTE", ["src/app/api/(private-name)/reports/route.ts"]],
  ["a group under api beside a root group", "UNCERTAIN_ROUTE", ["app/(marketing)/page.tsx", "app/api/(private-name)/reports/route.ts"]],
  ["a grouped parameter", "UNCERTAIN_ROUTE", ["app/(private-name)/[slug]/page.tsx"]],
  ["a grouped slot", "UNCERTAIN_ROUTE", ["src/app/(private-name)/@modal/"]],
  ["a route interception", "UNCERTAIN_ROUTE", ["app/(private-name)/(.)reports/"]],
  ["a linked group", "LINK", ["app/"], "app/(private-name)"],
  ["a link inside a group", "LINK", ["app/"], "app/(marketing)/private-name.csv"],
  ["too many levels", "UNCERTAIN_ROUTE", ["app/(a)/(b)/(c)/(private-name)/"]],
  ["too many groups", "UNCERTAIN_ROUTE", Array.from({ length: 17 }, (_, i) => `app/(private-name-${i})/`)],
  ["too many grouped entries", "UNCERTAIN_ROUTE", Array.from({ length: 257 }, (_, i) => `app/(private-name)/p${i}/`)],
  ["a top-level parameter", "UNCERTAIN_ROUTE", ["app/[slug]/page.tsx"]],
  ["a top-level catch-all", "UNCERTAIN_ROUTE", ["app/[...slug]/page.tsx"]],
  ["a top-level optional catch-all", "UNCERTAIN_ROUTE", ["app/[[...slug]]/page.tsx"]],
  ["a top-level slot", "UNCERTAIN_ROUTE", ["app/@modal/"]],
  ["an encoded folder", "UNCERTAIN_ROUTE", ["app/%72eports/"]],
  ["a group under reports", "UNCERTAIN_ROUTE", ["app/reports/page.tsx", "app/reports/(list)/"]],
  ["a parameter under a needed api", "UNCERTAIN_ROUTE", ["app/reports/page.tsx", "app/api/[slug]/route.ts"]],
  ["a catch-all under a needed api", "UNCERTAIN_ROUTE", ["app/reports/page.tsx", "app/api/[...slug]/route.ts"]],
  ["a group under a needed api", "UNCERTAIN_ROUTE", ["app/reports/page.tsx", "app/api/(v1)/"]],
  ["both report paths in use", "OCCUPIED", ["app/reports/page.tsx", "app/api/reports/route.ts"]],
  ["only api reports in use", "OCCUPIED", ["app/api/reports/[[...path]]/route.ts"]],
  ["an installed report route", "OCCUPIED", ["app/reports/[[...path]]/route.ts"]],
  ["a reports handler", "OCCUPIED", ["app/reports/route.ts"]],
  ["an existing client", "OCCUPIED", ["app/", "lib/order-report.ts"]],
  ["an existing access file", "OCCUPIED", ["src/app/", "src/lib/report-access.js"]],
  ["reports without a direct page", "REPORTS_UNCERTAIN", ["app/reports/monthly/page.tsx"]],
  ["different letter case", "NAME_CONFLICT", ["app/Reports/page.tsx"]],
  ["a file in place of api", "NAME_CONFLICT", ["app/reports/page.tsx", "app/api"]],
  ["the existing panel", "OCCUPIED", ["src/app/NovemberReport.tsx"]],
  ["the panel with different case", "OCCUPIED", ["app/novemberreport.jsx"]],
  ["a public file", "OCCUPIED", ["src/app/", "public/reports"]],
  ["a public subtree", "OCCUPIED", ["app/reports/page.tsx", "public/api/reports/index.html"]],
  ["two page files", "REPORTS_UNCERTAIN", ["app/reports/page.tsx", "app/reports/page.js"]],
  ["a prior confirmation route", "REPORTS_UNCERTAIN", ["app/reports/page.tsx", "app/reports/requests/confirm/route.ts"]],
  ["a missing input check", "WORKER_UNCERTAIN", ["app/", "postgres-worker/server/route.mjs"]],
  ["an incomplete worker", "WORKER_UNCERTAIN", ["app/", "postgres-worker/server/"]],
  ["a linked app", "LINK", [], "app"],
  ["a linked src", "LINK", ["app/"], "src"],
  ["a linked reports folder", "LINK", ["app/"], "app/reports"],
  ["a linked api reports folder", "LINK", ["app/reports/page.tsx"], "app/api/reports"],
  ["a linked lib", "LINK", ["app/"], "lib"],
  ["a linked public folder", "LINK", ["app/"], "public"],
  ["a linked worker", "LINK", ["app/"], "postgres-worker"],
];

for (const [name, code, paths, link, packageRoot = true] of refusals) {
  test(`refuses ${name}`, (t) => {
    const result = run(fixture(t, packageRoot ? ["package.json", ...paths] : paths, link));
    assertRefused(result, code);
    assert.ok(!result.stderr.includes("private-name"));
  });
}

test("refuses arguments without repeating them", (t) => {
  const result = run(fixture(t, ["package.json", "app/"]), ["private-argument"]);
  assertRefused(result, "USAGE");
  assert.ok(!result.stderr.includes("private-argument"));
});

test("does not name an unreadable route group", {
  skip: process.platform === "win32" || process.getuid?.() === 0,
}, (t) => {
  const root = fixture(t, ["package.json", "src/app/(private-name)/"]);
  const dir = join(root, "src/app/(private-name)");
  chmodSync(dir, 0);
  try {
    const result = launch(root);
    assertRefused(result, "UNREADABLE");
    assert.ok(!result.stderr.includes("private-name"));
  } finally {
    chmodSync(dir, 0o755);
  }
});

test("refuses an unreadable app folder", {
  skip: process.platform === "win32" || process.getuid?.() === 0,
}, (t) => {
  const root = fixture(t, ["package.json", "app/"]);
  const app = join(root, "app");
  chmodSync(app, 0);
  try {
    assertRefused(launch(root), "UNREADABLE");
  } finally {
    chmodSync(app, 0o755);
  }
});
