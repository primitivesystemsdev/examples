import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

const html = execFileSync(process.execPath, [fileURLToPath(new URL("build.mjs", import.meta.url))], { encoding: "utf8" });
const [, markup, script] = html.match(/^([\s\S]*?)<script type="module">([\s\S]*?)<\/script>/);
const outputs = {
  point: ["callback-state", "callback-count", "disk-state", "disk-count", "outcome"],
  invoice: ["invoice-states", "invoice-summary", "invoice-download"],
  reuse: ["reuse-facts", "reuse-advice"],
};

function element(tag) {
  const on = {};
  const attribute = name => tag.match(new RegExp(`\\s${name}(?:="([^"]*)")?(?=[\\s/>])`));
  return {
    name: attribute("name")?.[1], value: attribute("value")?.[1],
    checked: !!attribute("checked"), hidden: !!attribute("hidden"), textContent: "", dataset: {},
    addEventListener(type, listener) { on[type] = listener; },
    emit(type) { on[type]({ type, target: this }); },
  };
}

// Run the built script with only the DOM features it uses. IDs and radios come from the built markup.
function openPage() {
  const elements = new Map();
  const inputs = (markup.match(/<input\b[^>]*>/g) ?? []).map(element);
  const radios = name => inputs.filter(input => input.name === name);
  const get = id => {
    const tag = markup.match(new RegExp(`<\\w+\\b[^>]*\\sid="${id}"[^>]*>`))?.[0];
    assert(tag, `Missing element: ${id}`);
    if (!elements.has(id)) elements.set(id, element(tag));
    return elements.get(id);
  };
  const querySelectorAll = selector => radios(selector.match(/^input\[name="(\w+)"\]$/)[1]);
  runInNewContext(script, { document: { getElementById: get, querySelectorAll } });
  const text = id => get(id).textContent;
  const checked = name => radios(name).filter(input => input.checked).map(input => input.value);
  return {
    get, text, checked,
    values: name => radios(name).map(input => input.value),
    read: name => [checked(name), ...outputs[name].map(text)],
    pick(name, value) {
      for (const input of radios(name)) input.checked = input.value === value;
      radios(name).find(input => input.checked).emit("change");
    },
  };
}

test("the offline policy allows only the built style and script", () => {
  const [, policy] = markup.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
  const [, style] = markup.match(/<style>([\s\S]*?)<\/style>/);
  const hash = code => createHash("sha256").update(code).digest("base64");
  assert.equal(policy, "default-src 'none'; base-uri 'none'; form-action 'none'; " +
    `style-src 'sha256-${hash(style)}'; script-src 'sha256-${hash(script)}'`);
});

test("the page hides empty controls until the answers are ready", () => {
  const { get, text } = openPage();
  for (const id of ["replay", "invoice-replay", "reuse-check"]) {
    assert.match(markup, new RegExp(`id="${id}"[^>]*\\bhidden\\b`));
    assert.equal(get(id).hidden, false, id);
  }
  assert.match(markup, /<noscript>[\s\S]*?March ZIP[\s\S]*?<\/noscript>/);
  for (const id of Object.values(outputs).flat()) assert.match(text(id), /\S/, id);
});

test("each stop point shows what survives, and a new choice drops the finished job", () => {
  const page = openPage();
  const counts = id => page.text(id).match(/\d+/g).map(Number); // [starts, answers]
  const shows = (point, callback, callbackCounts, disk, diskCounts) => {
    assert.deepEqual(page.checked("point"), [point]);
    assert.match(page.text("callback-state"), callback);
    assert.match(page.text("disk-state"), disk);
    assert.deepEqual([counts("callback-count"), counts("disk-count")], [callbackCounts, diskCounts]);
  };
  shows("running", /no record/i, [1, 0], /pending/i, [1, 0]);
  page.get("action").emit("click");
  shows("running", /no record/i, [1, 0], /saved/i, [2, 1]);
  page.get("action").emit("click");
  shows("running", /no record/i, [1, 0], /pending/i, [1, 0]);
  page.pick("point", "accepted");
  shows("accepted", /no record/i, [0, 0], /pending/i, [0, 0]);
  page.get("action").emit("click");
  shows("accepted", /no record/i, [0, 0], /saved/i, [1, 1]);
  page.pick("point", "saved");
  shows("saved", /saved/i, [1, 1], /saved/i, [1, 1]);
  page.get("action").emit("click");
  shows("running", /no record/i, [1, 0], /pending/i, [1, 0]);
});

