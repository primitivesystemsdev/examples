// From the repository root, run node --test examples/own-function/sv/report.test.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("a lost SvelteKit save reply reopens only the original report", t => {
  const root = mkdtempSync(join(tmpdir(), "kit report "));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const app = join(root, "app");
  const folder = join(root, "my-report");
  cpSync(new URL("./my-report/", import.meta.url), join(app, "src/routes/my-report"), { recursive: true });
  writeFileSync(join(app, "package.json"), '{"type":"module"}');
  const input = readFileSync(new URL("../sample.json", import.meta.url));
  const sample = join(folder, "sample.json");
  const node = (cwd, args, stdin) => execFileSync(process.execPath, args, {
    cwd, input: stdin, timeout: 30_000, encoding: "utf8",
  });

  mkdirSync(folder);
  copyFileSync(new URL("../src/report.ts", import.meta.url), join(folder, "report.ts"));
  writeFileSync(sample, input);
  const cli = fileURLToPath(new URL("../../first-worker.mjs", import.meta.url));
  node(folder, [cli, "--init", "--from", "./report.ts#buildReport"]);
  const run = (...args) => JSON.parse(node(folder, ["first-job/worker.mjs", ...args], input));

  // Start a fresh process for every visit. Stand in only for the SvelteKit bindings.
  const visit = action => JSON.parse(node(app, ["--input-type=module", "-e", `
    import { registerHooks } from "node:module";
    const bindings = {
      "$app/env": "export const dev = true;",
      "@sveltejs/kit": "export const fail = (status, data) => ({status, data}); export function error(status) { throw Error(String(status)) }"
    };
    const hooks = registerHooks({ resolve(name, context, next) {
      if (!Object.hasOwn(bindings, name)) return next(name, context);
      return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(bindings[name]) };
    }});
    const { actions } = await import("./src/routes/my-report/+page.server.js");
    hooks.deregister();
    const url = new URL("http://127.0.0.1/my-report?/" + process.argv[1]);
    const request = new Request(url, { method: "POST", headers: { origin: url.origin } });
    const result = await actions[process.argv[1]]({ request, url, getClientAddress: () => url.hostname });
    console.log(JSON.stringify(process.argv[1] === "save" ? null : result));
  `, action]));

  // The generic CLI example uses the same input but a different request.
  run("request", "demo-1");
  assert.equal(run("work-checked", "demo-1").status, "succeeded");
  assert.equal(visit("check").status, 503);
  assert.deepEqual(run("summary"), { pending: 0, completed: 1 });

  visit("save"); // Discard the reply. Never submit again.
  assert.deepEqual(run("summary"), { pending: 1, completed: 1 });
  assert.match(visit("check").message, /Waiting for the worker/);
  assert.equal(run("work-checked", "latency-1").status, "succeeded");

  // A new budget must not display the older answer, even after it has finished.
  writeFileSync(sample, input.toString().replace('"budgetMs": 200', '"budgetMs": 300'));
  assert.equal(visit("check").status, 409);
  writeFileSync(sample, input);
  assert.deepEqual(visit("check"), { message: "20 requests. p95 260 ms. 2 over budget." });
  assert.deepEqual(run("summary"), { pending: 0, completed: 2 });
});
