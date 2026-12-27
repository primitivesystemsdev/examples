import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { timeline } from "./timing.mjs";
import { watchForecast } from "../../examples/hono-forecast/watch.mjs";

const run = (finishMs, reopenMs = 0, lostReply = false) => timeline({ finishMs, reopenMs, lostReply });
const getTimes = ({ events }) => events.filter((e) => e.method === "GET").map((e) => e.atMs);

test("a lost reply still leaves one saved approval to find with GET", () => {
  assert.deepEqual(run(3000, 5000, true), {
    events: [
      { method: "POST", atMs: 0, code: 202, received: false },
      { method: "GET", atMs: 5000, code: 200, received: true },
    ],
    clientOutcome: "succeeded",
    savedJobs: 1,
    serverFinishedAtMs: 3000,
    lastCheckMs: 5000,
    resultSeenAtMs: 5000,
  });
});

test("losing the reply changes only whether the POST reply was received", () => {
  for (const [finishMs, reopenMs] of [[3000, 5000], [2500, 0], [120_000, 0]]) {
    const normal = run(finishMs, reopenMs);
    const lost = run(finishMs, reopenMs, true);
    assert.equal(normal.events[0].received, true);
    assert.equal(lost.events[0].received, false);
    lost.events[0].received = true;
    assert.deepEqual(lost, normal);
  }
});

test("a result is visible at its finish time, or at the next poll if 1 ms late", () => {
  const polls = [0, 1000, 3000, 7000, 15_000];
  const reopenMs = 500;
  polls.forEach((offset, i) => {
    const atMs = reopenMs + offset;
    const onTime = run(atMs, reopenMs);
    assert.equal(onTime.resultSeenAtMs, atMs);
    assert.deepEqual(getTimes(onTime), polls.slice(0, i + 1).map((ms) => reopenMs + ms));

    const late = run(atMs + 1, reopenMs);
    const next = polls[i + 1];
    assert.equal(late.serverFinishedAtMs, atMs + 1);
    assert.equal(late.resultSeenAtMs, next === undefined ? null : reopenMs + next);
  });
});

test("finishing 1 ms after the last poll leaves the client pending", () => {
  const result = run(15_001);
  assert.deepEqual(getTimes(result), [0, 1000, 3000, 7000, 15_000]);
  assert.deepEqual(result.events.map((e) => e.code), [202, 202, 202, 202, 202, 202]);
  assert.equal(result.clientOutcome, "pending");
  assert.equal(result.savedJobs, 1);
  assert.equal(result.lastCheckMs, 15_000);
  assert.equal(result.resultSeenAtMs, null);
});

test("accepts the input limits", () => {
  assert.equal(run(1, 0).resultSeenAtMs, 1000);
  assert.deepEqual(getTimes(run(1, 120_000)), [120_000]);
  assert.equal(run(120_000, 120_000).resultSeenAtMs, 120_000);
  assert.equal(run(120_000, 119_999).resultSeenAtMs, 120_999);
});

test("rejects invalid input", () => {
  for (const finishMs of [0, 120_001, 1.5, NaN, "1", undefined]) {
    assert.throws(() => timeline({ finishMs, reopenMs: 0, lostReply: false }), RangeError);
  }
  for (const reopenMs of [-1, 120_001, 0.5, NaN, "0", undefined]) {
    assert.throws(() => timeline({ finishMs: 1, reopenMs, lostReply: false }), RangeError);
  }
  for (const lostReply of [0, "false", undefined]) {
    assert.throws(() => timeline({ finishMs: 1, reopenMs: 0, lostReply }), TypeError);
  }
});

test("the Hono client makes the same checks as the page", async t => {
  let now = 0;
  // Make the client's pauses advance a test clock. Individual reads return immediately.
  t.mock.method(globalThis, "setTimeout", (fn, ms) => setImmediate(() => {
    now += ms;
    fn();
  }));
  t.mock.method(globalThis, "clearTimeout", clearImmediate);

  for (const reopenMs of [0, 1000, 2000, 12000]) {
    for (const finishMs of [1, 1000, 2000, 3000, 4000, 7000, 7001, 15000, 15001, 23000, 45000]) {
      now = reopenMs;
      const reads = [];
      const outcome = await watchForecast(async () => {
        const done = now >= finishMs;
        const status = done ? 200 : 202;
        reads.push({ method: "GET", atMs: now, code: status, received: true });
        return Response.json(done
          ? { status: "succeeded", result: { stockoutPercent: 6.23 } }
          : { status: "pending" }, { status });
      });
      const model = run(finishMs, reopenMs, true);
      assert.deepEqual(model.events.slice(1), reads);
      assert.equal(model.clientOutcome, outcome.status);
    }
  }
});

