import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { review } from "./next-report.mjs";

test("Aider reviews only the chosen package and keeps saved work", (t) => {
  const root = mkdtempSync(join(tmpdir(), "aider report "));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const web = join(root, "apps/private-name");
  mkdirSync(join(root, "app"));
  mkdirSync(join(web, "src/app/reports"), { recursive: true });
  for (const pkg of [root, web]) writeFileSync(join(pkg, "package.json"), "{}");
  writeFileSync(join(web, "src/app/reports/page.tsx"), 'throw Error("private-content")');

  function check(args, status, expected) {
    const before = readdirSync(root, { recursive: true }).sort();
    const result = review(root, args);
    assert.equal(result.status, status, result.text);
    assert.match(result.text, expected);
    assert.match(result.text, /No setup authorized/);
    assert.doesNotMatch(result.text, /private-name|private-content|aider report/);
    assert.deepEqual(readdirSync(root, { recursive: true }).sort(), before);
    return result.text;
  }

  check([], 2, /Choose one package/);
  check(["."], 0, /Review \/reports /);
  const app = ["apps/private-name"];
  const plan = check(app, 0, /Keep the existing \/reports page. Review \/api\/reports /);
  assert.ok(plan.includes("src/app/api/reports/[[...path]]/route.ts"));
  check(["apps/../apps/private-name"], 2, /relative package/);
  symlinkSync(web, join(root, "alias"), "junction");
  check(["alias"], 2, /links/);
  mkdirSync(join(web, "postgres-worker/server"), { recursive: true });
  check(app, 2, /REFUSED_WORKER_UNCERTAIN/);
  for (const file of ["server/route.mjs", "check-job-input.mjs"]) {
    writeFileSync(join(web, "postgres-worker", file), 'throw Error("private-content")');
  }
  assert.doesNotMatch(check(app, 0, /Skip setup/), /Review \//);
  mkdirSync(join(web, "src/app/api/reports"), { recursive: true });
  check(app, 2, /REFUSED_OCCUPIED/);
});
