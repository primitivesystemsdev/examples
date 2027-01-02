import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, posix } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { fitNextReport } from "./plan-route.mjs";

const templates = Object.freeze(Object.fromEntries(
  ["route.ts", "client.ts", "NovemberReport.tsx"].map(name =>
    [name, readFileSync(new URL(name, import.meta.url), "utf8")]),
));

const script = fileURLToPath(new URL("./plan-route.mjs", import.meta.url));
const cli = fileURLToPath(new URL("../first-worker.mjs", import.meta.url));
const jsonArgs = ["--plan-next-report", "--json"];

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

// Keep cwd changes synchronous and restore the runner's directory even on a failed assertion.
function fit(root, input = templates) {
  const before = snapshot(root);
  const previous = process.cwd();
  try {
    process.chdir(root);
    return fitNextReport(input);
  } finally {
    process.chdir(previous);
    assert.deepEqual(snapshot(root), before);
  }
}

function launch(root, args = [], entry = script, env = {}) {
  const result = spawnSync(process.execPath, [entry, ...args], {
    cwd: root, encoding: "utf8", env, timeout: 10000,
  });
  assert.ifError(result.error);
  for (const secret of [basename(root), dirname(entry)]) {
    assert.ok(!(result.stdout + result.stderr).includes(secret), "output contains a local path");
  }
  return result;
}

function run(root, args, entry, env) {
  const before = snapshot(root);
  const result = launch(root, args, entry, env);
  assert.deepEqual(snapshot(root), before);
  return result;
}

function readRecord(result, status) {
  assert.equal(result.stderr, "");
  assert.equal(result.status, status);
  assert.match(result.stdout, /^[^\n]+\n$/);
  return JSON.parse(result.stdout);
}

const held = {
  stop: true,
  setupAuthorized: false,
  recovery: "Keep any original worker, database and report path. " +
    "After a lost reply, confirm the saved request there and do not submit again.",
};

function refusedRecord(code, message) {
  return {
    schemaVersion: 1, ok: false, code: `REFUSED_${code}`, message,
    layout: null, workerStatus: "unknown", nextStep: "REVIEW_BY_HAND", ...held,
  };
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

  test(`prints one JSON record for ${expected.name}`, (t) => {
    const root = fixture(t, ["package.json", ...expected.paths]);
    const parent = posix.dirname(expected.route);
    const toLib = posix.relative(parent, expected.lib);
    const toWorker = posix.relative(parent, "postgres-worker");
    const moved = expected.mount === "/api/reports";
    const app = expected.lib === "lib" ? "app" : "src/app";
    const result = run(root, jsonArgs, cli);
    assert.deepEqual(readRecord(result, 0), {
      schemaVersion: 1, ok: true, code: expected.code, layout: app,
      workerStatus: "missing", nextStep: "REVIEW_BEFORE_SETUP",
      route: expected.route, panel: `${app}/NovemberReport.tsx`, client: `${expected.lib}/order-report.ts`,
      access: `${expected.lib}/report-access.ts`, reportPath: expected.mount,
      routeImports: [
        `import { authorizedReportOwner, pool, reportOrigin } from "${toLib}/report-access";`,
        `import { handleReportRequest } from "${toWorker}/server/route.mjs";`,
        ...(moved ? [`import { reportPath } from "${toLib}/order-report";`] : []),
      ],
      passReportPath: moved,
      review: [
        "The report app and worker must use the same PostgreSQL primary and access checks.",
        "Check basePath, trailingSlash, pageExtensions, redirects, rewrites and middleware or proxy.",
        ...(moved ? ["Stop if the client does not export reportPath."] : []),
      ],
      ...held,
    });
    assert.equal(run(root, ["--json"]).stdout, result.stdout);
    assert.equal(run(root, jsonArgs, cli).stdout, result.stdout);

    const text = run(root, ["--plan-next-report"], cli);
    assert.equal(text.status, 0);
    assert.equal(text.stderr, "");
    assert.equal(text.stdout, run(root).stdout);
  });

  test(`fits inactive templates for ${expected.name}`, (t) => {
    const root = fixture(t, ["package.json", ...expected.paths]);
    const parent = posix.dirname(expected.route);
    const toLib = posix.relative(parent, expected.lib);
    const toWorker = posix.relative(parent, "postgres-worker");
    const moved = expected.mount === "/api/reports";
    const panel = expected.lib === "lib" ? "app/NovemberReport.tsx" : "src/app/NovemberReport.tsx";

    // Match the complete source, including every session, origin and owner check.
    let route = templates["route.ts"]
      .replace("app/reports/[[...path]]/route.ts", expected.route)
      .replace("../../../lib/report-access", `${toLib}/report-access`)
      .replace("../../../postgres-worker/", `${toWorker}/`);
    if (moved) {
      route = route.replace("\n\nexport const runtime",
        `\nimport { reportPath } from "${toLib}/order-report";\n\nexport const runtime`)
        .replace("request, owner, pool)", "request, owner, pool, reportPath)");
    }
    const client = templates["client.ts"].replace(
      'export const reportPath: "/reports" | "/api/reports" = "/reports";',
      `export const reportPath: "/reports" | "/api/reports" = "${expected.mount}";`,
    );
    assert.deepEqual(fit(root), {
      ok: true,
      templates: { "route.ts": route, "client.ts": client, "NovemberReport.tsx": templates["NovemberReport.tsx"] },
      route: expected.route, panel, client: `${expected.lib}/order-report.ts`,
      access: `${expected.lib}/report-access.ts`, reportPath: expected.mount,
    });
  });
}