test("the restart simulation leads to the matching local FastAPI trial and recovery guide", () => {
  const replay = markup.split('id="replay"')[1].split("</section>")[0];
  assert.match(replay, /simulated restart/);
  assert.deepEqual([...replay.matchAll(/href="([^"]+)"/g)].map(match => match[1]), ["#first-worker"]);
  assert.ok(markup.includes('href="#lost-202"'));
  const trial = markup.split('id="first-worker"')[1].split("<details")[0];
  const repo = "https://github.com/primitivesystemsdev/examples";
  const pin = "23308fa4b0127f0e6936703399c7e4cf0ce4fc0e";
  assert.ok(trial.includes(`href="${repo}/releases/tag/fastapi-cartons-${pin.slice(0, 8)}">fastapi-cartons.zip</a>`));
  for (const anchor of ["run-it", "move-it-into-an-app", "if-you-lose-a-reply"]) {
    assert.ok(trial.includes(`href="${repo}/blob/${pin}/python/own_calculation/CARTON-DEMO.md#${anchor}"`), anchor);
  }
  assert.match(trial, /one POST.*7 cartons with 1 empty slot/);
  assert.match(trial, /Check the original receipt[\s\S]*Don’t POST again/);
});

test("hours and PDF recovery precede each fresh trial, even without JavaScript", () => {
  const [, offer] = markup.match(/<\/section>\s*<div class="trial" id="report-files">([\s\S]*?)<\/div>/);
  assert.doesNotMatch(offer, /\bhidden\b|<(?:details|fieldset|button)\b/);
  const [hours, pdfOffer] = [...offer.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(match => match[1]);
  const starter = "https://github.com/primitivesystemsdev/fastapi-background-worker";
  const pin = "14d63f385423052aeb5037c7766bf3994724401a";
  assert.ok(hours.includes("original <code>fastapi-hours/</code>"));
  const read = hours.indexOf("python3 -EB hours.py read");
  assert.ok(read >= 0 && read < hours.indexOf("<a "));
  assert.ok(hours.includes(`href="${starter}/blob/${pin}/README.md#reopen-a-report-without-a-checkout"`));
  assert.match(hours, /hours ZIP and checksum[\s\S]*"units": 7/);
  assert.doesNotMatch(hours, /hours\.py save|--work/);

  const repo = "https://github.com/primitivesystemsdev/examples";
  const pdf = "015db4a6d651104d40cb55ea847cbc76daa58ab1";
  const links = [...pdfOffer.matchAll(/<a href="([^"]+)">/g)].map(match => match[1]);
  assert.deepEqual(links, [
    `${repo}/blob/${pdf}/python/fpdf_report/ZIP.md#check-the-original-request`,
    `${repo}/releases/tag/fastapi-pdf-${pdf.slice(0, 8)}`,
  ]);
  assert.match(pdfOffer, /original folder/);
});

test("each invoice choice replays from the lost reply", () => {
  const page = openPage();
  const check = ["check", "pending", "pending"];
  const rows = [check, ["recover", "succeeded", "pending"], ["next", "pending", "succeeded"], check];
  for (const [index, [choice, first, second]] of rows.entries()) {
    if (index) page.pick("invoice", choice); // The first row is the page on load.
    assert.deepEqual(page.checked("invoice"), [choice]);
    assert.match(page.text("invoice-states"), new RegExp(`Owner 1\\W+${first}\\W+Owner 2\\W+${second}`, "i"));
  }
});

test("the simulated CSV response follows owner 1's receipt with no stale success", () => {
  const expected = {
    check: /^409\b.*Owner 1’s receipt is still pending.*Recheck.*Don’t resubmit/,
    next: /^409\b.*owner 2’s report finished.*Owner 1’s receipt is still pending.*Recheck.*Don’t resubmit/,
    recover: /^200\b.*125,yes,2 from owner 1’s finished receipt.*Don’t resubmit/,
  };
  const page = openPage();
  const check = choice => {
    assert.deepEqual(page.checked("invoice"), [choice]);
    assert.match(page.text("invoice-download"), expected[choice]);
    assert.equal(page.get("keep-invoice").hidden, choice !== "recover");
    assert.doesNotMatch(page.text("invoice-download"), choice === "recover" ? /409|pending/ : /200|125,yes/);
  };
  check("check");
  for (const previous of Object.keys(expected)) for (const choice of Object.keys(expected)) {
    page.pick("invoice", previous);
    check(previous);
    page.pick("invoice", choice);
    check(choice);
  }
});

test("the CSV simulation is announced as one update and links to the real route outside the replay", () => {
  const replay = markup.split('id="invoice-replay"')[1].split("</fieldset>")[0];
  const [, status] = replay.match(/<div role="status" aria-atomic="true">([\s\S]*?)<\/div>/);
  for (const id of outputs.invoice) assert.ok(status.includes(`id="${id}"`), id);
  assert.match(status, /Simulated <code>GET \/api\/reports\/march\/download\.csv<\/code> as owner 1, the original owner, with a matching trusted snapshot/);
  assert.doesNotMatch(replay, /<(?:a|button)\b/);
  assert.doesNotMatch(markup, /href="[^"]*\/api\/reports|<a\b[^>]*\sdownload\b/);
  assert.doesNotMatch(script, /\bfetch\b|XMLHttpRequest/);

  // The link must stay visible without the replay or an opened disclosure.
  const section = markup.split('id="lost-202">')[1].split("</section>")[0];
  const visible = section.replace(/<(fieldset|details|noscript)\b[\s\S]*?<\/\1>/g, "");
  assert.ok(visible.includes('href="https://github.com/primitivesystemsdev/examples/blob/6754e4e0a2fd63b92d023860db865d6b48b541d0/python/first_worker/README.md#download-a-saved-invoice-csv"'));
});

test("the replay points to a separate starter for a CSV the visitor can keep", () => {
  const starter = "https://github.com/primitivesystemsdev/fastapi-background-worker";
  const pin = "26df39d960cf45cfb4b4f40d73cc0a781d9571cf";
  const [, offer] = markup.match(/<p id="keep-invoice" hidden>([\s\S]*?)<\/p>/);
  assert.match(offer, /replay saved no file/);
  assert.ok(offer.includes(`href="${starter}/tree/${pin}"`));
  for (const anchor of ["try-a-restart", "check-the-original-receipt", "download-a-saved-match-as-csv"]) {
    assert.ok(offer.includes(`href="${starter}/blob/${pin}/README.md#${anchor}"`));
  }
  assert.match(offer, /try_march\.py.*once.*125,yes,2/);
  assert.match(offer, /--check-csv.*original file/);
  assert.ok(markup.includes("demo.py receipt march</code>"));
  assert.doesNotMatch(markup, /demo\.py approve|report_jobs work/);
});

test("the CSV exercise links to the checkout and runs separately from the replay", () => {
  assert.ok(markup.includes('href="#receipt-csv"'));
  const trial = markup.split('id="receipt-csv">')[1].split("</details>")[0];
  assert.match(trial, /examples\/tree\/[0-9a-f]{40}"/);
  assert.ok(trial.includes("(cd python &amp;&amp; python3 -EsB -m first_worker.check_receipt)"));
  assert.ok(trial.includes("125,yes,2"));
  assert.ok(trial.includes("#finish-just-this-owners-report"));
});

test("reuse advice follows the current choice with no stale answer", () => {
  const expected = {
    none: [/^Keep\b/, "march", "50 + 75", "r1", "2"],
    amounts: [/^Stop\b.*amounts/, "march", "55 + 70", "r1", "2"],
    report: [/^Stop\b.*april/, "april", "50 + 75", "r1", "2"],
    revision: [/^Recheck\b/, "march", "50 + 75", "r2", "unknown"],
  };
  const page = openPage();
  const check = choice => {
    const [advice, id, invoices, revision, answer] = expected[choice];
    assert.deepEqual(page.checked("reuse"), [choice]);
    assert.match(page.text("reuse-advice"), advice);
    assert.equal(page.text("reuse-facts"),
      `${id} · ${invoices} cents · payment 125 cents · worker ${revision} · answer ${answer}`);
  };
  check("none");
  for (const previous of Object.keys(expected)) for (const choice of Object.keys(expected)) {
    page.pick("reuse", previous);
    page.pick("reuse", choice);
    check(choice);
  }
});

test("each group leaves the other choices and answers alone", () => {
  const page = openPage();
  for (const [name, value] of [["point", "accepted"], ["invoice", "recover"], ["reuse", "report"]]) page.pick(name, value);
  for (const name of Object.keys(outputs)) for (const value of page.values(name)) {
    const others = Object.keys(outputs).filter(group => group !== name);
    const before = others.map(page.read);
    page.pick(name, value);
    assert.deepEqual(others.map(page.read), before, `${name}/${value}`);
  }
});
