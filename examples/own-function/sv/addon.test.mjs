// A dry run of the add-on callbacks and a real local worker. No Svelte install.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import addon from "./index.mjs";
import { workerState } from "./files/invoice.server.js";

test("next steps distinguish saved work from first setup", () => {
  const steps = page => addon.nextSteps({ options: { page } });
  const report = steps("report").join("\n");
  assert(steps("report").includes(
    "node ../report-worker/first-job/worker.mjs confirm latency-1 < ../report-worker/sample.json"
  ));
  assert.match(report, /#connect-the-saved-report/);
  assert.match(report, /#prepare-the-worker/);
  assert.doesNotMatch(report, /--init|worker\.mjs request|Save request/);
  const csv = steps("import").join("\n");
  assert.match(csv, /1\.10\.0.*stream\/approval\.mjs/);
  assert.match(csv, /1\.9\.0.*missing/);
  assert.match(csv, /#import-an-invoice-csv/);
  assert.deepEqual(addon.nextSteps(), steps("invoice"));
});

test("install once, save in one process and read in another", t => {
  const root = mkdtempSync(join(tmpdir(), "kit report "));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cwd = join(root, "app");
  const routes = join(cwd, "src/routes");
  mkdirSync(routes, { recursive: true });
  writeFileSync(join(cwd, "package.json"), '{"type":"module","private":true}');
  writeFileSync(join(routes, "+page.svelte"), "<p>Home</p>");
  const additions = [];
  const install = options => addon.run({
    options,
    dependencyVersion: name => {
      assert.equal(name, "@types/node");
      return undefined;
    },
    cwd,
    cancel: reason => assert.fail(reason),
    sv: {
      devDependency(name, version) {
        additions.push([name, version]);
      },
      file(path, edit) {
        const page = options?.page === "import" ? "csv-import"
          : options?.page === "report" ? "my-report" : "first-worker";
        assert(path.startsWith(`src/routes/${page}/`));
        mkdirSync(join(routes, page), { recursive: true });
        writeFileSync(join(cwd, path), edit(""), { flag: "wx" });
      }
    }
  });
  const checkKit = version => addon.setup({
    cwd, isKit: true, directory: { kitRoutes: "src/routes" },
    dependencyVersion: name => name === "@sveltejs/kit" ? version : undefined,
    unsupported: reason => assert.fail(reason)
  });
  assert.throws(() => checkKit("2.0.0"), /SvelteKit 3/);
  checkKit("3.7.0");
  const sibling = join(root, "invoice-worker");
  writeFileSync(sibling, "occupied");
  assert.throws(install, /existing invoice-worker/);
  assert.equal(readFileSync(sibling, "utf8"), "occupied");
  rmSync(sibling);
  const node = (dir, ...args) => execFileSync(process.execPath, args, {
    cwd: dir, encoding: "utf8", timeout: 30_000,
  });
  install();
  assert.throws(install, /unused/);
  assert.deepEqual(additions, [["@types/node", "^24.0.0"]]);
  assert.equal(readFileSync(join(routes, "+page.svelte"), "utf8"), "<p>Home</p>");

  const visit = action => JSON.parse(node(cwd, "--input-type=module", "-e", `
    import { invoice } from "./src/routes/first-worker/invoice.server.js";
    console.log(JSON.stringify(await invoice(process.argv[1] === "save")));
  `, action));
  assert.equal(workerState(cwd), "missing");
  assert.equal(visit("save").ok, false);
  assert(!existsSync(sibling));
  node(root, fileURLToPath(new URL("../../first-worker.mjs", import.meta.url)), "--init", "--example");
  assert.equal(workerState(cwd), "ready");
  assert.equal(visit("check").ok, false);
  assert.equal(visit("save").ok, true); // Lose the first reply.
  assert.match(visit("save").message, /Waiting/);
  assert.match(visit("check").message, /Waiting/);
  const worker = "../invoice-worker/first-job/worker.mjs";
  node(cwd, worker, "work-next", "--id", "svelte-demo-1");
  assert.deepEqual(visit("check"), { ok: true, message: "3 invoices total 250 cents." });
  assert.deepEqual(JSON.parse(node(cwd, worker, "work-next")), { status: "idle" });

  const options = { page: "report" };
  assert.equal(addon.options.page.default, "invoice");
  assert.throws(() => install({ page: "other" }), /Choose invoice, report or import/);
  const report = join(root, "my-report");
  writeFileSync(report, "occupied");
  assert.throws(() => install(options), /existing .*my-report/);
  assert.equal(readFileSync(report, "utf8"), "occupied");
  assert(!existsSync(join(routes, "my-report")));
  rmSync(report);
  install(options);
  for (const file of ["+page.svelte", "+page.server.js"]) {
    assert.deepEqual(readFileSync(join(routes, "my-report", file)),
      readFileSync(new URL(`./my-report/${file}`, import.meta.url)));
  }
  assert(!existsSync(report));
  assert(!existsSync(join(routes, "my-report", "invoice.server.js")));
  assert.throws(() => install(options), /unused/);

  const csv = { page: "import" };
  install(csv);
  for (const file of ["+page.svelte", "+page.server.js"]) {
    assert.deepEqual(readFileSync(join(routes, "csv-import", file)),
      readFileSync(new URL(`./csv-import/${file}`, import.meta.url)));
  }
  assert.throws(() => install(csv), /unused/);
  assert.equal(visit("check").message, "3 invoices total 250 cents.");
});