test("unrelated route groups leave both plans and all imports unchanged", (t) => {
  for (const [app, extra] of [["app", []], ["src/app", ["src/app/reports/page.tsx"]]]) {
    const paths = ["package.json", `${app}/`, ...extra];
    const plainRoot = fixture(t, paths);
    const groupedRoot = fixture(t, [
      ...paths, `${app}/(marketing)/page.tsx`, `${app}/(private-name)/(landing)/(content)/news/[slug]/page.tsx`,
    ]);
    const plain = run(plainRoot);
    const grouped = run(groupedRoot);
    assert.equal(fit(groupedRoot).ok, true);
    assert.deepEqual(fit(groupedRoot), fit(plainRoot));
    assert.equal(plain.status, 0);
    assert.equal(grouped.status, 0);
    assert.equal(grouped.stderr, "");
    assert.equal(grouped.stdout, plain.stdout);
  }
});

test("a grouped feed.xml route plans like the same route directly under app", (t) => {
  for (const [app, extra, reportPath] of [
    ["app", [], "/reports"], ["src/app", ["src/app/reports/page.tsx"], "/api/reports"],
  ]) {
    const [direct, grouped] = ["", "(marketing)/"].map(prefix =>
      fit(fixture(t, ["package.json", ...extra, `${app}/${prefix}feed.xml/route.ts`])));
    assert.equal(direct.reportPath, reportPath);
    assert.deepEqual(grouped, direct);
  }
  for (const name of ["reports.csv", "Reports.v2", "api.v1", "(.)reports", "(...)reports", "[[...slug]]"]) {
    const result = fit(fixture(t, ["package.json", `app/(private-name)/${name}/`]));
    assert.equal(result.ok, false, name);
    assert.match(result.message, /^REFUSED_UNCERTAIN_ROUTE\n/, name);
    assert.ok(!result.message.includes("private-name"));
  }
});

test("one grouped reports page matches a direct page exactly", (t) => {
  const workerFiles = ["postgres-worker/server/route.mjs", "postgres-worker/check-job-input.mjs"];
  for (const [app, group, page] of [["app", "(dashboard)", "page.tsx"], ["src/app", "(team)", "page.jsx"]]) {
    for (const worker of [[], workerFiles]) {
      const roots = ["", `${group}/`].map(prefix => fixture(t, [
        "package.json", `${app}/${prefix}reports/${page}`, `${app}/api/health/route.ts`,
        `${app}/(marketing)/(landing)/(content)/news/[slug]/page.tsx`, ...worker,
      ]));
      const [directFit, groupedFit] = roots.map(root => fit(root));
      assert.equal(directFit.ok, worker.length === 0);
      assert.deepEqual(groupedFit, directFit);
      for (const args of worker.length ? [jsonArgs] : [jsonArgs, ["--plan-next-report"]]) {
        const [direct, grouped] = roots.map(root => run(root, args, cli));
        for (const key of ["status", "stdout", "stderr"]) assert.equal(grouped[key], direct[key]);
        assert.equal(grouped.status, 0);
        assert.match(grouped.stdout, worker.length ? /"nextStep":"REVIEW_EXISTING_WORKER"/ : /PLAN_API_REPORTS/);
      }
    }
  }
  for (const page of ["page.js", "page.ts"]) {
    assert.equal(fit(fixture(t, ["package.json", `app/(team)/reports/${page}`])).reportPath, "/api/reports");
  }
});

