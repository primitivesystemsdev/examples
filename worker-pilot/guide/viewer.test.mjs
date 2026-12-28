// Run the built page's own script against a minimal DOM stub.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const build = fileURLToPath(new URL("build.mjs", import.meta.url));
const html = execFileSync(process.execPath, [build], { encoding: "utf8" });
const script = html.match(/<script type="module">(.*)<\/script>/s)[1];
const markup = html.replace(script, () => "");

const SAMPLE = "0,45000\n0,30000\n0,18000\n5000,12000\n10000,10000\n10000,15000\n";
// Different timings with the same counts as SAMPLE at two slots and 60 seconds.
const DISTINCT = "7001,45123\n7001,30456\n7001,18789\n12007,12345\n17011,10987\n17011,15432\n";
const SMALLEST = /Smallest slot count/;
const TOO_LONG = /At least one job runs longer than the deadline/;
const NO_FIT = /no slot count from 1 to 64/;
const OFF_LIMITS = ["fetch", "XMLHttpRequest", "navigator", "localStorage", "sessionStorage", "indexedDB"];
let loads = 0;

class StubElement extends EventTarget {
  hidden = false;
  value = "";
  textContent = "";
  style = {};
  children = [];
  attributes = {};
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute(name, value) { this.attributes[name] = value; }
  focus() {}
}

function setGlobal(t, name, descriptor) {
  const original = Object.getOwnPropertyDescriptor(globalThis, name);
  t.after(() => {
    if (original) Object.defineProperty(globalThis, name, original);
    else delete globalThis[name];
  });
  Object.defineProperty(globalThis, name, { ...descriptor, configurable: true });
}

async function openPage(t) {
  const elements = new Map();
  for (const [tag, id] of markup.matchAll(/<[a-z][^>]*\sid="([^"]+)"[^>]*>/g)) {
    elements.set(id, Object.assign(new StubElement(), { hidden: /\shidden[\s>]/.test(tag) }));
  }
  const touched = [];
  setGlobal(t, "document", {
    value: { getElementById: id => elements.get(id) ?? null, createElement: () => new StubElement() },
  });
  for (const name of OFF_LIMITS) {
    setGlobal(t, name, { get() { touched.push(name); return undefined; } });
  }
  // A new comment gives each load its own copy of the module.
  loads += 1;
  await import(`data:text/javascript;base64,${Buffer.from(`${script}\n// ${loads}`).toString("base64")}`);
  const element = id => elements.get(id);
  const page = {
    element,
    touched,
    plan: () => element("plan-text").textContent,
    click: id => element(id).dispatchEvent(new Event("click")),
    type(id, value) {
      element(id).value = value;
      element(id).dispatchEvent(new Event("input"));
    },
    replay(text) {
      page.type("timings", text);
      page.click("use-custom");
    },
  };
  return page;
}

function expectPlan(page, { jobs, late, slots, deadline, finding }) {
  assert.equal(page.element("plan").hidden, false);
  assert.equal(page.element("agent").hidden, true);
  assert.equal(page.element("agent-prompt").textContent, "");
  const plan = page.plan();
  const facts = `- Jobs: ${jobs}\n- Late jobs: ${late}\n- Slots: ${slots}\n- Deadline: ${deadline} s\n- `;
  assert.ok(plan.includes(facts), plan);
  for (const pattern of [SMALLEST, TOO_LONG, NO_FIT]) {
    assert.equal(pattern.test(plan), pattern === finding, String(pattern));
  }
  assert.match(plan, /Ask before you read my repo/);
  assert.match(plan, /made-up jobs/);
  assert.match(plan, /Start one worker/);
  assert.doesNotMatch(plan, /start two workers/i);
  assert.match(plan, /Don’t change infrastructure/);
  assert.doesNotMatch(plan, /undefined|null|NaN|https?:/);
}

function expectNoPlan(page) {
  assert.equal(page.element("plan").hidden, true);
  assert.equal(page.plan(), "");
  expectTrial(page, "");
}

function expectDemo(page) {
  expectNoPlan(page);
  assert.equal(page.element("agent").hidden, false);
  assert.equal(page.element("agent-prompt").textContent, 'Call compare_worker_counts with source "example", deadlineMs 60000 and maxWorkers 6. Leave out jobs. How many reports miss the deadline with 2 workers? What’s the smallest count that finishes all six on time, if one exists?');
}

test("the plan starts hidden, with a warning before focusable text", () => {
  const details = markup.match(/<details id="plan" hidden>(.*?)<\/details>/s)?.[1];
  assert.ok(details);
  assert.match(details, /<summary>[^<]+<\/summary>\s*<p id="plan-warning">.*can be sensitive.*remove anything.*<\/p>\s*<pre id="plan-text" tabindex="0"[^>]*><\/pre>/s);
  assert.doesNotMatch(details, /<button/);
});

test("the demo keeps its exact prompt and an unapplied draft adds no plan", async t => {
  const page = await openPage(t);
  expectDemo(page);
  page.type("timings", DISTINCT);
  expectDemo(page);
  assert.deepEqual(page.touched, []);
});

