import assert from "node:assert/strict";
import test from "node:test";
import { audit } from "./audit.mjs";
import { snapshot } from "./snapshot.mjs";

test("capture keeps only attached one-way arrows and omits board content", async () => {
  const link = {
    startItem: { id: "a" },
    endItem: { id: "b" },
    style: { startStrokeCap: "none", endStrokeCap: "arrow" },
    captions: [{ content: "Review" }],
  };
  const board = {
    async *getAllConnectors() {
      yield link;
      yield { ...link, isSupported: false };
      yield { ...link, endItem: undefined };
      yield { ...link, style: { ...link.style, startStrokeCap: "stealth" } };
      yield { ...link, style: { ...link.style, endStrokeCap: "none" } };
    },
  };
  const graph = await snapshot(board, "b", "a");
  assert.deepEqual(graph, {
    start: "b",
    finish: "a",
    arrows: [["a", "b"]],
    skipped: 4,
  });
  assert.deepEqual(audit(graph), { arrows: 1, skipped: 4, connected: false });
});

test("a loop and a duplicate arrow do not create extra fallback steps", () => {
  const graph = {
    start: "a",
    finish: "e",
    arrows: ["ab", "bc", "bd", "cb", "ce", "ce", "de"].map((s) => [...s]),
    skipped: 0,
  };
  assert.deepEqual(audit(graph), {
    arrows: 7,
    skipped: 0,
    connected: true,
    singles: ["b"],
    pairs: 1,
    examples: [["c", "d"]],
  });
  const direct = audit({ ...graph, arrows: [...graph.arrows, ["a", "e"]] });
  assert.deepEqual(direct.singles, []);
  assert.equal(direct.pairs, 0);
});

test("refuse an oversized board even when every connector is skipped", async () => {
  const board = { getAllConnectors: () => Array(513).fill({}) };
  await assert.rejects(snapshot(board, "a", "b"), /at most 512/);
});

test("two independent lines count every pair but show only five", () => {
  const result = audit({
    start: "a",
    finish: "z",
    arrows: ["ab", "bc", "cd", "dz", "ae", "ef", "fz"].map((s) => [...s]),
    skipped: 0,
  });
  assert.deepEqual(result.singles, []);
  assert.equal(result.pairs, 6);
  assert.equal(result.examples.length, 5);
});