const privateReports = "app/(private-name)/reports";
const privatePage = `${privateReports}/page.tsx`;

test("one calculation under a grouped reports page preserves the plan and inactive templates", (t) => {
  for (const [app, calculation] of [["app", "[id]/report.mts"], ["src/app", "[teamId]/sales-total.mts"]]) {
    const reports = `${app}/(dashboard)/reports`;
    const paths = ["package.json", `${app}/(public)/feed.xml/route.ts`, `${reports}/page.tsx`];
    const plain = fixture(t, paths);
    const root = fixture(t, [...paths, `${reports}/${calculation}`]);
    const expected = fit(plain);
    assert.equal(expected.reportPath, "/api/reports");
    assert.deepEqual(fit(root), expected);
    const plan = readRecord(run(root, jsonArgs, cli), 0);
    assert.deepEqual(plan, readRecord(run(plain, jsonArgs, cli), 0));
    assert.equal(plan.code, "PLAN_API_REPORTS");
    assert.equal(plan.setupAuthorized, false);

    const before = snapshot(root);
    const setup = launch(root, ["--init", "--postgres", "--nextjs", "--fit-app"], cli);
    assert.equal(setup.status, 0, setup.stderr);
    assert.equal(setup.stderr, "");
    for (const [name, source] of Object.entries(expected.templates)) {
      assert.equal(readFileSync(join(root, "postgres-worker/nextjs", name + ".template"), "utf8"), source);
    }
    assert.deepEqual(snapshot(root).filter(({ path }) => !path.startsWith("postgres-worker")), before);
    assert.equal(readRecord(run(root, jsonArgs, cli), 0).nextStep, "REVIEW_EXISTING_WORKER");
    assert.match(fit(root).message, /^REFUSED_WORKER_EXISTS\n/);
  }
});

test("a grouped calculation cannot hide a route, link or competing path", (t) => {
  const param = `${privateReports}/[id]`;
  const calc = `${param}/report.mts`;
  const ambiguous = [
    ...["page.mts", "route.mts", "layout.mts", "not-found.mts", "icon.mts", "icon2.mts", "robots.mts",
      "opengraph-image.mts", "sitemap.mts", "Report.mts", "report.MTS", "report.ts", "report.mjs",
      "report.test.mts", "report.mts/", "(more)/report.mts", "@slot/report.mts", "(..)api/route.ts"]
      .map(name => [`${param}/${name}`]),
    ...["[...id]", "[[...id]]", "(.)[id]", "@id", "(id)", "requests", "%5Bid%5D"]
      .map(name => [`${privateReports}/${name}/report.mts`]),
    ...[`${param}/page.tsx`, `${param}/route.ts`, `${param}/total.mts`, `${privateReports}/[other]/report.mts`,
      "app/(other)/(inner)/api/reports/route.ts", "app/api/(team)/reports/route.ts", "app/api/[name]/route.ts"]
      .map(path => [calc, path]),
  ];
  for (const [code, paths, link] of [
    ...ambiguous.map(paths => ["UNCERTAIN_ROUTE", paths]),
    ["LINK", [], param], ["LINK", [], calc], ["LINK", [calc], `${param}/extra.mts`],
    ["OCCUPIED", [calc, "app/api/reports/"]], ["OCCUPIED", [calc, "public/api/reports"]],
  ]) {
    const result = fit(fixture(t, ["package.json", privatePage, ...paths], link));
    assert.equal(result.ok, false, `${paths} ${link}`);
    assert.equal(result.message.split("\n")[0], `REFUSED_${code}`, `${paths} ${link}`);
    assert.ok(!result.message.includes("private-name"));
  }
  const root = fixture(t, ["package.json", privatePage, calc, `${param}/route.ts`]);
  const setup = run(root, ["--init", "--postgres", "--nextjs", "--fit-app"], cli);
  assertRefused(setup, "UNCERTAIN_ROUTE");
  assert.deepEqual(readRecord(run(root, jsonArgs, cli), 2), refusedRecord("UNCERTAIN_ROUTE", setup.stderr.split("\n")[1]));
});

