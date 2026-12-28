// Prepare only the real job, the route's validator and their two locked runtime packages.
// Keep npm installation a separate, explicit step in the new directory.
import assert from "node:assert/strict";
import { hash } from "node:crypto";
import { copyFile, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { homedir } from "node:os";

const root = import.meta.dirname;

async function prepare() {
  const lock = JSON.parse(await readFile(join(root, "package-lock.json"), "utf8"));
  const dependencies = {};
  const pkg = { private: true, type: "module", dependencies };
  const packages = { "": pkg };
  for (const name of ["@primitivesystems/sdk", "zod"]) {
    const path = "node_modules/" + name;
    dependencies[name] = lock.packages[""].dependencies[name];
    packages[path] = lock.packages[path];
    assert(dependencies[name] && packages[path]?.integrity);
  }
  const dir = await mkdtemp(join(homedir(), "inventory-"));
  await writeFile(join(dir, "package.json"), JSON.stringify(pkg, null, 2));
  const localLock = { lockfileVersion: 3, packages };
  await writeFile(join(dir, "package-lock.json"), JSON.stringify(localLock, null, 2));
  for (const file of ["inventory.ts", "inventory-report.ts"])
    await copyFile(join(root, "../jobs", file), join(dir, file));
  const validator = join(root, "app/api/forecasts/validate.ts");
  await copyFile(validator, join(dir, "validate.ts"));
  await copyFile(import.meta.filename, join(dir, "preview-report.mjs"));
  console.log(dir);
}

async function run() {
  const { default: job } = await import("./inventory-report.ts");
  const { validateInventory } = await import("./validate.ts");
  const input = job.input.parse({
    seed: 41, stock: 300, trials: 100000, monthly: true,
  });
  const chunks = [];
  const result = await job.run(input, {
    signal: new AbortController().signal,
    progress: async () => {},
    artifacts: {
      async put(name, body, type) {
        assert.equal(name, "inventory.csv");
        assert.equal(type, "text/csv");
        assert.equal(chunks.length, 0);
        for await (const chunk of body) {
          chunks.push(Buffer.from(chunk));
        }
        return { id: "local" };
      },
    },
  });
  assert.equal(result.artifactId, "local");
  const bytes = Buffer.concat(chunks);
  validateInventory(bytes, input);
  const sha256 = hash("sha256", bytes);
  // A different seed can produce valid rows. Require the documented sample too.
  assert.equal(
    sha256,
    "4ad1b9b690d836594eed069cf77d27306a7ef80ee8cf0929b807964f23217021",
    "The CSV does not match the documented stock simulation.",
  );
  const path = join(root, "inventory.csv");
  await writeFile(path, bytes, { flag: "wx", mode: 0o600 });
  const receipt = { mode: "local", rows: input.trials, bytes: bytes.length, sha256 };
  console.log(JSON.stringify(receipt));
}

if (process.argv.length === 3 && process.argv[2] === "--prepare") await prepare();
else if (process.argv.length === 3 && process.argv[2] === "--run") await run();
else throw Error("Use --prepare in the checkout or --run on the prepared copy.");
