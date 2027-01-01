import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { replay } from "./replay.mjs";

const page = execFileSync(process.execPath, [fileURLToPath(new URL("build.mjs", import.meta.url))], {
  encoding: "utf8",
});
const [, script] = page.match(/<script type="module">([\s\S]*?)<\/script>/);

test("the offline page permits just the embedded script and styles", () => {
  const [, styles] = page.match(/<style>([\s\S]*?)<\/style>/);
  for (const [directive, content] of [["style", styles], ["script", script]]) {
    const hash = createHash("sha256").update(content).digest("base64");
    assert.ok(page.includes(`${directive}-src 'sha256-${hash}'`));
  }
  assert.ok(page.includes("default-src 'none'"));
  assert.doesNotMatch(page, /<script[^>]*\ssrc=|<form\b|<iframe\b|<link\b/i);
  assert.match(page, /id="controls" hidden/);
  assert.match(page, /id="scenario">The web process stops/);
  assert.match(page, /id="worker-status" data-status="ready">Report ready/);
});

test("switching accounts after every type of reply replaces the previous result", () => {
  const ids = new Map();
  for (const [, id] of page.matchAll(/\bid="([^"]+)"/g)) {
    assert.equal(ids.has(id), false);
    ids.set(id, { dataset: {} });
  }
  const radios = [...page.matchAll(/<input type="radio" name="(\w+)" value="(\w+)"( checked)?>/g)]
    .map(([, name, value, checked]) => ({
      name, value, checked: Boolean(checked),
      addEventListener(type, fn) {
        assert.equal(type, "change");
        this.change = fn;
      },
    }));
  const group = name => radios.filter(radio => radio.name === name);
  const select = (name, value) => {
    const options = group(name);
    for (const radio of options) radio.checked = radio.value === value;
    options.find(radio => radio.checked).change();
  };
  const get = id => ids.get(id);
  runInNewContext(script, { document: {
    getElementById: get,
    querySelectorAll: selector => group(selector.match(/^input\[name="(\w+)"\]$/)[1]),
  } });
  assert.equal(get("controls").hidden, false);
  assert.equal(get("scenario").hidden, true);
  assert.equal(get("receipt").textContent, replay("restart", "same").receipt);
  assert.equal(get("callback-status").dataset.status, "lost");
  for (const stage of ["normal", "restart", "lost"]) {
    select("stage", stage);
    for (const account of ["same", "different", "same"]) {
      select("account", account);
      const expected = replay(stage, account);
      assert.equal(get("next").textContent, expected.next);
      assert.equal(get("receipt").textContent, expected.receipt);
      for (const key of ["callback", "worker"]) {
        assert.equal(get(key + "-status").dataset.status, expected[key].status);
        for (const [i, step] of expected[key].steps.entries()) {
          assert.equal(get(`${key}-${i}`).textContent, step);
        }
      }
      if (account === "different") {
        assert.match(get("summary").textContent, /404/);
        for (const cell of ids.values()) assert.doesNotMatch(cell.textContent ?? "", /five|two discrepancies/);
      }
    }
  }
});
