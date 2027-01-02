import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { choose, clients, guides, revision } from "./commands.mjs";

const pin = "c822672c80f0efeff066f9ceff031582925aac4f";
const nextPin = "0b067c9b052f55c4236d2bec45bda9f758e9cc48";
const examplesRepo = "primitivesystemsdev/examples";
const nextRepo = "primitivesystemsdev/nextjs-background-jobs";
const approval = "approved-job-receipt";
const guideRows = [
  ["first-node-csv-worker", "Node.js", examplesRepo, pin],
  ["first-postgres-worker", "PostgreSQL", examplesRepo, pin],
  ["first-fastapi-worker", "FastAPI", examplesRepo, pin],
  ["first-django-worker", "Django", examplesRepo, pin],
  ["first-nextjs-export", "Next.js CSV", nextRepo, nextPin],
  ["first-pydantic-ai-worker", "Pydantic AI", examplesRepo, pin],
  [approval, "AI SDK", examplesRepo, pin],
  ["first-python-worker", "Python function", examplesRepo, pin],
  ["first-typescript-worker", "TypeScript function", examplesRepo, pin],
];
const clientRows = [
  ["codex", "Codex", ".agents"],
  ["claude-code", "Claude Code", ".claude"],
  ["github-copilot", "GitHub Copilot", ".agents"],
  ["cursor", "Cursor", ".agents"],
  ["opencode", "OpenCode", ".agents"],
  ["amp", "Amp", ".agents"],
  ["kiro-cli", "Kiro CLI", ".kiro"],
  ["junie", "JetBrains Junie", ".junie"],
  ["windsurf", "Devin Local (Windsurf)", ".agents", "universal"],
  ["cline", "Cline", ".agents"],
  ["gemini-cli", "Gemini CLI", ".agents"],
  ["zed", "Zed", ".agents", "universal"],
  ["kimi", "Kimi Code CLI", ".agents", "universal"],
  ["pi", "Pi", ".agents", "universal"],
];
const skillPrefix = (guide, client) => ["kimi", "pi"].includes(client) ? "/skill:" + guide + " "
  : ["claude-code", "windsurf", "github-copilot", "cline"].includes(client) ? "/" + guide + " " : "";

const build = () => execFileSync(process.execPath, [fileURLToPath(new URL("build.mjs", import.meta.url))], { encoding: "utf8" });
const page = build();
const script = page.match(/<script type="module">([\s\S]*)<\/script>/)[1];

