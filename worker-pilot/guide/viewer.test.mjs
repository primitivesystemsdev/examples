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

async function openPage(t, makeAnchor, hash = "") {
  const elements = new Map();
  for (const [tag, id] of markup.matchAll(/<[a-z][^>]*\sid="([^"]+)"[^>]*>/g)) {
    elements.set(id, Object.assign(new StubElement(), { hidden: /\shidden[\s>]/.test(tag) }));
  }
  const touched = [];
  setGlobal(t, "document", {
    value: { getElementById: id => elements.get(id) ?? null, createElement: tag => tag === "a" && makeAnchor ? makeAnchor() : new StubElement() },
  });
  for (const name of OFF_LIMITS) {
    setGlobal(t, name, { get() { touched.push(name); return undefined; } });
  }
  let hashReads = 0;
  setGlobal(t, "location", { value: Object.freeze({ get hash() { hashReads += 1; return hash; } }) });
  // A new comment gives each load its own copy of the module.
  loads += 1;
  await import(`data:text/javascript;base64,${Buffer.from(`${script}\n// ${loads}`).toString("base64")}`);
  const element = id => elements.get(id);
  const page = {
    element,
    touched,
    hashReads: () => hashReads,
    plan:() => element("plan-text").textContent,
    // Everything the script wrote, apart from the user's own draft.
    output: () => JSON.stringify([...elements].filter(([id]) => id !== "timings")),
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
  assert.doesNotMatch(details, /<button|id="trial-options"/);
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
  assert.equal(page.element("trial-help").hidden, choice !== "disk" && choice !== "postgres");
  assert.equal(page.element("disk-trial").hidden, choice !== "disk");
  assert.equal(page.element("postgres-trial").hidden, choice !== "postgres");
  assert.equal(page.element("no-host-trial").hidden, choice !== "no-host");
  if (choice !== "no-host") assert.equal(page.element("hosted-csv").open, false);
}

test("the no-host option offers only a plan before the separate hosted example", () => {
  assert.match(markup, /<option value="no-host">No worker host yet<\/option>/);
  const panel = markup.match(/<div id="no-host-trial" hidden>(.*?)<\/div>/s)?.[1];
  assert.ok(panel);
  const commands = [...panel.matchAll(/<pre tabindex="0" role="region" aria-label="[^"]+">([^<]+)<\/pre>/g)];
  assert.deepEqual(commands.map(match => match[1]), [
    "npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.94.0 --where --demo forecast",
  ]);
  assert.match(panel, /compare_hosted.*nextCheck.*stop before setup/s);
  assert.match(panel, /href="https:\/\/primitivesystemsdev\.github\.io\/examples\/where\/#report"/);
  assert.match(panel, /<details id="hosted-csv">.*#keep-the-csv-or-recover-a-lost-reply.*explicit approval.*href="https:\/\/primitivesystems\.dev\/try"/s);
  assert.doesNotMatch(panel, /<button|<form|--run-free-sample|--init|--run-trusted/);
});

test("changing the trial or replay closes the hosted example without sending or saving anything", async t => {
  const { page, saves } = await openLogPage(t);
  const prompt = page.element("agent-prompt").textContent;
  function openTrial() {
    page.type("trial", "no-host");
    expectTrial(page, "no-host");
    assert.equal(page.element("hosted-csv").open, false);
    page.element("hosted-csv").open = true;
  }
  openTrial();
  assert.equal(page.element("agent-prompt").textContent, prompt);
  page.click("plus");
  expectTrial(page, "no-host");
  assert.equal(page.element("hosted-csv").open, false);
  page.element("hosted-csv").open = true;
  page.type("trial", "disk");
  expectTrial(page, "disk");
  openTrial();
  page.click("use-exports");
  expectExports(page);
  openTrial();
  page.replay(LOG);
  expectTrial(page, "");
  const plan = page.plan();
  openTrial();
  assert.equal(page.plan(), plan);
  assert.doesNotMatch(page.output(), RAW_LOG);
  page.type("seconds", "");
  assert.equal(page.element("trial-options").hidden, true);
  expectNoPlan(page);
  page.type("seconds", "24");
  expectTrial(page, "");
  openTrial();
  page.type("timings", DISTINCT);
  expectNoPlan(page);
  assert.deepEqual(saves, []);
  assert.deepEqual(page.touched, []);
});

test("the sample offers a first worker without collecting timings or changing the prompt", async t => {
  const page = await openPage(t);
  expectDemo(page);
  const prompt = page.element("agent-prompt").textContent;
  assert.equal(page.element("trial-options").hidden, false);
  page.type("trial", "disk");
  expectTrial(page, "disk");
  page.click("plus");
  expectTrial(page, "disk");
  page.click("minus");
  assert.equal(page.element("agent-prompt").textContent, prompt);
  assert.equal(page.plan(), "");
  page.replay(DISTINCT);
  expectTrial(page, "");
  assert.equal(page.element("trial-options").hidden, false);
  page.type("trial", "postgres");
  page.type("seconds", "");
  assert.equal(page.element("trial-options").hidden, true);
  expectTrial(page, "");
  assert.deepEqual(page.touched, []);
});

test("the developer picks an offline check without changing the plan", async t => {
  const page = await openPage(t);
  page.replay(DISTINCT);
  const plan = page.plan();
  expectTrial(page, "");
  for (const choice of ["disk", "no-host", "postgres", "no-host", "", "disk"]) {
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

test("the complete schedule stays local and always follows the displayed replay", async t => {
  const clicks = [], files = new Map(), timers = [];
  let fail = false;
  class LocalURL extends URL {
    static createObjectURL(file) {
      if (fail) throw Error("private");
      const name = "blob:local-" + files.size;
      files.set(name, file);
      return name;
    }
    static revokeObjectURL(name) { files.delete(name); }
  }
  setGlobal(t, "URL", { value: LocalURL });
  const page = await openPage(t, () => ({
    download: "",
    click() { clicks.push({ name: this.download, url: this.href }); },
  }));
  setGlobal(t, "setTimeout", { value(callback, delay) { timers.push({ callback, delay }); } });
  const save = () => page.click("save-csv");
  assert.equal(page.element("save").hidden, false);
  assert.equal(page.element("save-unavailable").hidden, true);
  assert.equal(files.size, 0);
  save();
  const text = async i => {
    assert.equal(clicks[i].name, "worker-schedule.csv");
    const file = files.get(clicks[i].url);
    assert.equal(file.type, "text/csv;charset=utf-8");
    return file.text();
  };
  assert.equal((await text(0)).trim().split("\n").length, 7);
  page.type("seconds", "23.999");
  page.replay("0,18000\n6000,18000\n12000,18000");
  save();
  assert.match(await text(1), /3,1,12000,18000,36000,35999,6000,18000,24000,1,queue_delay\n$/);
  page.type("slots", "3");
  save();
  assert.match(await text(2), /3,3,12000,12000,30000,35999,0,18000,18000,0,on_time\n$/);

  page.type("timings", "0,1");
  save();
  page.replay("0,1\ninvalid");
  save();
  page.replay("0,1\n".repeat(12));
  assert.equal(page.element("schedule").children.length, 10);
  assert.match(page.element("save-csv").textContent, /12 jobs/);
  page.type("slots", "0");
  save();
  page.type("slots", "1");
  page.type("seconds", "");
  save();
  assert.equal(files.size, 3);
  page.type("seconds", "1");
  save();
  const csv = await text(3);
  assert.equal(csv.trim().split("\n").length, 13);
  assert.match(csv, /12,1,0,11,12,1000,11,1,12,0,on_time\n$/);
  assert.doesNotMatch(page.plan(), /\b0,1\b|worker-schedule|blob:local/);
  fail = true;
  save();
  assert.match(page.element("save-error").textContent, /CSV/);
  assert.doesNotMatch(page.element("save-error").textContent, /private/);
  fail = false;
  page.click("use-sample");
  assert.equal(page.element("save-error").hidden, true);
  save();
  assert.equal(await text(4), await text(0));
  assert.equal(clicks.length, 5);
  assert.equal(timers.length, 5);
  for (const timer of timers) {
    assert.ok(timer.delay > 0 && timer.delay <= 60_000);
    timer.callback();
  }
  assert.equal(files.size, 0);
  assert.deepEqual(page.touched, []);
});

const EPOCH = 1_234_567_890_000;
const RAW_LOG = /1234567|private-/;
const logLine = (arrived, started, finished, extra) => JSON.stringify({
  arrivedAtMs: EPOCH + arrived, startedAtMs: EPOCH + started, finishedAtMs: EPOCH + finished, ...extra,
});
// The earliest job is last. The other two tie, and different jobs have the worst wait and total.
const LOG = [logLine(1000, 17000, 22000), logLine(1000, 18000, 21000), logLine(0, 2000, 9000)].join("\n");

async function openLogPage(t) {
  const saves = [];
  let blob;
  class LocalURL extends URL {
    static createObjectURL(file) { blob = file; return "blob:local"; }
    static revokeObjectURL() {}
  }
  setGlobal(t, "URL", { value: LocalURL });
  const page = await openPage(t, () => ({ download: "", click() { saves.push(blob); } }));
  setGlobal(t, "setTimeout", { value() {} });
  return { page, saves };
}

function expectLog(page, seconds) {
  const { hidden, textContent } = page.element("log-summary");
  assert.equal(hidden, false);
  const numbers = textContent.match(/\d+(?:\.\d+)?/g) ?? [];
  for (const value of seconds) assert.ok(numbers.includes(String(value)), `${value} missing from ${textContent}`);
  return numbers;
}

function expectNoLog(page) {
  assert.equal(page.element("log-summary").hidden, true);
  assert.equal(page.element("log-summary").textContent, "");
}

test("a timing log compares observed and modeled times and exports only relative ones", async t => {
  const { page, saves } = await openLogPage(t);
  page.type("timings", LOG);
  expectNoLog(page);
  page.click("use-custom");
  // Observed worst wait and total, then the modeled pair.
  expectLog(page, [17, 21, 5, 8]);
  page.click("save-csv");
  page.click("minus");
  const numbers = expectLog(page, [17, 21, 11, 14]);
  assert.ok(!numbers.includes("5") && !numbers.includes("8"));
  page.click("save-csv");

  const header = "row,slot,arrivalMs,startMs,finishMs,dueMs,waitMs,runMs,totalMs,lateMs,outcome\n";
  const csvs = await Promise.all(saves.map(file => file.text()));
  assert.deepEqual(csvs, [
    `${header}1,1,0,0,7000,60000,0,7000,7000,0,on_time\n2,2,1000,1000,6000,61000,0,5000,5000,0,on_time\n3,2,1000,6000,9000,61000,5000,3000,8000,0,on_time\n`,
    `${header}1,1,0,0,7000,60000,0,7000,7000,0,on_time\n2,1,1000,7000,12000,61000,6000,5000,11000,0,on_time\n3,1,1000,12000,15000,61000,11000,3000,14000,0,on_time\n`,
  ]);
  for (const csv of csvs) assert.doesNotMatch(csv, RAW_LOG);
  assert.doesNotMatch(page.output(), RAW_LOG);
  assert.deepEqual(page.touched, []);
});

test("an invalid log row clears the last replay without echoing the row", async t => {
  const { page, saves } = await openLogPage(t);
  const invalid = {
    "extra field": logLine(2000, 3000, 4000, { "private-note": "private-name" }),
    "start before arrival": logLine(2000, 1000, 4000),
    "finish before start": logLine(2000, 4000, 3000),
    "fractional time": logLine(2000, 3000.5, 4000),
    "quoted time": logLine(2000, 3000, 4000, { startedAtMs: String(EPOCH + 3000) }),
    "malformed time": logLine(2000, 3000, 4000).replace(String(EPOCH + 3000), "private-time"),
  };
  for (const [name, row] of Object.entries(invalid)) {
    await t.test(name, () => {
      page.replay(LOG);
      expectLog(page, [17, 21]);
      assert.equal(page.element("results").hidden, false);
      page.replay(`${LOG}\n${row}`);
      expectNoLog(page);
      expectNoPlan(page);
      assert.equal(page.element("results").hidden, true);
      assert.equal(page.element("trace-error").hidden, false);
      assert.doesNotMatch(page.output(), RAW_LOG);
      page.click("save-csv");
      assert.equal(saves.length, 0);
    });
  }
  assert.deepEqual(page.touched, []);
});

test("the sample, plain CSV and uncommitted edits clear the log summary", async t => {
  const page = await openPage(t);
  for (const clear of [
    () => page.click("use-sample"),
    () => page.replay(SAMPLE),
    () => page.type("timings", `${LOG}\n${logLine(2000, 3000, 4000)}`),
  ]) {
    page.replay(LOG);
    expectLog(page, [17, 21]);
    clear();
    expectNoLog(page);
    page.type("slots", "3");
    expectNoLog(page);
  }
});

function expectExports(page) {
  expectNoPlan(page);
  assert.equal(page.element("agent").hidden, true);
  assert.equal(page.element("agent-prompt").textContent, "");
  assert.equal(page.element("intro").hidden, true);
  assert.equal(page.element("data-name").textContent, "Three exports");
  assert.equal(page.element("slots").value, "2");
  assert.equal(page.element("seconds").value, "24");
  assert.equal(page.element("schedule").children.length, 3);
  assert.equal(page.element("verdict").textContent, "All 3 on time");
  assert.equal(page.element("explain").textContent, "Job 3 took 24 s. It waited 6 s, ran for 18 s and met the deadline.");
}

test("the three-exports link opens the exact boundary and resets to six reports", async t => {
  const page = await openPage(t, undefined, "#three-exports");
  expectExports(page);
  page.type("seconds", "23.999");
  assert.equal(page.element("verdict").textContent, "1 of 3 late");
  assert.match(page.element("explain").textContent, /^Job 3 .* missed the deadline by 0\.001 s\.$/);
  page.type("seconds", "24");
  expectExports(page);

  page.click("use-sample");
  expectDemo(page);
  assert.equal(page.element("data-name").textContent, "Six example reports");
  assert.equal(page.element("intro").hidden, false);
  assert.equal(page.element("slots").value, "2");
  assert.equal(page.element("seconds").value, "60");
  assert.equal(page.element("verdict").textContent, "1 of 6 late");
  assert.equal(page.hashReads(), 1);
  assert.deepEqual(page.touched, []);
});

test("every other fragment leaves the default page unchanged", async t => {
  let expected;
  for (const hash of ["", "#limits", "#THREE-EXPORTS", "#three%2Dexports", "#three-exports&slots=9", "#0,1000"]) {
    await t.test(hash || "no fragment", async t => {
      const page = await openPage(t, undefined, hash);
      expectDemo(page);
      assert.equal(page.element("seconds").value, "60");
      assert.equal(page.element("timings").value, "");
      expected ??= page.output();
      assert.equal(page.output(), expected);
      assert.deepEqual(page.touched, []);
    });
  }
});

test("the three-exports button keeps drafts and custom rows separate", async t => {
  assert.match(markup, /<button type="button" id="use-exports" aria-describedby="exports-note">/);
  assert.match(markup, /<span id="exports-note">[^<]*23\.999 s/);
  const { page, saves } = await openLogPage(t);
  page.replay(LOG);
  page.type("slots", "5");
  page.click("use-exports");
  expectExports(page);
  expectNoLog(page);
  assert.equal(page.element("timings").value, LOG);
  page.click("save-csv");
  const csv = await saves[0].text();
  assert.equal(csv.trim().split("\n").length, 4);
  assert.match(csv, /3,1,12000,18000,36000,36000,6000,18000,24000,0,on_time\n$/);

  page.type("timings", DISTINCT);
  expectExports(page);
  page.click("use-custom");
  page.type("seconds", "60");
  assert.equal(page.element("data-name").textContent, "Your timings");
  expectPlan(page, { jobs: 6, late: 1, slots: 2, deadline: 60, finding: SMALLEST });
  page.click("use-exports");
  expectExports(page);
  assert.equal(page.element("timings").value, DISTINCT);
  page.click("use-sample");
  expectDemo(page);
  assert.deepEqual(page.touched, []);
});

test("browsers without a download action keep the chart and terminal guide", async t => {
  const page = await openPage(t);
  assert.equal(page.element("save").hidden, true);
  assert.equal(page.element("save-unavailable").hidden, false);
  page.replay("0,10");
  assert.equal(page.element("verdict").textContent, "1 of 1 on time");
});