test("refuses ambiguous grouped reports and keeps the other checks", (t) => {
  const uncertain = [
    ...["", "route.ts", "Page.tsx", "page.TSX", "page.mdx", "page.tsx/", "[[...path]]/page.tsx"]
      .map(name => [`${privateReports}/${name}`]),
    ...["route.ts", "layout.tsx", "page.js", "notes.csv", "monthly/", "[id]/", "[...slug]/", "[[...path]]/", "(list)/", "@modal/"]
      .map(name => [privatePage, `${privateReports}/${name}`]),
    ...["app/reports/", "app/reports/page.tsx", "app/(other)/reports/page.tsx", "app/(private-name)/api/",
      "app/(other)/api/", "app/(other)/[slug]/", "app/[...slug]/", "app/api/(v1)/", "app/api/[slug]/", "app/api/[...slug]/"]
      .map(path => [privatePage, path]),
    ["app/(private-name)/Reports/page.tsx"],
    ["app/(outer)/(private-name)/reports/page.tsx"],
  ];
  for (const [code, paths, link] of [
    ...uncertain.map(paths => ["UNCERTAIN_ROUTE", paths]),
    ...["app/api/reports/", "public/api/reports", "app/NovemberReport.tsx", "lib/order-report.ts"]
      .map(path => ["OCCUPIED", [privatePage, path]]),
    ["WORKER_UNCERTAIN", [privatePage, "postgres-worker/server/"]],
    ["LINK", [], privateReports],
    ["LINK", [], privatePage],
    ...[`${privateReports}/private-name.csv`, "app/reports", "app/api/reports"].map(link => ["LINK", [privatePage], link]),
  ]) {
    const result = fit(fixture(t, ["package.json", ...paths], link));
    assert.equal(result.ok, false, `${paths} ${link}`);
    assert.equal(result.message.split("\n")[0], `REFUSED_${code}`, `${paths} ${link}`);
    assert.ok(!result.message.includes("private-name"));
  }
});

test("the parameter folder and its calculation both count toward the shared entry limit", (t) => {
  const paths = ["package.json", privatePage, `${privateReports}/[id]/report.mts`];
  const [allowed, refused] = [252, 253].map(length => fit(fixture(t, [
    ...paths, ...Array.from({ length }, (_, i) => `app/(other)/p${i}/`),
  ])));
  assert.equal(allowed.reportPath, "/api/reports");
  assert.match(refused.message, /^REFUSED_UNCERTAIN_ROUTE\nRoute groups exceed the inspection limit/);
});

test("a grouped reports page shares the entry and group limits", (t) => {
  // The reports folder and its page use two of the 256 entries.
  for (const [count, path] of [[254, i => `app/(other)/p${i}/`], [15, i => `app/(other-${i})/`]]) {
    const [allowed, refused] = [count, count + 1].map(length =>
      fit(fixture(t, ["package.json", privatePage, ...Array.from({ length }, (_, i) => path(i))])));
    assert.equal(allowed.reportPath, "/api/reports");
    assert.match(refused.message, /^REFUSED_UNCERTAIN_ROUTE\nRoute groups exceed the inspection limit/);
  }
});

test("fitting refuses incomplete or changed sources without exposing their contents", (t) => {
  const root = fixture(t, ["package.json", "src/app/reports/page.tsx"]);
  const refused = {
    ok: false,
    message: "REFUSED_TEMPLATE_DRIFT\nExpected the original Next.js route, client and panel templates.",
  };
  for (const name of Object.keys(templates)) {
    const { [name]: original, ...rest } = templates;
    assert.deepEqual(fit(root, rest), refused);
    assert.deepEqual(fit(root, { ...rest, [name]: original + "// private-value\n" }), refused);
  }
  assert.deepEqual(fit(root, { ...templates, extra: "" }), refused);
  assert.deepEqual(fit(root, { ...templates, "route.ts": templates["route.ts"].replace("!==", "===") }), refused);
  assert.deepEqual(fit(root, { ...templates, get "client.ts"() { assert.fail("read an accessor"); } }), refused);
  assert.deepEqual(fit(root, null), refused);
});