// Run the built script with only the DOM features used on load and change.
function openPage(hash, { source = script, crypto = globalThis.crypto, writeText = async () => {} } = {}) {
  const elements = new Map();
  const inputs = [];
  const options = [];
  const selections = [];
  const element = () => ({
    textContent: "",
    addEventListener(type, listener) { this[`on${type}`] = listener; },
    removeAttribute(name) { delete this[name]; },
    append() {},
  });
  elements.set("agent", {
    ...element(),
    value: "",
    add: option => options.push(option),
    get selectedOptions() { return options.filter(({ value }) => value === this.value); },
  });
  const getElementById = id => {
    assert(page.includes(`id="${id}"`), `Missing element: ${id}`);
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  };
  const location = { hash, protocol: "https:" };
  const window = {
    ...element(),
    getSelection: () => ({ selectAllChildren: node => selections.push(node) }),
  };
  const copyButtons = [...page.matchAll(/<button\b[^>]*\bdata-copy="([^"]+)"[^>]*>/g)]
    .map(([tag, copy]) => ({ ...element(), dataset: { copy, label: tag.match(/data-label="([^"]+)"/)?.[1] } }));
  runInNewContext(source, {
    URL,
    crypto,
    navigator: { clipboard: { writeText } },
    Option: class { constructor(text, value) { Object.assign(this, { text, value }); } },
    location,
    history: { replaceState(state, title, fragment) { location.hash = fragment; } },
    window,
    document: {
      getElementById,
      createElement(tag) {
        const created = element();
        if (tag === "input") inputs.push(created);
        return created;
      },
      querySelector: () => inputs.find(({ checked }) => checked),
      querySelectorAll: selector => selector === "[data-copy]" ? copyButtons : inputs,
    },
  });
  return {
    get: getElementById,
    location,
    selections,
    copyButton: id => copyButtons.find(({ dataset }) => dataset.copy === id),
    checked: inputs.filter(({ checked }) => checked).map(({ value }) => value),
    pickGuide(guide) {
      for (const input of inputs) input.checked = input.value === guide;
      inputs.find(({ checked }) => checked).onchange({ type: "change" });
    },
    pickClient(client) {
      const agent = getElementById("agent");
      agent.value = client;
      agent.onchange({ type: "change" });
    },
    pickLink(next) {
      location.hash = next;
      window.onhashchange();
    },
    pickZip(file) {
      const input = getElementById("zip-pick");
      Object.assign(input, { value: "chosen", files: [file] });
      return input.onchange();
    },
  };
}

function assertPage(hash, [guide, , repository, commit], client) {
  const { get, checked } = openPage(hash);
  const expected = choose(guide, client);
  assert.deepEqual(checked, [guide]);
  assert.equal(get("agent").value, client);
  assert.equal(get("name").textContent, guide);
  assert.equal(get("repository").textContent, repository);
  assert.equal(get("commit").textContent, commit);
  assert.equal(get("source").href, expected.source);
  assert.equal(get("django-demo").hidden, guide !== "first-django-worker");
  assert.equal(get("postgres-setup").hidden, guide !== "first-postgres-worker");
  assert.equal(get("saved-csv").hidden, guide !== "first-node-csv-worker");
  assert.equal(get("own-report").hidden, guide !== "first-node-csv-worker");
  assert.equal(get("browser-demo").hidden, !["first-node-csv-worker", "first-nextjs-export"].includes(guide));
  assert.equal(get("claude-check").hidden, client !== "claude-code");
  assert.equal(get("cline-check").hidden, client !== "cline");
  assert.equal(get("cline-command").textContent, client === "cline" ? "/" + guide : "");
  assert.equal(get("zed-check").hidden, client !== "zed");
  assert.equal(get("kimi-check").hidden, client !== "kimi");
  assert.equal(get("pi-check").hidden, client !== "pi");
  for (const id of ["devin-check", "devin-legacy"]) assert.equal(get(id).hidden, client !== "windsurf");
  assert.equal(get("copilot-check").hidden, client !== "github-copilot");
  assert.equal(get("shared").hidden, !expected.file.startsWith(".agents/"));
  const [, , folder] = clientRows.find(([id]) => id === client);
  for (const id of ["approval-files", "zip-checks-note"]) assert.equal(get(id).hidden, guide !== approval);
  assert.equal(get("zip-checks").textContent,
    guide === approval ? `${folder}/skills/${approval}/references/acceptance.md` : "");
  for (const id of ["preview", "install", "list", "file"]) assert.equal(get(id).textContent, expected[id]);
  const prompt = get("prompt").textContent;
  const prefix = skillPrefix(guide, client);
  if (prefix) {
    assert(prompt.startsWith(prefix));
    assert.match(prompt.slice(prefix.length), /^[^\s/“”][^“”]*$/);
  } else assert.match(prompt, /^“[^\s/“”][^“”]*”$/);
  assert.equal(get("setup").hidden, false);
  assert.equal(get("alternatives").hidden, true);
}

test("exports the pin and immutable labels in order", () => {
  assert.equal(revision, pin);
  assert.deepEqual(guides, guideRows.map(([id, label]) => ({ id, label })));
  assert.deepEqual(clients, clientRows.map(([id, label]) => ({ id, label })));
  for (const value of [guides, clients, ...guides, ...clients]) assert(Object.isFrozen(value));
});

for (const row of guideRows) {
  const [guide, , repository, commit] = row;
  for (const [client, , folder, target = client] of clientRows) {
    test(`${guide} for ${client}`, () => {
      const result = choose(guide, client);
      assert.deepEqual(result, {
        preview: `gh skill preview ${repository} skills/${guide}@${commit}`,
        install: `gh skill install ${repository} skills/${guide} --pin ${commit} --scope project --agent ${target}`,
        list: `gh skill list --scope project --agent ${target}`,
        file: `${folder}/skills/${guide}/SKILL.md`,
        source: `https://github.com/${repository}/blob/${commit}/skills/${guide}/SKILL.md`,
      });
      for (const value of Object.values(result)) assert.doesNotMatch(value, /[\r\n$`;&|<>]/);
      assertPage(`#${guide}/${client}`, row, client);
    });
  }
}

test("the picker copies the Claude Code command for the active guide and question", async () => {
  const copied = [];
  const ui = openPage("#first-fastapi-worker/opencode", { writeText: text => copied.push(text) });
  const assertPrompt = async (shown, text) => {
    assert.equal(ui.get("prompt").textContent, shown);
    await ui.copyButton("prompt").onclick();
    assert.equal(copied.at(-1), text);
  };
  const commands = new Map();
  for (const [guide] of guideRows) {
    ui.pickGuide(guide);
    const single = guide === "first-pydantic-ai-worker";
    for (let i = 0; i < (single ? 1 : 2); i++) {
      await ui.copyButton("prompt").onclick();
      const question = copied.at(-1);
      assert.match(question, /^[^\s/“”][^“”]*$/);
      const command = `/${guide} ${question}`;
      if (i === 0) commands.set(guide, command);
      await assertPrompt(`“${question}”`, question);
      // Cline and Kimi have their own prefixes to clear.
      for (const from of ["opencode", "cline", "kimi"]) {
        ui.pickClient(from);
        ui.pickClient("claude-code");
        assert.equal(ui.location.hash, `#${guide}/claude-code`);
        await assertPrompt(command, command);
      }
      ui.pickClient("opencode");
      await assertPrompt(`“${question}”`, question);
      if (single) continue;
      // Switch questions inside Claude Code, then leave with the new one.
      ui.pickClient("claude-code");
      ui.get("other-question").onclick();
      assert(ui.get("prompt").textContent.startsWith(`/${guide} `));
      assert(!ui.get("prompt").textContent.includes(question));
      ui.pickClient("opencode");
    }
  }
  ui.pickClient("claude-code");
  for (const change of [ui.pickGuide, guide => ui.pickLink(`#${guide}/claude-code`)]) {
    for (const [guide, command] of commands) {
      change(guide);
      await assertPrompt(command, command);
    }
  }
});

test("Claude Code keeps the exact lost-receipt and FastAPI alternate questions", async () => {
  for (const [guide, question] of [
    [approval, "I clicked Approve in AI SDK Chat and lost the reply. How can I check the original request as its owner? Ask first and keep the checks read-only. Match the saved message ID and input. For a paid job, check the attempt and run ID too. Report any unknown outcome. Don’t run setup, resubmit or start a worker."],
    ["first-fastapi-worker", "I need a PDF showing the fewest invoices that add up to a payment, or that there is no match. How can our FastAPI app save the payment before returning 202, let a worker make the PDF and serve the same file after a restart? Check our current setup and show me a plan before changing anything."],
  ]) {
    let copied;
    const ui = openPage(`#${guide}/opencode`, { writeText: text => { copied = text; } });
    ui.get("other-question").onclick();
    for (const [client, shown, text] of [
      ["opencode", `“${question}”`, question],
      ["claude-code", `/${guide} ${question}`, `/${guide} ${question}`],
      ["opencode", `“${question}”`, question],
    ]) {
      ui.pickClient(client);
      assert.equal(ui.get("prompt").textContent, shown);
      await ui.copyButton("prompt").onclick();
      assert.equal(copied, text);
    }
  }
});

test("Kimi invokes the selected project skill and clears its prefix on a client switch", async () => {
  let copied;
  const ui = openPage("#first-fastapi-worker/kimi", { writeText: text => { copied = text; } });
  assert.equal(ui.get("agent").value, "kimi");
  for (const guide of ["first-fastapi-worker", "first-node-csv-worker"]) {
    ui.pickGuide(guide);
    await ui.copyButton("prompt").onclick();
    assert(copied.startsWith("/skill:" + guide + " "));
    assert.equal(copied, ui.get("prompt").textContent);
    assert.equal(ui.location.hash, "#" + guide + "/kimi");
  }
  ui.pickClient("codex");
  assert(ui.get("kimi-check").hidden);
  assert(!ui.get("prompt").textContent.includes("/skill:"));
});

test("Pi copies the selected skill command from a deep link and clears it on a client switch", async () => {
  const [, tip] = page.match(/<p id="pi-check" class="path" hidden>([\s\S]*?)<\/p>/);
  assert.match(tip, /\/reload.*Before sending.*confirm Pi finds the guide.*synthetic data only.*just Markdown, no extension/);
  const copied = [];
  const ui = openPage("#first-fastapi-worker/pi", { writeText: text => copied.push(text) });
  assert.equal(ui.get("agent").value, "pi");
  assert.equal(ui.get("ask").textContent, "Pi");
  for (const guide of ["first-fastapi-worker", "first-node-csv-worker"]) {
    ui.pickGuide(guide);
    assert.equal(ui.location.hash, "#" + guide + "/pi");
    // Copy both questions, then return to the first.
    for (let i = 0; i < 2; i++) {
      await ui.copyButton("prompt").onclick();
      assert(copied.at(-1).startsWith("/skill:" + guide + " "));
      assert.equal(copied.at(-1), ui.get("prompt").textContent);
      ui.get("other-question").onclick();
    }
  }
  const command = ui.get("prompt").textContent;
  ui.pickClient("kimi");
  assert.equal(ui.get("prompt").textContent, command);
  assert.equal(ui.get("pi-check").hidden, true);
  ui.pickClient("codex");
  assert.equal(ui.location.hash, "#first-node-csv-worker/codex");
  assert.equal(ui.get("pi-check").hidden, true);
  await ui.copyButton("prompt").onclick();
  assert.equal(copied.at(-1), command.slice("/skill:first-node-csv-worker ".length));
  ui.pickLink("#first-node-csv-worker/pi");
  assert.equal(ui.get("prompt").textContent, command);
  assert.equal(ui.get("pi-check").hidden, false);
});

test("Devin Local opens the verified ZIP and invokes the selected guide by name", async () => {
  const copied = [];
  const { get, pickGuide, pickClient, copyButton } = openPage("#first-node-csv-worker/devin", {
    writeText: text => copied.push(text),
  });
  assert.equal(get("agent").value, "windsurf");
  const stale = openPage("#first-node-csv-worker/windsurf", { source: script.replace(pin, "0".repeat(40)) });
  assert.equal(stale.get("zip").open, false);
  assert.equal(stale.get("devin-legacy").hidden, true);
  assert.equal(get("zip").open, true);
  assert.equal(get("zip-file").textContent, ".agents/skills/first-node-csv-worker/SKILL.md");
  assert.equal(get("example").href, get("source").href + "#start-with-an-editable-typescript-example");
  await copyButton("prompt").onclick();
  assert.match(copied.at(-1), /^\/first-node-csv-worker .*terminal.*save reply/);
  get("other-question").onclick();
  assert.match(get("prompt").textContent, /^\/first-node-csv-worker .*serverless/);
  pickGuide(approval);
  assert(get("prompt").textContent.startsWith("/" + approval + " "));
  assert.equal(get("zip-checks").textContent, `.agents/skills/${approval}/references/acceptance.md`);
  pickClient("cursor");
  assert.equal(get("devin-legacy").hidden, true);
  assert.equal(get("zip").open, false);
  assert(!get("prompt").textContent.startsWith("/"));
});

test("the picker suggests a Zed invoice and keeps the alternate question", () => {
  const { get, pickClient, location } = openPage("#first-node-csv-worker/zed");
  assert.match(get("prompt").textContent, /Zed.*apps\/web.*apps\/docs/);
  assert.equal(get("example").href, `https://github.com/${examplesRepo}/blob/${pin}/examples/own-function/zed/README.md`);
  get("other-question").onclick();
  assert.equal(get("other-question").textContent, "Ask about a Zed invoice");
  pickClient("codex");
  assert.equal(get("zed-check").hidden, true);
  assert.match(get("prompt").textContent, /serverless Node/);
  get("other-question").onclick();
  assert.match(get("prompt").textContent, /VS Code/);
  pickClient("zed");
  assert.equal(location.hash, "#first-node-csv-worker/zed");
  assert.equal(get("zed-check").hidden, false);
  assert.match(get("install").textContent, /--agent universal$/);
});

test("checks all Copilot project folders before either install and follows the selected guide", async () => {
  const copied = [];
  const ui = openPage("#first-node-csv-worker/github-copilot", { writeText: value => copied.push(value) });
  assert(page.indexOf('id="copilot-check"') < page.indexOf('id="zip"'));
  assert(page.indexOf('id="copilot-check"') < page.indexOf('id="install"'));
  for (const [guide] of guideRows) {
    ui.pickGuide(guide);
    const command = `git ls-files --full-name --cached --others -- ":/.github/skills/${guide}" ":/.agents/skills/${guide}" ":/.claude/skills/${guide}"`;
    assert.equal(ui.get("copilot-get").textContent, "/skills get " + guide);
    assert.equal(ui.get("copilot-files").textContent, command);
    await ui.copyButton("copilot-files").onclick();
    assert.equal(copied.at(-1), command);
  }
  ui.pickClient("claude-code");
  assert.equal(ui.get("copilot-check").hidden, true);
  for (const id of ["copilot-get", "copilot-files"]) assert.equal(ui.get(id).textContent, "");
});

test("rejects invalid IDs", () => {
  const [guide, client] = ["first-node-csv-worker", "codex"];
  const invalid = [undefined, null, 0, true, {}, Symbol("id"), "", "__proto__", "constructor", "toString"];
  const next = "first-nextjs-export";
  const badGuides = [...invalid, client, [guide], new String(guide), `${guide} `, "approved-job-receipt@main",
    `${next}@main`, `${next}@${nextPin}`, `../${next}`, "First-nextjs-export", `${next}<b>`];
  for (const [validClient] of clientRows) {
    for (const id of badGuides) assert.throws(() => choose(id, validClient), TypeError);
  }
  for (const [validGuide] of guideRows) {
    for (const id of [...invalid, guide, [client], new String(client), "Codex", "codex\n", "grok"]) {
      assert.throws(() => choose(validGuide, id), TypeError);
    }
  }
});

test("falls back to Node.js for unknown guides in the URL", () => {
  for (const hash of ["", "#", "#main", "#__proto__/codex", "#first-nextjs-export@main/cursor",
    "#First-nextjs-export/cursor", "#<img src=x onerror=alert(1)>/cursor"]) {
    assertPage(hash, guideRows[0], "codex");
    assert.equal(openPage(hash).get("zip-check").textContent,
      openPage("#first-node-csv-worker/codex").get("zip-check").textContent);
  }
});

test("keeps a known guide and its pin when the rest of the URL is bad", () => {
  for (const row of guideRows) {
    for (const suffix of ["", "/", "/grok", "/<b>"]) assertPage(`#${row[0]}${suffix}`, row, "codex");
    assertPage(`#${row[0]}/cursor/main`, row, "cursor");
  }
});

test("keeps Next.js recovery separate from the temporary CSV exercise", () => {
  const { get, pickClient } = openPage("#first-nextjs-export");
  const readme = `https://github.com/${nextRepo}/blob/${nextPin}/README.md`;
  const recent = readme + "#did-the-request-or-the-worker-time-out";
  assert.equal(get("example").href, recent);
  assert.match(get("prompt").textContent, /Recent exports.*original request ID.*read-only/);
  assert.equal(get("other-question").textContent, "Try a temporary CSV");

  get("other-question").onclick();
  pickClient("github-copilot");
  assert.equal(get("example").href, readme + "#offline-csv-check");
  assert.match(get("prompt").textContent, /^\/first-nextjs-export .*4,107-byte CSV.*deletes/);
  assert.equal(get("other-question").textContent, "Check a lost reply");

  get("other-question").onclick();
  assert.equal(get("example").href, recent);
  assert.match(get("prompt").textContent, /Recent exports/);
});

const extensionReadme = "https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/d05e0dd3f2b34780061a9a15c0b0a8937310ab74/README.md";
const priorExtensionReadme = "https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/6f191e4610bb060353eecd8ae3aa384805eccc94/README.md";
const sqliteReadme = "https://github.com/primitivesystemsdev/fastapi-background-worker/blob/246ff25fca3f6dec37aeba75d8c1fce34b72d191/README.md";
const pdfTest = "https://github.com/primitivesystemsdev/fastapi-background-worker/tree/8f8b6b38da1ecfeb0f85db525a946b983bfd946f/pdf_export";

test("shows both FastAPI outcomes and the optional commands only for FastAPI", () => {
  const [, summary] = page.match(/<section class="summary"[^>]*>([\s\S]*?)<\/section>/);
  const [, passage] = summary.match(/<div id="fastapi-demo" class="path" hidden>([\s\S]*?)<\/div>/);
  const paragraphs = [...passage.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(match => match[1]);
  assert.equal(paragraphs.length, 10);
  const [existing, sqlite, template, postgres, invoice, sales, callback, saved, demo, compare] = paragraphs;
  assert.match(existing, /Already sent.*Check the original report.*owner/);
  assert.match(sqlite, /SQLite starter.*Check the March receipt.*original queue.*another report.*Lost the CSV save reply/);
  assert.match(sqlite, /original <code>REPORT_DB<\/code>.*<code>demo\.py<\/code> that has <code>--check-csv<\/code>.*GET, then check your existing March file.*without approving again or overwriting anything/);
  assert.ok(passage.indexOf("Check the March receipt") < passage.indexOf("init-postgres"));
  assert.match(template, /Full Stack FastAPI Template.*dashboard.*same account and database.*compare Python and TypeScript offline/);
  assert.ok(passage.indexOf("Read March") < passage.indexOf("init-postgres"));
  assert.match(postgres, /PostgreSQL starter ZIP.*v1[.]12[.]0.*gh fastapi-worker init-postgres.*without opening a database/);
  assert.ok(passage.indexOf("Check the original report") < passage.indexOf("init-postgres"));
  assert.match(passage, /<details id="fastapi-local" class="packaged">\s*<summary>Compare a callback with a worker on one machine<\/summary>/);
  assert.ok(passage.indexOf("init-postgres") < passage.indexOf("<details"));
  assert.ok(passage.indexOf("<details") < passage.indexOf("gh fastapi-worker demo"));
  const links = text => [...text.matchAll(/href="([^"]*)"/g)].map(match => match[1]);
  assert.deepEqual(paragraphs.map(links), [
    [`${priorExtensionReadme}#recover-the-postgresql-report`],
    [`${sqliteReadme}#check-the-original-receipt`, `${sqliteReadme}#download-a-saved-match-as-csv`],
    [`https://github.com/${examplesRepo}/blob/${pin}/python/postgres_reports/full_stack/README.md#check-a-saved-report-from-the-dashboard`,
      `https://github.com/${examplesRepo}/blob/${pin}/examples/fastapi-match/README.md#download-the-march-example`],
    [`${extensionReadme}#use-postgresql-without-a-shared-disk`],
    [`https://github.com/${examplesRepo}/blob/${pin}/skills/first-fastapi-worker/SKILL.md#download-an-invoice-csv`],
    ["https://github.com/primitivesystemsdev/examples/blob/2b45eeea6f2f2b1d3fb5215d68dfe7caf66eb110/python/first_worker/README.md#check-the-saved-sales-trial",
      `https://github.com/${examplesRepo}/blob/${pin}/skills/first-fastapi-worker/SKILL.md#generate-the-router-from-a-wheel`],
    [`${extensionReadme}#what-happens-if-the-process-stops-after-fastapi-sends-202`],
    [pdfTest],
    [`${extensionReadme}#install`, `${extensionReadme}#try-it-without-github-cli`],
    [`${extensionReadme}#try-it-in-two-terminals`, `${extensionReadme}#recover-one-report-after-a-lost-202`, `${priorExtensionReadme}#read-the-sample-receipt`],
  ]);
  assert.match(invoice, /fresh trial.*signed-in download.*wheel 0\.0\.10.*v1\.12\.0.*march.*125,yes,2.*second waits.*original worker/);
  assert.match(sales, /trial[.]json.*trial[.]started.*without a valid receipt, stop.*17 [+] 23 locally/);
  assert.match(sales, /wheel 0[.]0[.]15.*fresh folder.*temporary queue needs no shared disk.*40 for the owner.*404/);
  assert.ok(passage.indexOf("Check the March receipt") < passage.indexOf("signed-in download"));
  assert.match(callback, /short callback.*afford to lose it.*app process.*after 202 can interrupt it/);
  assert.match(saved, /Save the payment before 202.*worker builds it.*March payment of 125 cents.*two invoices/);
  assert.match(demo, /macOS or Linux.*gh extension list.*if absent.*v1\.12\.0.*<code>gh fastapi-worker demo<\/code> needs no FastAPI/);
  assert(demo.includes("50 and 75 cents to a payment of 125 cents. Expect <code>minimumInvoices</code> of 2"));
  assert.match(demo, /fresh temporary SQLite file and no HTTP/);
  assert.match(compare, /<code>gh fastapi-worker compare<\/code> with v1\.12\.0 needs Python with FastAPI and Pydantic 2/);
  assert.match(compare, /no ports and needs no existing queue/);
  assert.match(compare, /gh fastapi-worker --help.*start the worker before the first request/);
  assert.match(compare, /gh fastapi-worker recover.*fresh trial.*Two customers.*Lose one reply.*original runner.*--confirm.*read one receipt.*without starting a worker/);
  assert.doesNotMatch(passage, /<button|<input|data-copy/);

  const fastapi = "first-fastapi-worker";
  const assertDemo = ({ get }, guide) => {
    assert.equal(get("name").textContent, guide);
    assert.equal(get("fastapi-demo").hidden, guide !== fastapi, guide);
    assert.equal(get("fastapi-question").hidden, false, guide);
    assert.equal(get("other-question").hidden, guide === "first-pydantic-ai-worker", guide);
    if (guide === fastapi) {
      assert.equal(get("example").href, "https://primitivesystemsdev.github.io/examples/fastapi/");
    }
  };
  assertDemo(openPage(""), guideRows[0][0]);
  for (const [guide] of guideRows) assertDemo(openPage(`#${guide}/codex`), guide);

  const opened = openPage(`#${fastapi}/codex`);
  for (const [other] of guideRows.filter(([guide]) => guide !== fastapi)) {
    for (const change of [
      guide => opened.pickGuide(guide),
      guide => opened.pickLink(`#${guide}/codex`),
    ]) {
      change(other);
      assertDemo(opened, other);
      change(fastapi);
      assertDemo(opened, fastapi);
    }
  }
});

test("keeps the FastAPI question controls hidden and named in the markup", () => {
  const [, section] = page.match(/<section class="question">([\s\S]*?)<\/section>/);
  const [, controls] = section.match(/<p id="fastapi-question" class="path" hidden>([\s\S]*?)<\/p>/);
  const buttons = controls.match(/<button\b[^>]*>[^<]+<\/button>/g);
  assert.equal(buttons.length, 2);
  for (const button of buttons) assert(button.includes('type="button"'));
  assert(buttons[0].includes('data-copy="prompt" aria-label="Copy question"'));
  assert(buttons[1].includes('id="other-question" aria-controls="prompt"'));
  assert.equal(section.match(/<button/g).length, 2);
});

test("Cline keeps the lost-save question when changing clients and resets it for another guide", async () => {
  const copied = [];
  const ui = openPage("#first-typescript-worker/cline", { writeText: text => copied.push(text) });
  ui.get("other-question").onclick();
  await ui.copyButton("prompt").onclick();
  const recovery = copied.at(-1);
  assert.match(recovery, /^\/first-typescript-worker .*report-1.*read-only.*Don’t run setup/);
  ui.pickClient("cursor");
  assert.equal(ui.get("cline-command").textContent, "");
  assert.equal(ui.get("cline-check").hidden, true);
  await ui.copyButton("prompt").onclick();
  assert.equal(copied.at(-1), recovery.slice("/first-typescript-worker ".length));
  ui.pickClient("cline");
  assert.equal(ui.get("prompt").textContent, recovery);

  for (const [guide] of guideRows) {
    ui.pickGuide(guide);
    assert.equal(ui.get("cline-command").textContent, "/" + guide);
    assert.equal(ui.get("fastapi-question").hidden, false);
    const single = guide === "first-pydantic-ai-worker";
    assert.equal(ui.get("other-question").hidden, single);
    for (let i = 0; i < (single ? 1 : 2); i++) {
      await ui.copyButton("prompt").onclick();
      assert.equal(copied.at(-1), ui.get("prompt").textContent);
      assert(copied.at(-1).startsWith("/" + guide + " "));
      if (!single) ui.get("other-question").onclick();
    }
  }
  assert.match(ui.get("prompt").textContent, /^\/first-typescript-worker My app has no queue/);
});

test("Copilot can invoke the selected skill directly, including after a question or client switch", async () => {
  const copied = [];
  const { get, pickGuide, pickClient, copyButton } = openPage("#first-node-csv-worker/github-copilot", {
    writeText: value => copied.push(value),
  });
  for (const [guide] of guideRows) {
    pickGuide(guide);
    const prefix = "/" + guide + " ";
    assert(get("prompt").textContent.startsWith(prefix));
    if (get("other-question").hidden) continue;
    for (let i = 0; i < 2; i++) {
      const command = get("prompt").textContent;
      assert(command.startsWith(prefix));
      await copyButton("prompt").onclick();
      assert.equal(copied.at(-1), command);
      pickClient("cursor");
      await copyButton("prompt").onclick();
      assert.equal(copied.at(-1), command.slice(prefix.length));
      pickClient("github-copilot");
      assert.equal(get("prompt").textContent, command);
      get("other-question").onclick();
    }
  }
});

test("switches FastAPI questions, keeps the choice across agents and resets after another stack", () => {
  const opened = openPage("#first-fastapi-worker/codex");
  const { get, pickClient, pickGuide, pickLink } = opened;
  const ids = ["prompt", "example", "other-question"];
  const read = () => [...ids.map(id => get(id).textContent), get("example").href];
  const commands = () => ["preview", "install", "list", "file", "zip-sha"].map(id => get(id).textContent);
  const callback = read();
  const setup = commands();
  assert.match(callback[0], /^“[^“”]*202[^“”]*BackgroundTasks[^“”]*\?[^“”]*”$/);
  assert.equal(callback[2], "Ask about an invoice PDF");

  get("other-question").onclick();
  const pdf = read();
  assert.match(pdf[0], /^“[^“”]*save the payment before returning 202[^“”]*worker make the PDF[^“”]*\?[^“”]*”$/);
  assert.match(pdf[0], /fewest invoices.*no match/);
  assert.equal(pdf[2], "Ask about a short callback");
  assert.equal(pdf[3], pdfTest);
  assert.equal(get("status").textContent, "Showing the invoice PDF question.");
  assert.deepEqual(commands(), setup);

  pickClient("cursor");
  assert.deepEqual(read(), pdf);
  assert.equal(get("ask").textContent, "Cursor");
  assert.equal(get("status").textContent, "");

  get("other-question").onclick();
  assert.deepEqual(read(), callback);
  assert.equal(get("status").textContent, "Showing the callback question.");

  for (const [other] of guideRows.filter(([guide]) => guide !== "first-fastapi-worker")) {
    const fresh = openPage(`#${other}/cursor`);
    for (const change of [pickGuide, guide => pickLink(`#${guide}/cursor`)]) {
      get("other-question").onclick();
      assert.deepEqual(read(), pdf);
      change(other);
      assert.equal(get("prompt").textContent, fresh.get("prompt").textContent);
      assert.equal(get("example").href, fresh.get("example").href);
      change("first-fastapi-worker");
      assert.deepEqual(read(), callback);
    }
  }
});

const recipe = "https://github.com/primitivesystemsdev/typescript-sdk/blob/7e56a8b20ae819c300c5425b9a6d51eed4f985be/examples/forecast/next.md";

test("offers a serverless question on the Node.js guide without changing its setup or URL", async () => {
  const node = "first-node-csv-worker";
  const copied = [];
  const { get, copyButton, location, pickClient, pickGuide, pickLink } = openPage("", {
    writeText: async text => { copied.push(text); },
  });
  const read = () => [...["prompt", "example", "other-question"].map(id => get(id).textContent), get("example").href];
  const setup = () => ["name", "summary", "preview", "install", "list", "file", "zip-sha"].map(id => get(id).textContent);
  const invoice = read();
  const before = setup();
  assert.match(invoice[0], /first invoice worker.*new VS Code folder.*save once.*after reopening/);
  assert.match(get("summary").textContent, /saved it already.*original folder.*confirm/);
  assert.equal(invoice[2], "Ask about a serverless app");
  assert(get("summary").textContent.includes(`“${invoice[2]}”`));
  assert.equal(invoice[3], `https://github.com/${examplesRepo}/blob/${pin}/skills/first-node-csv-worker/SKILL.md#run-a-first-typescript-worker-in-vs-code`);

  get("other-question").onclick();
  const serverless = read();
  assert.match(serverless[0], /^“I need a result after closing this tab\.[^“”]*serverless Node\.js app[^“”]*\?[^“”]*”$/);
  assert.match(serverless[0], /must not start a second job.*plan before changing anything/);
  assert.equal(serverless[1], "Try the App Router recipe in an SDK checkout");
  assert.equal(serverless[2], "Ask about a VS Code invoice");
  assert.equal(serverless[3], recipe);
  assert.equal(get("status").textContent, "Showing the serverless question.");
  assert.deepEqual(setup(), before);
  assert.equal(location.hash, "");

  await copyButton("prompt").onclick();
  assert.equal(`“${copied.at(-1)}”`, serverless[0]);

  pickClient("cursor");
  assert.deepEqual(read(), serverless);
  assert.equal(location.hash, `#${node}/cursor`);
  get("other-question").onclick();
  assert.deepEqual(read(), invoice);
  assert.equal(get("status").textContent, "Showing the VS Code question.");

  for (const [other] of guideRows.filter(([guide]) => guide !== node)) {
    const fresh = openPage(`#${other}/cursor`);
    for (const change of [pickGuide, guide => pickLink(`#${guide}/cursor`)]) {
      get("other-question").onclick();
      assert.deepEqual(read(), serverless);
      change(other);
      assert.equal(get("prompt").textContent, fresh.get("prompt").textContent);
      assert.equal(get("example").href, fresh.get("example").href);
      change(node);
      assert.deepEqual(read(), invoice);
    }
  }
});

test("checks the original monthly CSV before pickup with or without scripts", () => {
  const [, check] = page.match(/<p id="saved-csv" class="path" hidden>([\s\S]*?)<\/p>/);
  const [, fallback] = page.match(/<section id="alternatives">([\s\S]*?)<\/section>/);
  assert(fallback.split("<li>")[1].includes(check));
  assert.match(check, /restore is complete, stop.*first-export\/.*saved ID and month.*Don’t submit again/);
  const guide = "skills/first-node-csv-worker/SKILL.md";
  const link = guide + "#check-the-monthly-csv";
  assert(check.includes(`href="https://github.com/${examplesRepo}/blob/${pin}/${link}"`));
  assert(readFileSync(new URL("README.md", import.meta.url), "utf8").includes(`(../../${link})`));
  const source = readFileSync(new URL("../../" + guide, import.meta.url), "utf8");
  const section = source.split("### Check the monthly CSV\n")[1].split("\n#")[0];
  const [, version, flags] = check.match(/First Worker ([\d.]+) .*?<code>(--check-csv [^<]+)<\/code>/);
  const lookup = section.indexOf(`@primitivesystemsdev/first-worker@${version} ${flags}`);
  const status = section.indexOf("node worker.mjs status november");
  assert(lookup >= 0 && lookup < status && status < section.indexOf("node worker.mjs work-checked november 2026-11"));
});

test("keeps a saved TypeScript report in the app queue before offering setup", () => {
  const [, path] = page.match(/<p id="own-report" class="path" hidden>([\s\S]*?)<\/p>/);
  const [, fallback] = page.match(/<section id="alternatives">([\s\S]*?)<\/section>/);
  assert(fallback.split("<li>")[1].includes(path));
  assert.match(path, /first-job\/.*stock forecast uses a different queue/);
  assert.match(path, /confirm the original ID and input.*Review your function before timing one call in a temporary queue/);
  assert.match(path, /after success.*self-contained.*runtime imports/i);
  const [, input] = path.match(/persistent disk.*sum\.mts.*<code>(\[[\d,]+\])<\/code>.*sample\.json/);
  const guide = "skills/first-node-csv-worker/SKILL.md";
  const skill = readFileSync(new URL("../../" + guide, import.meta.url), "utf8");
  assert(skill.split("\n").some(line => line.startsWith(`printf '%s' '${input}' | `) && line.includes("--try-function ")));
  const readme = readFileSync(new URL("README.md", import.meta.url), "utf8");
  const links = [
    guide + "#did-the-request-save",
    "examples/first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app",
    guide + "#try-an-app-function-before-choosing-a-queue",
    guide + "#use-an-existing-typescript-or-javascript-function",
  ];
  // The dashboard examples are separate from the installed guide.
  const gridPin = "a1517f7054950d61627ba17ff4ff5bd05ffc7de1";
  assert.match(gridPin, /^[0-9a-f]{40}$/);
  const grids = ["mui", "table"].map(folder => {
    const file = `examples/react-admin-export/${folder}/README.md`;
    assert(readFileSync(new URL("../../" + file, import.meta.url), "utf8").trim());
    return `https://github.com/${examplesRepo}/blob/${gridPin}/${file}`;
  });
  assert.match(path, /original ID in the same account.*leaving out pagination.*MUI X.*TanStack Table/);
  assert.deepEqual([...path.matchAll(/href="([^"]+)"/g)].map(match => match[1]),
    [...grids, ...links.map(link => `https://github.com/${examplesRepo}/blob/${pin}/${link}`)]);
  for (const link of links) {
    assert(readme.includes(`(../../${link})`));
    const [file, anchor] = link.split("#");
    const source = readFileSync(new URL("../../" + file, import.meta.url), "utf8");
    assert(source.split("\n").some(line => /^#{2,3} /.test(line)
      && line.toLowerCase().replace(/^#+ /, "").replace(/\?$/, "").replaceAll(" ", "-") === anchor), link);
  }
});

test("links the serverless recipe without scripts and in the README", () => {
  const [, fallback] = page.match(/<section id="alternatives">([\s\S]*?)<\/section>/);
  const items = fallback.split("<li>").slice(1);
  assert.deepEqual(items.map(item => item.includes(`href="${recipe}"`)), guideRows.map((row, index) => index === 0));

  const readme = readFileSync(new URL("README.md", import.meta.url), "utf8");
  const guide = "skills/first-node-csv-worker/SKILL.md";
  assert(readme.includes(`(${recipe})`));
  assert(items[0].includes('href="https://github.com/primitivesystemsdev/nextjs-web-worker"'));
  const [, demo] = page.match(/<p id="browser-demo" class="path" hidden>([\s\S]*?)<\/p>/);
  for (const link of [
    "https://primitive-stockroom.vercel.app/",
    "https://github.com/primitivesystemsdev/nextjs-web-worker/blob/d20eaa2fff662dc99d7b9a5b12764626544741b4/WORKER.md",
  ]) {
    assert(demo.includes(`href="${link}"`));
    assert(readme.includes(`(${link})`));
  }
  assert(readme.includes(`(https://github.com/${examplesRepo}/blob/${pin}/${guide}#approve-a-forecast-and-check-it-later)`));
  assert.match(readFileSync(new URL(`../../${guide}`, import.meta.url), "utf8"), /^## Approve a forecast and check it later$/m);
});

test("copies each FastAPI question without its display quotes", async () => {
  const copied = [];
  const { get, copyButton } = openPage("#first-fastapi-worker/codex", {
    writeText: async text => { copied.push(text); },
  });
  const button = copyButton("prompt");
  for (let turn = 0; turn < 2; turn++) {
    await button.onclick();
    assert.equal(`“${copied.at(-1)}”`, get("prompt").textContent);
    assert.equal(button.textContent, "Copied");
    assert.equal(get("status").textContent, "Copied the question.");
    get("other-question").onclick();
    assert.equal(button.textContent, "Copy question");
  }
  assert.notEqual(copied[0], copied[1]);

  for (const id of ["preview", "install", "list"]) {
    await copyButton(id).onclick();
    assert.equal(copied.at(-1), get(id).textContent);
    assert.equal(copyButton(id).textContent, "Copied");
    assert.equal(button.textContent, "Copy question");
    assert.equal(get("status").textContent, `Copied the ${id} command.`);
  }
});

test("selects the text when the clipboard is unavailable", async () => {
  const { get, copyButton, selections } = openPage("#first-fastapi-worker/codex", {
    writeText: async () => { throw new Error("denied"); },
  });
  for (const [id, label] of [["prompt", "question"], ["install", "install command"]]) {
    await copyButton(id).onclick();
    assert.equal(copyButton(id).textContent, "Copy manually");
    assert.equal(selections.at(-1), get(id));
    assert.equal(get("status").textContent, `Clipboard access is unavailable. Copy the ${label} manually.`);
  }
});

test("ignores a pending question copy after the question changes", async () => {
  for (const settle of ["resolve", "reject"]) {
    const pending = Promise.withResolvers();
    const { get, copyButton, selections } = openPage("#first-fastapi-worker/codex", {
      writeText: () => pending.promise,
    });
    const copy = copyButton("prompt").onclick();
    get("other-question").onclick();
    pending[settle]();
    await copy;
    assert.equal(copyButton("prompt").textContent, "Copy question");
    assert.equal(get("status").textContent, "Showing the invoice PDF question.");
    assert.equal(selections.length, 0);
  }
});

test("gives Pydantic AI the same commands and paths as Django for every agent", () => {
  const [added, django] = ["first-pydantic-ai-worker", "first-django-worker"];
  for (const [client] of clientRows) {
    const renamed = Object.fromEntries(Object.entries(choose(added, client))
      .map(([key, value]) => [key, value.replaceAll(added, django)]));
    assert.deepEqual(renamed, choose(django, client));
  }
});

test("offers the Next.js restart decision before choosing or installing a guide", () => {
  const intro = page.split('<div id="setup" hidden>')[0];
  const [, choice] = intro.match(/<details id="nextjs-choice" class="path">([\s\S]*?)<\/details>/);
  assert(choice.includes('href="https://primitivesystemsdev.github.io/examples/after/"'));
  const lab = readFileSync(new URL("../after/index.template.html", import.meta.url), "utf8");
  for (const label of ["Stops after 202", "Same account"]) {
    assert(choice.includes(`<strong>${label}</strong>`));
    assert(lab.includes(`checked> ${label}</label>`));
  }
  assert.match(choice, /<blockquote[^>]*>My Next\.js.*after\(\).*202.*without running commands or changing files/);
  assert.doesNotMatch(choice, /gh skill|npx |data-copy|\/skill:|<script/);
});

test("distinguishes live orders from saved invoice input before setup", () => {
  const beforeSetup = page.split('<div id="setup" hidden>')[0];
  assert.match(beforeSetup, /Next.js.*TanStack Start.*Node.js.*current orders when the worker runs.*PostgreSQL.*Next.js CSV.*FastAPI.*approved invoice amounts before returning HTTP 202/);
  const { get, pickGuide } = openPage("#first-fastapi-worker/claude-code");
  assert.match(get("summary").textContent, /How many workers do I need[?]/);
  assert.match(get("summary").textContent, /resume a daily CSV export.*PostgreSQL/);
  assert.match(get("summary").textContent, /approved amounts in PostgreSQL before 202.*SQLite.*persistent disk/);
  assert.match(get("prompt").textContent, /another machine.*approved invoice amounts.*PostgreSQL.*lost reply without submitting twice/);
  pickGuide("first-postgres-worker");
  assert.match(get("summary").textContent, /live orders when the report runs.*request time.*snapshot/);
  assert.doesNotMatch(get("prompt").textContent, /invoice/);
  assert.equal(get("agent").value, "claude-code");
});

test("separates an app query from monthly setup after the recovery step", () => {
  const { get } = openPage("#first-postgres-worker/codex");
  assert.match(get("summary").textContent, /your own TypeScript query or read live orders/);
  const setup = page.split('<details id="postgres-setup"')[1].split("</details>")[0];
  const query = setup.indexOf('href="https://github.com/' + examplesRepo + '/blob/' + pin + '/skills/first-postgres-worker/SKILL.md#run-your-own-typescript-query"');
  assert.ok(query > 0);
  assert.match(setup.slice(0, query), /Skip setup.*original ID.*same user.*same input/);
  assert.match(setup.slice(query), /Run your TypeScript query.*two customers.*Skip the monthly commands/);
  const npm = setup.indexOf('href="https://github.com/' + examplesRepo + '/blob/' + pin + '/skills/first-postgres-worker/SKILL.md#add-the-files-for-a-separate-report-queue"');
  assert.ok(npm > query);
  const monthly = setup.slice(npm);
  const cli = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1";
  assert.ok(monthly.includes("<code>" + cli + " --plan-next-report --json</code>"));
  assert.match(monthly, /Omit <code>--json<\/code> for text/);
  assert.match(monthly, /Stop on a refusal.*workerStatus.*existing.*found.*keep the worker, route and database.*Skip setup/);
  assert.match(monthly, /Even on exit 0, stop after review.*setupAuthorized: false/);
  assert.match(monthly, /app\/\(team\)\/reports\/page\.tsx.*app\/\(team\)\/feed\.xml\/route\.ts.*PLAN_API_REPORTS.*src\//);
  assert.match(monthly, /missing worker.*middleware and rewrites.*separate approval.*0\.92\.1 <code>--fit-app/);
  assert.doesNotMatch(setup, /0\.7[013]\.0|--init --postgres/);
  assert.match(setup.slice(query, npm), /src\/app\/.*existing.*\/reports/);
  assert.match(setup.slice(npm), /\/api\/reports.*Skip the commands below/);
  for (const id of ["nextjs", "tanstack"]) assert.ok(setup.indexOf('id="' + id + '"') > npm);
});

test("copy one framework setup without changing the PostgreSQL skill or client", async () => {
  let copied;
  const ui = openPage("#first-postgres-worker/claude-code", { writeText: text => { copied = text; } });
  const install = ui.get("install").textContent;
  for (const framework of ["nextjs", "tanstack"]) {
    await ui.copyButton(framework).onclick();
    assert.equal(copied, "gh first-worker postgres --" + framework);
    const label = framework === "nextjs" ? "Next.js" : "TanStack Start";
    assert.equal(ui.get("status").textContent, "Copied the " + label + " command.");
    assert.equal(ui.get("install").textContent, install);
    assert.equal(ui.location.hash, "#first-postgres-worker/claude-code");
  }
  ui.pickGuide("first-nextjs-export");
  assert.equal(ui.get("postgres-setup").hidden, true);
  assert.match(ui.get("summary").textContent, /PostgreSQL.*live orders/);
  assert.equal(ui.get("status").textContent, "");
});

test("switch to a TanStack Start recovery without changing the PostgreSQL install", () => {
  const { get, pickClient } = openPage("#first-postgres-worker/codex");
  const before = get("install").textContent;
  assert.equal(get("other-question").textContent, "Check a lost reply");
  get("other-question").onclick();
  assert.equal(get("install").textContent, before);
  assert.match(get("prompt").textContent, /TanStack Start.*original account, ID and month without saving again/);
  assert.equal(get("example").href, "https://github.com/primitivesystemsdev/examples/blob/87ce10ce4675ed6839a35be0d950fa152965374a/examples/tanstack-postgres/README.md#lose-the-reply-on-purpose");
  pickClient("claude-code");
  assert.match(get("prompt").textContent, /Ask before reading anything/);
  get("other-question").onclick();
  assert.equal(get("example").href, get("source").href);
  assert.match(get("prompt").textContent, /15 minutes/);
});

test("shows the PostgreSQL report question separately from the Next.js starter", () => {
  const { get, pickGuide } = openPage("#first-postgres-worker/claude-code");
  assert.match(get("summary").textContent, /live orders.*separate worker.*without sharing a disk.*15-minute.*queue.*frozen/);
  assert.match(get("prompt").textContent, /15 minutes.*PostgreSQL.*refunds.*approval.*lost reply.*without saving.*before running SQL/);
  assert.equal(get("example").href, get("source").href);
  assert.equal(get("catalog").hidden, false);
  pickGuide("first-nextjs-export");
  assert.equal(get("catalog").hidden, true);
  assert.ok(get("example").href.includes(nextPin));
  assert.doesNotMatch(get("prompt").textContent, /PostgreSQL/);
});


test("reading a lost Django reply keeps the same pinned guide and separates the example ZIP", () => {
  const { get, pickClient, pickGuide } = openPage("#first-django-worker/codex");
  const install = get("install").textContent;
  const guide = get("source").href;
  const links = page.split('<p id="django-demo"')[1].split("</p>")[0];
  assert.deepEqual([...links.matchAll(/href="([^"]+)"/g)].map(m => m[1]),
    [guide + "#finish-one-saved-request", guide + "#try-one-report"]);
  assert(links.includes("django-invoice.zip"));
  assert.match(get("summary").textContent, /Import a CSV.*original ID before uploading again/);
  assert.equal(get("other-question").textContent, "Check a lost reply");
  get("other-question").onclick();
  assert.equal(get("example").href, guide + "#finish-one-saved-request");
  assert.match(get("prompt").textContent, /march-close.*original queue.*without submitting again.*READY.*active.*--work-demo.*Don’t run/);
  assert.equal(get("install").textContent, install);
  pickClient("claude-code");
  assert.equal(get("example").href, guide + "#finish-one-saved-request");
  assert.equal(get("zip-url").textContent, "first-django-worker-1.68.0.zip");
  pickGuide("first-fastapi-worker");
  assert.equal(get("django-demo").hidden, true);
});

test("shows the Pydantic AI question and plain source link, then restores Django", () => {
  const { get, pickGuide } = openPage("#first-django-worker/cursor");
  const ids = ["name", "summary", "prompt", "example", "zip-sha", "zip-file", "install"];
  const read = () => ids.map(id => get(id).textContent);
  const before = read();
  pickGuide("first-pydantic-ai-worker");
  assert.match(get("summary").textContent, /fresh chat.*deferred call after approval/);
  assert.match(get("prompt").textContent, /^“[^“”]*Pydantic AI[^“”]*\?[^“”]*”$/);
  assert.equal(get("ask").textContent, "Cursor");
  assert.equal(get("example").href,
    `https://github.com/${examplesRepo}/blob/${pin}/skills/first-pydantic-ai-worker/SKILL.md`);
  for (const [index, value] of read().entries()) assert.notEqual(value, before[index], ids[index]);
  pickGuide("first-django-worker");
  assert.deepEqual(read(), before);
});

test("the Python guide opens on recovery and keeps setup separate across agents", async () => {
  const guide = "first-python-worker";
  const copied = [];
  const ui = openPage(`#${guide}/opencode`, { writeText: text => copied.push(text) });
  const { get, pickGuide, pickClient, copyButton } = ui;
  const link = `https://github.com/${examplesRepo}/blob/${pin}/skills/${guide}/SKILL.md`;
  const source = readFileSync(new URL(`../../skills/${guide}/SKILL.md`, import.meta.url), "utf8");
  assert.match(source, /^## Already tried\?$/m);
  assert.match(source, /^## Before a fresh trial$/m);
  const recovery = get("prompt").textContent;
  assert.match(recovery, /original module.*trial[.]json without importing.*stop.*Don’t rerun/);
  assert.equal(get("example").href, link + "#already-tried");
  assert.equal(get("other-question").textContent, "Try a new calculation");
  assert.equal(get("fastapi-demo").hidden, true);

  get("other-question").onclick();
  assert.equal(get("other-question").textContent, "Check a saved trial");
  assert.equal(get("example").href, link + "#before-a-fresh-trial");
  pickClient("claude-code");
  await copyButton("prompt").onclick();
  assert.match(copied.at(-1), /^\/first-python-worker .*calculate\(batch\).*known answer.*read-only check and stop.*Ask before/);
  pickGuide("first-fastapi-worker");
  pickGuide(guide);
  pickClient("opencode");
  assert.equal(get("prompt").textContent, recovery);
  assert.equal(get("example").href, link + "#already-tried");
});

test("opens the TypeScript function guide from a link and clears its lost-save question on a guide switch", () => {
  const guide = "first-typescript-worker";
  const hash = `#${guide}/opencode`;
  const { get, checked, location, pickGuide, pickLink } = openPage(hash);
  const read = () => [...["prompt", "example", "other-question"].map(id => get(id).textContent), get("example").href];
  const link = `https://github.com/${examplesRepo}/blob/${pin}/skills/${guide}/SKILL.md`;
  const slow = read();
  assert.deepEqual(checked, [guide]);
  for (const text of [/TypeScript/, /no queue/i, /private persistent disk/i, /synthetic JSON/i]) assert.match(slow[0], text);
  assert.match(slow[0], /five proposed files and stop before staging/);
  assert.equal(slow[2], "Check a lost save");
  assert.equal(slow[3], link);

  const node = "first-node-csv-worker";
  const fresh = openPage(`#${node}/opencode`);
  for (const change of [pickGuide, id => pickLink(`#${id}/opencode`)]) {
    get("other-question").onclick();
    assert.equal(get("prompt").textContent, "“I may have saved report-1 and lost the reply. How can I check the exact project I used without saving again? Keep the check read-only and compare the input with worker-sample.json. If you can’t tell whether it saved, stop there. Don’t run setup, resubmit or start a worker.”");
    assert.equal(get("other-question").textContent, "Ask about a slow function");
    assert.equal(get("example").href, link);
    assert.notEqual(get("status").textContent, "");
    change(node);
    for (const id of ["prompt", "example", "other-question", "status"]) assert.equal(get(id).textContent, fresh.get(id).textContent);
    assert.equal(get("example").href, fresh.get("example").href);
    change(guide);
    assert.deepEqual(read(), slow);
    assert.equal(location.hash, hash);
  }
});

test("names every stack in the description and distinguishes both AI guides in the footer", () => {
  const [, description] = page.match(/<meta name="description" content="([^"]*)">/);
  for (const [, label] of guideRows) assert(description.includes(label), label);
  const [, footer] = page.match(/<footer>([\s\S]*?)<\/footer>/);
  for (const [, label, repo] of guideRows) if (repo === examplesRepo) assert(footer.includes(label), label);
  assert(footer.includes(`Pydantic AI and AI SDK source at <code>${pin.slice(0, 8)}</code>`));
});

const approvalBase = "https://github.com/" + examplesRepo + "/blob/" + pin + "/skills/" + approval + "/";
const pinnedAcceptance = new URL("../../skills/approved-job-receipt/references/acceptance.md", import.meta.url);

test("links the trial, recovery and matching checklist with and without scripts", () => {
  const [, panel] = page.match(/<div id="approval-files"[^>]*>([\s\S]*?)<\/div>/);
  const [, fallback] = page.match(/<section id="alternatives">([\s\S]*?)<\/section>/);
  const readme = readFileSync(new URL("README.md", import.meta.url), "utf8");
  const guide = readFileSync(new URL("../SKILL.md", pinnedAcceptance), "utf8");
  const checks = readFileSync(pinnedAcceptance, "utf8");
  for (const [source, file, heading] of [
    [guide, "SKILL.md", "Run one local forecast"],
    [guide, "SKILL.md", "Connect an existing app"],
    [guide, "SKILL.md", "Did the job start?"],
    [checks, "references/acceptance.md", "Check the saved result"],
  ]) {
    assert(source.split("\n").includes("## " + heading), heading);
    const url = approvalBase + file + "#" + heading.toLowerCase().replace(/\?$/, "").replaceAll(" ", "-");
    for (const section of [panel, fallback]) assert(section.includes('href="' + url + '"'), url);
    assert(readme.includes("(" + url + ")"), url);
  }
  assert.match(panel, /node inventory-chat\/demo\.mjs read.*original demo folder/);
});

test("keeps the selected AI SDK question and checklist across clients, then resets on guide change", async () => {
  let copied;
  const { get, pickClient, pickGuide, copyButton } = openPage("#" + approval, { writeText: value => { copied = value; } });
  for (const recovery of [false, true]) {
    if (recovery) get("other-question").onclick();
    for (const [client, , folder] of clientRows) {
      pickClient(client);
      assert.equal(get("example").href, approvalBase + "SKILL.md#" + (recovery ? "connect-an-existing-app" : "run-one-local-forecast"));
      assert.equal(get("zip-checks").textContent, folder + "/skills/" + approval + "/references/acceptance.md");
      await copyButton("prompt").onclick();
      const prefix = skillPrefix(approval, client);
      assert.equal(get("prompt").textContent, prefix ? copied : "“" + copied + "”");
      if (prefix) assert(copied.startsWith(prefix));
      else assert(!copied.startsWith("/"));
      if (recovery) assert.match(copied, /original request.*owner.*read-only.*message ID and input.*attempt and run ID.*unknown.*Don’t/);
      else assert.match(copied, /local inventory forecast.*Ask before.*stop for my decision/);
    }
  }
  pickGuide("first-fastapi-worker");
  assert.equal(get("approval-files").hidden, true);
  assert.equal(get("zip-checks-note").hidden, true);
  assert.equal(get("zip-checks").textContent, "");
  assert(!get("example").href.includes(approval));
  assert(!get("prompt").textContent.includes("AI SDK Chat"));
  pickGuide(approval);
  assert.equal(get("other-question").textContent, "Check a lost reply");
  assert.match(get("prompt").textContent, /local inventory forecast/);
});

test("checks only the pinned GitHub CLI files for the selected guide and agent", async () => {
  assert.ok(page.includes('<details id="check-pin" class="path" hidden>'));
  const withRepoId = {
    "first-node-csv-worker": "d050731596c706c05339a4ebd8a8b4d5db5f610e8bc5c2dfeb0986dc4e03c467",
    "first-postgres-worker": "b5d9f5c2e3cbe74d9927f074b5ac7052b727ad6ed5390fc8ca6fab25ad87b06f",
    "first-fastapi-worker": "5a23a148cdc55d343d74f26c1cb45bd4bf3c93d86ca2dec1dfecf8d2df6d045a",
    "first-django-worker": "5a8dc6d802efdf4649b873557817f383a1fb66ccb8de8e720cfc1f5064ec5249",
    "first-pydantic-ai-worker": "acb3c29b6646d4ba3cd3aed893d154d8f68ff37e789d586e02d53f103591f66b",
    "approved-job-receipt": "3afd35028abeddf2d45bcaf33f2ece997761672e26b07aacec011659c555d8d8",
    "first-python-worker": "9084e7e1b3819022fa5b58b8064fa492a7bfce998bfc375140955094695f7ad8",
    "first-typescript-worker": "a2e7d73710c30037072e2aad3c497011327a16476a7c7ed603155d539354b719",
  };
  const hashes = {
    "first-node-csv-worker": "61fb33eb92dab50c761afdd37a15710fd641e4e3e4a15f761c65baeccbb4b0dc",
    "first-fastapi-worker": "9be865d050e9edbc901b715a9843565104da288759395e6e7cabb5ae4fe39cd6",
    "first-django-worker": "77c32694d2872ca5206ab32bccf265dc4699b7c9029c4433429bdf9567625c20",
    "approved-job-receipt": "b843ab8e940b16600fbf1e12a52e1f590755ad4893cd82b9ca117ccba8e53f6e",
    "first-pydantic-ai-worker": "4765d56053aee747c16034560bb94f6b5635faafb652457a1f9ce7a55c08efd4",
    "first-postgres-worker": "f383cc64a741c31d39e881590b7626b9cf97782396f2abde5c460cd471a3c5e5",
    "first-python-worker": "775d53a6025060d53ad6986f02e77180ed2aafac5a34b0b088842063e92ca372",
    "first-typescript-worker": "162797b9c726448d288445b0919cacb84f34c20faad2e7e50e85f73a3cd0e604",
  };
  const reference = readFileSync(pinnedAcceptance);
  const acceptance = createHash("sha256").update(reference).digest("hex");
  let copied;
  const ui = openPage("#first-postgres-worker", { writeText: async value => { copied = value; } });
  for (const [guide, , repo] of guideRows) {
    ui.pickGuide(guide);
    for (const [client, , folder] of clientRows) {
      ui.pickClient(client);
      const visible = repo === examplesRepo;
      assert.equal(ui.get("check-pin").hidden, !visible);
      const base = folder + "/skills/" + guide;
      const extra = guide === approval ? " " + acceptance + " " + base + "/references/acceptance.md" : "";
      const expected = "printf '%s  %s\\n' " + hashes[guide] + " " + base + "/SKILL.md" + extra + " | shasum -a 256 -c -";
      const current = visible ? expected.replace(hashes[guide], withRepoId[guide]) : "";
      assert.equal(ui.get("verify-current").textContent, current);
      assert.equal(ui.get("verify").textContent, visible ? expected : "");
      if (visible) {
        await ui.copyButton("verify-current").onclick();
        assert.equal(copied, current);
        await ui.copyButton("verify").onclick();
        assert.equal(copied, expected);
      }
    }
  }
});

test("updates the ZIP, checksum and project path when switching guides and editors", () => {
  const base = "https://github.com/primitivesystemsdev/examples/releases/download/skills-v1.68.0/";
  const digests = {
    [approval]: "313ea78057af65ef66a05bdb2f7ad6fa97650969f6fab1791b851ab3d29ab98d",
    "first-nextjs-export": "3993733fb3e73dcc691197bb28ae6b8c6bcc4a41883d819b0d176d29f6d222ae",
    "first-node-csv-worker": "9635d5ced10a3ae6a848f49b2d5f9f3f7a7d29243f742deb45211a1a72461c9c",
    "first-postgres-worker": "9a67208fb8e07cb9449cc9742daa98c67e412aa5844d3b82089471237a588c35",
    "first-fastapi-worker": "7350b0a6f1e0cad04ae710b325641698c9b9da0c51ddcc6088351db3aa4d1b48",
    "first-django-worker": "f6fad8eea8f58bebc3e103b1690cae6673ccdfb99cd7f476cb00e97248f03ace",
    "first-pydantic-ai-worker": "74617b8b61446c8b62a2ffd8af1f7131ada36c39670df08f3ab04fb86c54ce9c",
    "first-python-worker": "823a5821b93f121de6383ef87492043e4e8ae2c126f031c56acd712886446e7c",
    "first-typescript-worker": "c7b8d73805b052916afeb5ea894ebbaee00bf5022a612f18a2f4f7230f61f1d4",
  };
  const { get, pickGuide, pickClient } = openPage("#first-nextjs-export/claude-code");
  const assertZip = (guide, folder) => {
    const digest = digests[guide];
    const next = guide === "first-nextjs-export";
    const file = next ? "first-nextjs-export-0b067c9b.zip" : guide + "-1.68.0.zip";
    const prefix = next ? `https://github.com/${nextRepo}/releases/download/first-nextjs-export-0b067c9b/` : base;
    assert.equal(get("zip").hidden, false);
    assert.equal(get("zip-url").href, prefix + file);
    assert.equal(get("zip-url").textContent, file);
    assert.equal(get("zip-sha").textContent, digest);
    assert.equal(get("zip-file").textContent, `${folder}/skills/${guide}/SKILL.md`);
    assert.equal(get("zip-check").textContent, String.raw`printf '%s  %s\n' ${digest} ${file} | shasum -a 256 -c -`);
  };
  assertZip("first-nextjs-export", ".claude");
  for (const [guide] of guideRows) {
    pickGuide(guide);
    for (const [client, , folder] of clientRows) {
      pickClient(client);
      assertZip(guide, folder);
    }
  }
});

test("hides mismatched releases independently when a source changes", () => {
  for (const [old, stale, current] of [
    [pin, "first-node-csv-worker", "first-nextjs-export"],
    [pin, "first-postgres-worker", "first-nextjs-export"],
    [pin, "first-python-worker", "first-nextjs-export"],
    [pin, "first-pydantic-ai-worker", "first-nextjs-export"],
    [nextPin, "first-nextjs-export", "first-fastapi-worker"],
  ]) {
    const source = script.replace(old, "0".repeat(40));
    const { get, pickGuide } = openPage("#" + current, { source });
    assert.equal(get("zip").hidden, false);
    pickGuide(stale);
    assert.equal(get("zip").hidden, true);
    assert.equal(get("check-pin").hidden, true);
    assert.equal(get("verify").textContent, "");
    assert.equal(get("zip-url").href, undefined);
    for (const id of ["zip-url", "zip-sha", "zip-file", "zip-check", "zip-status"]) assert.equal(get(id).textContent, "");
    pickGuide(current);
    assert.equal(get("zip").hidden, false);
  }
});

// Swap the Node.js digest for a small fixture's so matches use real SHA-256.
const zipBytes = new TextEncoder().encode("guide zip");
const otherBytes = zipBytes.map((byte, index) => index ? byte : byte ^ 1);
const source = script.replace("9635d5ced10a3ae6a848f49b2d5f9f3f7a7d29243f742deb45211a1a72461c9c", createHash("sha256").update(zipBytes).digest("hex"));
const zipHash = "#first-node-csv-worker/codex";
const matched = /^The SHA-256 matches\./;
const mismatched = /^The SHA-256 doesn’t match\./;
function heldFile(bytes) {
  const { promise, resolve } = Promise.withResolvers();
  return { size: bytes.length, arrayBuffer: () => promise, finish: () => resolve(bytes) };
}

test("checks ZIP bytes against the active guide, not the name or type", async () => {
  const { get, pickGuide, pickZip } = openPage(zipHash, { source });
  const status = get("zip-status");
  const command = get("zip-check").textContent;
  const good = new File([zipBytes], "renamed.txt", { type: "text/plain" });
  await pickZip(good);
  assert.match(status.textContent, matched);
  assert.equal(get("zip-check").textContent, command);
  assert.doesNotMatch(status.textContent, /renamed/);
  await pickZip(new File([otherBytes], "first-node-csv-worker-1.68.0.zip", { type: "application/zip" }));
  assert.match(status.textContent, mismatched);
  assert.doesNotMatch(status.textContent, /first-node/);
  pickGuide("first-fastapi-worker");
  await pickZip(good);
  assert.match(status.textContent, mismatched);
});

test("checks a Pydantic AI ZIP against its own digest", async () => {
  const hash = "#first-pydantic-ai-worker/claude-code";
  const listed = openPage(hash).get("zip-sha").textContent;
  assert.match(listed, /^[a-f0-9]{64}$/);
  const source = script.replace(listed, createHash("sha256").update(zipBytes).digest("hex"));
  const { get, pickGuide, pickZip } = openPage(hash, { source });
  const status = get("zip-status");
  await pickZip(new File([zipBytes], "guide.zip"));
  assert.match(status.textContent, matched);
  await pickZip(new File([otherBytes], "guide.zip"));
  assert.match(status.textContent, mismatched);
  pickGuide("first-django-worker");
  assert.equal(status.textContent, "");
  await pickZip(new File([zipBytes], "guide.zip"));
  assert.match(status.textContent, mismatched);
});

test("bounds ZIP reads and explains a failed check", async () => {
  let reads = 0;
  const file = size => ({ size, async arrayBuffer() { reads++; throw new Error("/private/guide.zip"); } });
  const { get, pickZip } = openPage(zipHash);
  await pickZip(file(64 * 1024));
  assert.match(get("zip-status").textContent, /too large/);
  const old = openPage(zipHash, { crypto: {} });
  await old.pickZip(file(1));
  assert.match(old.get("zip-status").textContent, /terminal check below/);
  assert.match(old.get("zip-check").textContent, /^printf .+ \| shasum -a 256 -c -$/);
  assert.equal(old.get("zip-check").textContent, get("zip-check").textContent);
  assert.equal(reads, 0);
  await pickZip(file(64 * 1024 - 1));
  assert.equal(reads, 1);
  assert.match(get("zip-status").textContent, /^This file couldn’t be checked\./);
  assert.doesNotMatch(get("zip-status").textContent, /private/);
});

test("clears finished and pending ZIP checks on every switch", async () => {
  for (const change of [
    page => page.pickGuide("first-django-worker"),
    page => page.pickGuide("first-nextjs-export"),
    page => page.pickGuide("first-pydantic-ai-worker"),
    page => page.pickClient("cursor"),
    page => page.pickLink("#first-node-csv-worker/cursor"),
    page => page.get("zip-pick").onclick(),
  ]) {
    for (const finished of [true, false]) {
      const opened = openPage(zipHash, { source });
      const status = opened.get("zip-status");
      const file = heldFile(zipBytes);
      const check = opened.pickZip(file);
      if (finished) {
        file.finish();
        await check;
        assert.match(status.textContent, matched);
      }
      change(opened);
      assert.equal(opened.get("zip-pick").value, "");
      assert.equal(status.textContent, "");
      file.finish();
      await check;
      assert.equal(status.textContent, "");
    }
  }
});

test("keeps the latest ZIP result when reads overlap", async () => {
  const { get, pickZip } = openPage(zipHash, { source });
  const status = get("zip-status");
  const [first, second] = [heldFile(zipBytes), heldFile(otherBytes)];
  const checks = [pickZip(first), pickZip(second)];
  second.finish();
  await checks[1];
  assert.match(status.textContent, mismatched);
  first.finish();
  await checks[0];
  assert.match(status.textContent, mismatched);
  const third = heldFile(zipBytes);
  const check = pickZip(third);
  assert.equal(status.textContent, "");
  third.finish();
  await check;
  assert.match(status.textContent, matched);
});

test("keeps the ZIP disclosure closed with a terminal check and no docs link", () => {
  const [, attributes, body] = page.match(/<details id="zip"([^>]*)>([\s\S]*?)<\/details>/);
  assert.equal(attributes.trim(), 'class="packaged path" hidden');
  assert.match(body, /^\s*<summary>[^<]+<\/summary>/);
  assert.match(body, /<label for="zip-pick">[^<]+<\/label><input id="zip-pick" type="file" accept="\.zip">/);
  assert(body.includes('<p id="zip-status" role="status"></p>'));
  assert.doesNotMatch(body, /<button|<script|data-copy|\son\w+=/);
  assert.doesNotMatch(body, /href=/);
  // A direct child of the disclosure gets the block and select-all styles.
  assert.match(body, /<\/p>\s*<code id="zip-check"><\/code>\s*<p>Stop unless [^\n]*<code>OK<\/code>/);
});

test("builds the same page twice with no tokens left", () => {
  assert.equal(build(), page);
  assert.doesNotMatch(page, /RELEASE_REV|SHORT_REV|SCRIPT_HASH|STYLE_HASH|\/\* (?:STYLES|SCRIPT) \*\//);
});

test("shows every source and full commit without scripts", () => {
  assert(page.includes('<div id="setup" hidden>'));
  const fallback = page.match(/<section id="alternatives">([\s\S]*?)<\/section>/)[1];
  const items = fallback.split("<li>").slice(1);
  assert.equal(items.length, guideRows.length);
  for (const [index, [guide, , repository, commit]] of guideRows.entries()) {
    assert(items[index].includes(`href="https://github.com/${repository}/blob/${commit}/skills/${guide}/SKILL.md"`));
    assert(items[index].includes(`From <code>${repository}</code> at commit <code>${commit}</code>`));
  }
});

test("offers the installed guides in a closed disclosure without scripts", () => {
  const blocks = [...page.matchAll(/<details\b(?! id="(?:zip|catalog|check-pin|fastapi-local|postgres-setup|nextjs-choice)")([^>]*)>([\s\S]*?)<\/details>/g)];
  assert.equal(blocks.length, 1);
  const [{ index, 1: attributes, 2: body }] = blocks;
  assert.equal(attributes.trim(), 'class="packaged"');
  // It follows the no-script section, outside the hidden setup.
  assert(index > page.indexOf('<section id="alternatives">'));
  assert.match(body, /^\s*<summary><h2>[^<]+<\/h2><\/summary>/);
  assert.doesNotMatch(body, /<button|<script|data-copy|\son\w+=/);

  const skill = "@primitivesystemsdev/first-worker#primitive-local-forecast";
  const intent = "npx --offline --no --ignore-scripts @tanstack/intent@0.5.7";
  const commands = [...body.matchAll(/<div class="terminal"><code>([^<]*)<\/code><\/div>/g)].map(match => match[1]);
  const manifest = JSON.parse(readFileSync(new URL("../../examples/first-worker-package/manifest.json", import.meta.url), "utf8"));
  assert.deepEqual(commands, [
    `npm install --prefix . --ignore-scripts --save-exact ${manifest.name}@${manifest.version} @tanstack/intent@0.5.7`,
    JSON.stringify({ intent: { skills: [skill] } }),
    `${intent} list --json`,
    `${intent} load '${skill}'`,
  ]);
  const [name, slug] = skill.split("#");
  const file = `skills/${slug}/SKILL.md`;
  assert.equal(manifest.name, name);
  assert(manifest.files.includes(file));
  const packaged = manifest.files.filter(path => /^skills\/[^/]+\/SKILL\.md$/.test(path));
  const alternatives = [...body.matchAll(/<li><code>([^<]+)<\/code>/g)].map(match => match[1]);
  assert.equal(packaged.length, 6);
  const compare = body.match(/<code>primitive-compare-forecast<\/code>([^<]*)/)[1];
  const query = body.match(/<code>primitive-postgres-report<\/code>([^<]*)/)[1];
  assert.match(compare, /saved forecast.*serverless host/);
  assert.match(query, /your own TypeScript query/);
  for (const text of [compare, query]) assert(text.includes(`First Worker ${manifest.version}`));
  assert.deepEqual([slug, ...alternatives].map(s => `skills/${s}/SKILL.md`).toSorted(), packaged.toSorted());
  assert.match(body, /in both <code>package\.json<\/code> and the load command/);
  assert(body.includes(`<code>package.json</code> lists <code>${name}</code>`));
  assert.match(body, /workspace root can show different guides/);
  assert.match(body, /app list replaces the inherited list/);
  assert.match(body, /packageVersion.*packageRoot/);
  assert.match(body, /First Worker version from the one listed/);
  for (const prefix of ["./", "../../"]) assert(body.includes(`<code>${prefix}node_modules/.bin/intent</code>`));
  assert.deepEqual([...body.matchAll(/href="([^"]*)"/g)].map(match => match[1]), [
    `https://tanstack.com/intent/registry/${encodeURIComponent(name)}/${slug}`,
    "https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#try-the-packaged-guide-with-tanstack-intent",
  ]);
});

test("the project URL installs one guide and clears stale commands on other choices", async () => {
  const [, attributes, body] = page.match(/<details id="catalog"([^>]*)>([\s\S]*?)<\/details>/);
  assert.equal(attributes.trim(), 'class="packaged path" hidden');
  assert.match(body, /--project.*globally.*find-skills.*<strong>No<\/strong>/);
  assert.doesNotMatch(body, /--yes|--global/);
  const copied = [];
  const ui = openPage("#first-node-csv-worker/codex", { writeText: async value => copied.push(value) });
  const base = "npx --workspaces=false --ignore-scripts skills@1.12.2 add https://primitivesystemsdev.github.io/examples/skills/";
  for (const [guide, , repo] of guideRows) {
    ui.pickGuide(guide);
    for (const [agent, , dir] of clientRows) {
      ui.pickClient(agent);
      const supported = repo === examplesRepo && (agent === "codex" || agent === "claude-code");
      assert.equal(ui.get("catalog").hidden, !supported);
      assert.equal(ui.get("browse").textContent, supported ? base + " --list --no-telemetry" : "");
      assert.equal(ui.get("catalog-file").textContent, supported ? `${dir}/skills/${guide}/SKILL.md` : "");
      const install = `${base} --project --skill ${guide} --agent ${agent} --copy --no-telemetry`;
      assert.equal(ui.get("add").textContent, supported ? install : "");
      if (supported) {
        await ui.copyButton("add").onclick();
        assert.equal(copied.at(-1), install);
      }
    }
  }
  assert.equal(copied.length, 2 * guideRows.filter(([, , repo]) => repo === examplesRepo).length);
});