test("a valid replay gives the smallest slot count and follows the settings", async t => {
  const page = await openPage(t);
  page.replay(DISTINCT);
  expectPlan(page, { jobs: 6, late: 1, slots: 2, deadline: 60, finding: SMALLEST });
  assert.match(page.plan(), /no late jobs: 3\n/);

  page.click("plus");
  expectPlan(page, { jobs: 6, late: 0, slots: 3, deadline: 60, finding: SMALLEST });
  page.type("slots", "2");
  page.type("seconds", "70");
  expectPlan(page, { jobs: 6, late: 0, slots: 2, deadline: 70, finding: SMALLEST });
  assert.match(page.plan(), /no late jobs: 2\n/);
  assert.deepEqual(page.touched, []);
});

test("only a burst needing multiple slots asks about exclusive claims", async t => {
  const page = await openPage(t);
  page.replay("0,1000\n0,1000");
  assert.match(page.plan(), /synthetic burst with one slot/);
  assert.doesNotMatch(page.plan(), /more than one slot/);
  page.type("seconds", "1");
  assert.match(page.plan(), /only one worker claims each job at a time/);
  assert.match(page.plan(), /If it can’t, keep one worker/);
  page.type("seconds", "0.5");
  assert.match(page.plan(), TOO_LONG);
  assert.doesNotMatch(page.plan(), /more than one slot/);
  page.replay("0,500\n".repeat(65));
  assert.match(page.plan(), NO_FIT);
  assert.doesNotMatch(page.plan(), /more than one slot/);
});

function expectTrial(page, choice) {
  assert.equal(page.element("trial").value, choice);
  assert.equal(page.element("trial-help").hidden, choice === "");
  assert.equal(page.element("disk-trial").hidden, choice !== "disk");
  assert.equal(page.element("postgres-trial").hidden, choice !== "postgres");
}

test("the developer picks an offline check without changing the plan", async t => {
  const page = await openPage(t);
  page.replay(DISTINCT);
  const plan = page.plan();
  expectTrial(page, "");
  for (const choice of ["disk", "postgres", "", "disk"]) {
    page.type("trial", choice);
    expectTrial(page, choice);
    assert.equal(page.plan(), plan);
  }
  page.type("timings", SAMPLE);
  expectNoPlan(page);
  page.click("use-custom");
  expectTrial(page, "");
  page.type("trial", "postgres");
  page.click("use-sample");
  expectDemo(page);
  assert.deepEqual(page.touched, []);
});

test("different timings with the same aggregates give the same plan", async t => {
  const page = await openPage(t);
  page.replay(DISTINCT);
  const plan = page.plan();
  assert.notEqual(plan, "");
  for (const ms of DISTINCT.match(/\d+/g)) {
    assert.ok(!plan.includes(ms));
    assert.ok(!plan.includes(String(Number(ms) / 1000)));
  }
  page.replay(SAMPLE);
  assert.equal(page.plan(), plan);
});

test("a job over the deadline gets its own finding without its position or time", async t => {
  const page = await openPage(t);
  page.type("seconds", "40");
  page.replay("0,1000\n0,45123\n");
  expectPlan(page, { jobs: 2, late: 1, slots: 2, deadline: 40, finding: TOO_LONG });
  assert.match(page.plan(), /Don’t add slots/);
  assert.doesNotMatch(page.plan(), /45\.?123|5\.123|\bjob \d/i);
});

test("a burst that 64 slots cannot clear gets a different finding", async t => {
  const page = await openPage(t);
  page.replay("0,40000\n".repeat(65));
  expectPlan(page, { jobs: 65, late: 63, slots: 2, deadline: 60, finding: NO_FIT });
  assert.match(page.plan(), /spreading out arrivals/);
});

test("pending edits, invalid input and the demo clear the hidden plan", async t => {
  const page = await openPage(t);
  const valid = { jobs: 6, late: 1, slots: 2, deadline: 60, finding: SMALLEST };
  page.replay(DISTINCT);
  expectPlan(page, valid);

  page.type("timings", `${DISTINCT}20000,1000\n`);
  expectNoPlan(page);
  page.type("slots", "3");
  expectNoPlan(page);
  page.type("slots", "2");

  for (const text of ["", "private-name,45000", "5000,1000\n0,1000"]) {
    page.replay(DISTINCT);
    expectPlan(page, valid);
    page.replay(text);
    expectNoPlan(page);
    assert.equal(page.element("trace-error").hidden, false);
  }

  page.replay(DISTINCT);
  for (const [id, bad, good] of [["slots", "0", "2"], ["slots", "65", "2"], ["seconds", "", "60"], ["seconds", "0", "60"]]) {
    page.type(id, bad);
    expectNoPlan(page);
    page.type(id, good);
    expectPlan(page, valid);
  }

  page.click("use-sample");
  expectDemo(page);
  assert.deepEqual(page.touched, []);
});