const buildPath = fileURLToPath(new URL("build.mjs", import.meta.url));
const html = execFileSync(process.execPath, [buildPath], { encoding: "utf8" });

class FakeElement {
  textContent = "";
  children = [];
  attributes = new Map();
  listeners = new Map();
  constructor(tag = "") {
    this.hidden = /\shidden\b/.test(tag);
    this.checked = /\schecked\b/.test(tag);
    this.value = tag.match(/\svalue="([^"]*)"/)?.[1] ?? "";
  }
  get lastElementChild() { return this.children.at(-1) ?? null; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  addEventListener(type, listener) { this.listeners.set(type, listener); }
  fire(type) { this.listeners.get(type)(); }
}

// Run the built script. The context has no fetch, timers or other browser APIs.
function openPage() {
  const elements = new Map();
  for (const [tag, id] of html.matchAll(/<\w[^>]*\sid="([^"]+)"[^>]*>/g)) {
    elements.set(id, new FakeElement(tag));
  }
  const get = id => elements.get(id) ?? null;
  get("resource").textContent = html.match(/<code id="resource">([^<]+)<\/code>/)[1];
  const document = { getElementById: get, createElement: () => new FakeElement() };
  const script = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
  vm.runInNewContext('"use strict";\n' + script, { document });
  const rows = () => get("trace").children.map(row => row.children.map(cell => cell.textContent).join(" | "));
  return { get, rows };
}

test("one manual GET finds the same forecast after five pending checks", () => {
  const { get, rows } = openPage();
  assert.equal(get("demo").hidden, false);
  assert.equal(get("manualAction").hidden, true);
  get("slow").fire("click");
  assert.equal(get("manualAction").hidden, false);
  const slow = [
    "0 s | POST | 202 · Pending",
    ...[2, 3, 5, 9, 17].map(seconds => seconds + " s | GET | 202 · Pending"),
  ];
  assert.deepEqual(rows(), slow);
  const button = get("manualAction").lastElementChild;
  assert.equal(button.type, "button");
  assert.match(button.textContent, /Simulate.*GET.*23 s/);
  button.fire("click");
  button.fire("click");
  assert.deepEqual(rows(), [...slow, "23 s | GET | 200 · Done"]);
  assert.equal(button.getAttribute("aria-disabled"), "true");
  assert.match(get("answer").textContent, /23 s/);
  assert.ok(get("detail").textContent.includes("/forecasts/november"));
  assert.match(get("detail").textContent, /200/);
});

test("changing a trace discards its manual check, even if the next trace is pending", () => {
  const { get, rows } = openPage();
  const actions = get("manualAction");
  for (const id of ["finish", "reopen", "drop", "slow", "lost", "late"]) {
    get("slow").fire("click");
    const previous = actions.lastElementChild;
    if (id === "finish") get(id).value = "24";
    if (id === "reopen") get(id).value = "1";
    if (id === "drop") get(id).checked = true;
    get(id).fire(["slow", "lost", "late"].includes(id) ? "click" : "input");

    const before = rows();
    previous.fire("click");
    assert.deepEqual(rows(), before, id);
    assert.equal(actions.hidden, id === "lost" || id === "late");
    if (!actions.hidden) {
      actions.lastElementChild.fire("click");
      assert.equal(rows().at(-1), (id === "finish" ? "24" : "23") + " s | GET | 200 · Done");
      if (id === "drop") assert.equal(rows()[0], "0 s | POST | Reply lost");
    }

    get("finish").value = "17";
    get("reopen").value = "2";
    get("reopen").fire("input");
    assert.equal(actions.hidden, true); // Ready at the fifth automatic check.
    assert.equal(rows().length, 6);
    assert.equal(rows().at(-1), "17 s | GET | 200 · Done");
  }
});
