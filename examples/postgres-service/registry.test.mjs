import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { posix } from "node:path";
import test from "node:test";

const root = new URL("../../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");
const { items } = JSON.parse(await read("registry.json"));
const { files } = items.find(({ name }) => name === "postgres-worker");
const sources = new Map(files.map(({ target, path }) => [target, path]));
const server = "~/postgres-worker/server";
const relativeImport = /\b(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g;

test("postgres-worker installs the service and guide beside its README", () => {
  assert.equal(sources.size, files.length, "Each target must be unique.");
  for (const { target, type } of files) {
    assert.equal(type, "registry:file", target);
    assert.ok(posix.normalize(target).startsWith("~/postgres-worker/"), target);
  }
  assert.equal(sources.get(`${server}/service.mjs`), "examples/postgres-service/service.mjs");
  assert.equal(sources.get(`${server}/SERVICE.md`), "examples/postgres-service/SERVICE.md");
  assert.equal(sources.get(`${server}/README.md`), "examples/postgres-worker/README.md");
});

test("the installed service leaves only pool.mjs for the app to supply", async () => {
  // Follow imports by installed target. The loop also visits modules added to the Set.
  const modules = new Set([`${server}/service.mjs`]);
  const missing = [];
  for (const target of modules) {
    const path = sources.get(target);
    if (!path) {
      missing.push(target);
      continue;
    }
    for (const [, specifier] of (await read(path)).matchAll(relativeImport)) {
      modules.add(posix.join(posix.dirname(target), specifier));
    }
  }
  assert.deepEqual(missing, [`${server}/pool.mjs`]);
});