test("keeps an existing worker but refuses to fit a new one", (t) => {
  const root = fixture(t, [
    "package.json", "app/", "postgres-worker/server/route.mjs", "postgres-worker/check-job-input.mjs",
  ]);
  const result = run(root);
  assert.deepEqual(fit(root), {
    ok: false, message: "REFUSED_WORKER_EXISTS\nKeep the existing postgres-worker and its saved requests.",
  });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /^Worker {2}postgres-worker\/ \(found, review and keep it\)$/m);
  const record = readRecord(run(root, jsonArgs, cli), 0);
  assert.equal(record.code, "PLAN_REPORTS");
  assert.equal(record.workerStatus, "existing");
  assert.equal(record.nextStep, "REVIEW_EXISTING_WORKER");
  assert.equal(record.setupAuthorized, false);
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
    const root = fixture(t, packageRoot ? ["package.json", ...paths] : paths, link);
    const result = run(root);
    assert.deepEqual(fit(root), { ok: false, message: result.stderr.split("\n").slice(0, 2).join("\n") });
    assertRefused(result, code);
    assert.ok(!result.stderr.includes("private-name"));
    const json = run(root, jsonArgs, cli);
    assert.deepEqual(readRecord(json, 2), refusedRecord(code, result.stderr.split("\n")[1]));
    assert.ok(!json.stdout.includes("private-name"));
    const text = run(root, ["--plan-next-report"], cli);
    assertRefused(text, code);
    assert.equal(text.stderr, result.stderr);
  });
}

test("refuses reversed, repeated and mixed plan flags before checking the layout", (t) => {
  const root = fixture(t, []);
  for (const args of [
    ["--json", "--plan-next-report"],
    ["--plan-next-report", "--plan-next-report"],
    [...jsonArgs, "--json"],
    [...jsonArgs, "--plan-next-report"],
    ["--plan-next-report", "--separate-state"],
    [...jsonArgs, "--separate-state"],
    [...jsonArgs, "--separate-state", "--separate-state"],
    ["--separate-state", ...jsonArgs],
    ["--plan-next-report", "--separate-state", "--json"],
    [...jsonArgs, "--fit-app"],
    [...jsonArgs, "private-argument"],
    ["--init", "--postgres", "--nextjs", "--fit-app", ...jsonArgs],
    ["--try-function", "./report.ts#build", "--run-trusted", "--timing", ...jsonArgs],
  ]) {
    const result = run(root, args, cli);
    assertRefused(result, "USAGE");
    assert.equal(result.stderr, "REFUSED_USAGE\nRun --plan-next-report from your Next.js package root. Only --json may follow it.\n");
  }
  assertRefused(run(root, ["--json", "--json"]), "USAGE");
});

test("reports a changed npm directory in both plan modes", (t) => {
  const root = fixture(t, ["package.json", "app/"]);
  const env = { npm_lifecycle_event: "npx", INIT_CWD: tmpdir() };
  assert.deepEqual(readRecord(run(root, jsonArgs, cli, env), 2), refusedRecord(
    "WORKSPACE", "npm changed directories. Use the app package root with workspaces disabled.",
  ));
  assertRefused(run(root, ["--plan-next-report"], cli, env), "WORKSPACE");
});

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
    assert.deepEqual(readRecord(launch(root, jsonArgs, cli), 2),
      refusedRecord("UNREADABLE", "Could not inspect a route group."));
  } finally {
    chmodSync(dir, 0o755);
  }
  const reports = join(dir, "reports");
  mkdirSync(reports, { mode: 0 });
  try {
    const result = launch(root);
    assertRefused(result, "UNREADABLE");
    assert.ok(!result.stderr.includes("private-name"));
  } finally {
    chmodSync(reports, 0o755);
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
    assert.deepEqual(readRecord(launch(root, jsonArgs, cli), 2),
      refusedRecord("UNREADABLE", "Could not list app."));
  } finally {
    chmodSync(app, 0o755);
  }
});
