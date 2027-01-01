import { choose, clients, guides, revision } from "./commands.mjs";

const byId = id => document.getElementById(id);
// Published ZIPs and their digests. Update them together, separately from revision.
const examplesZip = {
  repo: "primitivesystemsdev/examples",
  commit: "463f024ddb6520c0d18bd9a12669a5294f955574",
  tag: "skills-v1.64.0",
  version: "1.64.0",
};
const nextZip = {
  repo: "primitivesystemsdev/nextjs-background-jobs",
  commit: "0b067c9b052f55c4236d2bec45bda9f758e9cc48",
  tag: "first-nextjs-export-0b067c9b",
  version: "0b067c9b",
};
const zips = new Map([
  ["first-node-csv-worker", { ...examplesZip, sha: "c846f40ccf510a0f6cee2a8122e4725d8c34a167ecf104803f0253d9e259213f",
    withRepoId: "5b733ba0cbc456d325b182db909fac8edbc0f3a1eb9af23da77c1c66986d74ff",
    pinned: "2977668e46ae3c783682099b59b43cff1a6526365718ccc6a7bb2ac71a46fcb8" }],
  ["first-postgres-worker", { ...examplesZip, sha: "38312002c78f5586b805b5aafeb8cd5a9955839980e505f913d2644381eb1715",
    withRepoId: "bd8457b05693b397886251e5169dbd5cbe78a538a56201d73b2325be5b45cb03",
    pinned: "964a567b7c824b1c2663df81d22f6caa9fe1ae64ff4bacbad46a2ca159b1000f" }],
  ["first-fastapi-worker", { ...examplesZip, sha: "7350b0a6f1e0cad04ae710b325641698c9b9da0c51ddcc6088351db3aa4d1b48",
    withRepoId: "7d352a28cfc16d4febd7acf25722efa1d085cb3dae22956790edef2636d2cb3b",
    pinned: "11906341fe2585c9ac7113bba8a54da9d44333cd0904547e199808154b6d22f4" }],
  ["first-django-worker", { ...examplesZip, sha: "f6fad8eea8f58bebc3e103b1690cae6673ccdfb99cd7f476cb00e97248f03ace",
    withRepoId: "303000cc5515ad9fb575bb5028f84d7ec3265db74db4735af852e09cb49d2a4c",
    pinned: "8b8de716185478383d4c7c26033e2a45c8f0aae0081db12088b25ba55d2e22a5" }],
  ["first-pydantic-ai-worker", { ...examplesZip, sha: "74617b8b61446c8b62a2ffd8af1f7131ada36c39670df08f3ab04fb86c54ce9c",
    withRepoId: "04d955c5ae36be7e48f8949f31e0d678bd974399831e4dd626377ad9d9c574f6",
    pinned: "70fa31c0bd814ac7dedffa6ff90772543e04e00133bf7c6059193628c470addb" }],
  ["approved-job-receipt", { ...examplesZip, sha: "313ea78057af65ef66a05bdb2f7ad6fa97650969f6fab1791b851ab3d29ab98d",
    withRepoId: "0d459be92ccde089a153af1f4f736a3c87020fcd510add5f30ab37c379cef77d",
    pinned: "aa7428fb8cdcaf8e60f1e854b61f0d9132c9c1dfd96594680eb2a2f0eb7a1ea1",
    acceptance: "2b7499fda8951b28d74eba509292b28dd3c31edde8f1ba5e03a0323f1be2edfa" }],
  ["first-python-worker", { ...examplesZip, sha: "823a5821b93f121de6383ef87492043e4e8ae2c126f031c56acd712886446e7c",
    withRepoId: "33774578026d07b95e715598f1b88c2c771e19ba882efaed054da19d8f6176f0",
    pinned: "88ea278646611f98228359364b1fcd428cc3826b617c7b86c636be49315a8859" }],
  ["first-typescript-worker", { ...examplesZip, sha: "63610276f225fe0edadd187d710eb219db540f8382dbaa42fa316f219f0bccb8",
    withRepoId: "402328537b694bc1f5321c503f366c80abf0cdd3ae8394e861889bbdd8d8e638",
    pinned: "fd149d77b6d99866d2b2ebbe511d23bd0b02a5686c80923747619a669b20a855" }],
  ["first-nextjs-export", { ...nextZip, sha: "3993733fb3e73dcc691197bb28ae6b8c6bcc4a41883d819b0d176d29f6d222ae" }],
]);
const examples = {
  "first-node-csv-worker": {
    summary: "Try one invoice in VS Code. If you may have saved it already, reopen the original folder and confirm the request before doing anything else. Lost a CSV reply? Open “Check the monthly CSV” in the guide and check the original folder before starting work. If your app is serverless, choose “Ask about a serverless app” below the sample question.",
    question: "How can I try my first invoice worker in a new VS Code folder? I want to save once, close the editor and get the total after reopening. Show me the steps before changing files or running commands.",
    text: "Try an invoice in VS Code",
    link: "https://github.com/primitivesystemsdev/examples/blob/" + revision + "/skills/first-node-csv-worker/SKILL.md#run-a-first-typescript-worker-in-vs-code",
    ask: "Ask about a VS Code invoice",
    topic: "VS Code",
    other: {
      question: "I need a result after closing this tab. How can our serverless Node.js app start a forecast when I approve it and show me that job’s result later? Approving twice must not start a second job. Check our current setup and show me a plan before changing anything.",
      text: "Try the App Router recipe in an SDK checkout",
      link: "https://github.com/primitivesystemsdev/typescript-sdk/blob/7e56a8b20ae819c300c5425b9a6d51eed4f985be/examples/forecast/next.md",
      ask: "Ask about a serverless app",
      topic: "serverless",
    },
  },
  "first-postgres-worker": {
    summary: "For a new Next.js or TanStack Start route, open “Add worker files” below. Use your own TypeScript query or read live orders when the report runs. To keep amounts as they were at request time, save a snapshot. Your app and a separate worker can use PostgreSQL without sharing a disk. A 15-minute report needs a separate queue and a frozen month.",
    question: "Our Next.js report takes 15 minutes. We use PostgreSQL and customers can still get refunds. What needs to change first? How can we save the approval with the job, then check a lost reply without saving twice? Show me the plan before running SQL or changing files.",
    text: "Review the PostgreSQL report guide",
    link: "https://github.com/primitivesystemsdev/examples/blob/" + revision + "/skills/first-postgres-worker/SKILL.md",
    ask: "Ask about a 15-minute report",
    topic: "closed month",
    other: {
      question: "My TanStack Start app lost the reply after I requested a report. Can you show me how to check the original account, ID and month without saving again? Use the existing app and database. Ask before reading anything. Don’t install files, submit a job or start a worker.",
      text: "Check a lost reply in the TanStack Start example",
      link: "https://github.com/primitivesystemsdev/examples/blob/87ce10ce4675ed6839a35be0d950fa152965374a/examples/tanstack-postgres/README.md#lose-the-reply-on-purpose",
      ask: "Check a lost reply",
      topic: "TanStack Start",
    },
  },
  "first-fastapi-worker": {
    summary: "For an offline estimate, open “How many workers do I need?” in the guide. To resume a daily CSV export, choose the PostgreSQL example under “Run the sample”. For an invoice match after a restart, save the approved amounts in PostgreSQL before 202. SQLite needs one machine with a persistent disk.",
    question: "My FastAPI route returns 202. If the app stops, can we afford to lose the BackgroundTasks callback? If we need a worker on another machine, how can we save approved invoice amounts in PostgreSQL and check a lost reply without submitting twice? Review our setup before making changes.",
    text: "Compare two FastAPI apps after a restart",
    link: "https://primitivesystemsdev.github.io/examples/fastapi/",
    ask: "Ask about a short callback",
    topic: "callback",
    other: {
      question: "I need a PDF showing the fewest invoices that add up to a payment, or that there is no match. How can our FastAPI app save the payment before returning 202, let a worker make the PDF and serve the same file after a restart? Check our current setup and show me a plan before changing anything.",
      text: "Read the invoice PDF restart test",
      link: "https://github.com/primitivesystemsdev/fastapi-background-worker/tree/8f8b6b38da1ecfeb0f85db525a946b983bfd946f/pdf_export",
      ask: "Ask about an invoice PDF",
      topic: "invoice PDF",
    },
  },
  "first-django-worker": {
    summary: "For an atomic invoice import, open “Import a CSV”. Lost a reply? Check the original ID before uploading again. For March, check the saved invoice request.",
    question: "My Django view calls enqueue() but still waits. Can you check the backend and when the work starts before we change the app?",
    text: "Follow a Django task through a commit",
    link: "https://github.com/primitivesystemsdev/examples/blob/" + revision + "/skills/first-django-worker/SKILL.md#if-the-view-still-waits",
    ask: "Ask why the view waits",
    topic: "Django backend",
    other: {
      question: "I lost the reply for owner 1’s march-close in the Django invoice demo. Show me how to read the original queue without submitting again. If it says READY, how do I check whether a worker is active and whether this copy supports --work-demo? Don’t run a worker or change anything.",
      text: "Read the original March request",
      link: "https://github.com/primitivesystemsdev/examples/blob/" + revision + "/skills/first-django-worker/SKILL.md#finish-one-saved-request",
      ask: "Check a lost reply",
      topic: "March recovery",
    },
  },
  "first-nextjs-export": {
    summary: "Use the original checkout and browser session for a missing CSV. Generate CSV starts a new request. Choose PostgreSQL for live orders in an existing app.",
    question: "I lost the reply to my Next.js CSV request. How can I check Recent exports for the original request ID? Keep the check read-only. What if I can’t find it?",
    text: "Check Recent exports in the original session",
    link: `https://github.com/${nextZip.repo}/blob/${nextZip.commit}/README.md#did-the-request-or-the-worker-time-out`,
    ask: "Check a lost reply",
    topic: "lost reply",
    other: {
      question: "How can I try the offline check in a fresh copy without installing Next.js? Show me how it verifies one 4,107-byte CSV across two deliveries and deletes its temporary database. Ask before downloading or running anything.",
      text: "Verify a temporary CSV with Node",
      link: `https://github.com/${nextZip.repo}/blob/${nextZip.commit}/README.md#offline-csv-check`,
      ask: "Try a temporary CSV",
      topic: "offline CSV",
    },
  },
  "first-pydantic-ai-worker": {
    summary: "Let a local worker finish an approved job after the chat closes. Read its saved status in a fresh chat, or resume a deferred call after approval without repeating a completed read.",
    question: "I approved a Pydantic AI tool call and closed the chat. How can a new chat check the saved job without running it again? Look at our current setup first.",
    text: "Review the Pydantic AI worker guide",
    link: "https://github.com/primitivesystemsdev/examples/blob/" + revision + "/skills/first-pydantic-ai-worker/SKILL.md",
  },
  "approved-job-receipt": {
    summary: "Already clicked? Skip setup and check the original request. For a new trial, Vercel AI SDK Chat asks you to approve an inventory forecast. A local Node.js worker saves the result in SQLite. No API key needed.",
    question: "How can I try a local inventory forecast in AI SDK Chat and read the result after closing the tab? Ask before downloading files or running anything. Show me the input and stop for my decision.",
    text: "Run one local forecast",
    link: "https://github.com/primitivesystemsdev/examples/blob/" + revision + "/skills/approved-job-receipt/SKILL.md#run-one-local-forecast",
    ask: "Ask about a local forecast",
    topic: "local forecast",
    other: {
      question: "I clicked Approve in AI SDK Chat and lost the reply. How can I check the original request as its owner? Ask first and keep the checks read-only. Match the saved message ID and input. For a paid job, check the attempt and run ID too. Report any unknown outcome. Don’t run setup, resubmit or start a worker.",
      text: "Check the original chat action",
      link: "https://github.com/primitivesystemsdev/examples/blob/" + revision + "/skills/approved-job-receipt/SKILL.md#connect-an-existing-app",
      ask: "Check a lost reply",
      topic: "lost reply",
    },
  },
  "first-python-worker": {
    summary: "Lost the reply? Check the original trial before setup. For an app job, use its original queue. For a fresh trial of a standalone Python calculate(batch), compare one synthetic result with an answer you worked out by hand.",
    question: "My terminal closed during a Python trial. I have the original module, JSON case and trial folder. Show me how to check trial.json without importing my module. Ask before reading files. If the result is uncertain, keep the folder and stop. Don’t rerun the trial.",
    text: "Check a saved Python trial",
    link: "https://github.com/primitivesystemsdev/examples/blob/" + revision + "/skills/first-python-worker/SKILL.md#already-tried",
    ask: "Check a saved trial",
    topic: "saved Python trial",
    other: {
      question: "I have a standalone Python calculate(batch) and a known answer for one synthetic input. If I might have tried this already, show me the read-only check and stop. For a new trial, help me review the imports and compare the result locally before choosing a worker. Ask before downloads, installs, file reads or execution.",
      text: "Prepare one local calculation",
      link: "https://github.com/primitivesystemsdev/examples/blob/" + revision + "/skills/first-python-worker/SKILL.md#before-a-fresh-trial",
      ask: "Try a new calculation",
      topic: "new Python calculation",
    },
  },
  "first-typescript-worker": {
    summary: "May have saved this job already? Check that exact project first and skip setup if you’re unsure. This guide is for a slow, pure TypeScript function in an app with no queue. The example uses First Worker 0.84.0 from npm, report-1 and worker-sample.json, then compares the result with an answer you work out by hand. Choose Node.js for CSV exports or PostgreSQL for live SQL.",
    question: "My app has no queue and a slow, pure TypeScript function, exported by name from a .mts file. I trust the app and have a private persistent disk. If I may have saved this job already, check that exact project first and stop before setup if you’re unsure. If it’s new, review the function with small synthetic JSON and no live data. Timing is optional. Then help me decide whether to keep it inline, use a thread or run a separate worker. Ask before running code, installing, setting up or starting a worker. Keep everything local.",
    text: "Review the TypeScript function guide",
    link: "https://github.com/primitivesystemsdev/examples/blob/" + revision + "/skills/first-typescript-worker/SKILL.md",
    ask: "Ask about a slow function",
    topic: "slow function",
    other: {
      question: "I may have saved report-1 and lost the reply. How can I check the exact project I used without saving again? Keep the check read-only and compare the input with worker-sample.json. If you can’t tell whether it saved, stop there. Don’t run setup, resubmit or start a worker.",
      text: "Read the guide before checking the original project",
      link: "https://github.com/primitivesystemsdev/examples/blob/" + revision + "/skills/first-typescript-worker/SKILL.md",
      ask: "Check a lost save",
      topic: "lost save",
    },
  },
};

byId("nextjs").textContent = "gh first-worker postgres --nextjs";
byId("tanstack").textContent = "gh first-worker postgres --tanstack";
const agent = byId("agent");
for (const client of clients) agent.add(new Option(client.label, client.id));

let lastCopy = 0;
function resetCopy() {
  for (const button of document.querySelectorAll("[data-copy]")) button.textContent = button.dataset.copy === "prompt" ? "Copy question" : "Copy";
  byId("status").textContent = "";
  return ++lastCopy;
}
const zipPick = byId("zip-pick");
const zipStatus = byId("zip-status");
let activeZip;
let lastCheck = 0;
function resetCheck() {
  zipPick.value = "";
  zipStatus.textContent = "";
  lastCheck++;
}
function exampleFor(guide) {
  const example = examples[guide];
  if (guide !== "first-node-csv-worker") return example;
  if (agent.value === "windsurf") return {
    ...example,
    summary: "Try an invoice in a terminal. If you might have saved it already, confirm the request in the original folder before doing anything else.",
    question: "How can I save a sample invoice once, close the terminal and check the total in a new session? What should I check if I missed the save reply? Show me the steps before downloading, running commands or editing files.",
    text: "Try the invoice in a terminal",
    link: "https://github.com/primitivesystemsdev/examples/blob/" + revision + "/skills/first-node-csv-worker/SKILL.md#start-with-an-editable-typescript-example",
    ask: "Ask about a terminal invoice",
    topic: "terminal invoice",
  };
  if (agent.value !== "zed") return example;
  return {
    ...example,
    summary: "Try an invoice in Zed. Use the guide installed here and skip the older ZIP in the task instructions. Keep the worker in the app. If you might have saved the invoice, keep the original folder and check the request first.",
    question: "I open the whole repo in Zed. How can I save an invoice once in apps/web, close the editor and check it later without touching apps/docs? Show me the steps before running commands or changing files.",
    text: "Check the active invoice in Zed",
    link: "https://github.com/primitivesystemsdev/examples/blob/" + revision + "/examples/own-function/zed/README.md",
    ask: "Ask about a Zed invoice",
    topic: "Zed",
  };
}

let shownGuide;
let askOther = false;
function showQuestion(example) {
  const { question, text, link } = askOther ? example.other : example;
  // Slash commands must also work when the user copies them by hand.
  const prefix = ["kimi", "pi"].includes(agent.value) ? "/skill:"
    : ["claude-code", "github-copilot", "windsurf", "cline"].includes(agent.value) ? "/" : "";
  byId("prompt").textContent = prefix ? prefix + shownGuide + " " + question : "“" + question + "”";
  byId("example").href = link;
  byId("example").textContent = text;
  byId("other-question").textContent = (askOther ? example.ask : example.other?.ask) ?? "";
}
function render(event) {
  const guide = document.querySelector('input[name="guide"]:checked').value;
  const selected = choose(guide, agent.value);
  const example = exampleFor(guide);
  byId("claude-check").hidden = agent.value !== "claude-code";
  const cline = agent.value === "cline";
  byId("cline-check").hidden = !cline;
  byId("cline-command").textContent = cline ? "/" + guide : "";
  byId("zed-check").hidden = agent.value !== "zed";
  byId("kimi-check").hidden = agent.value !== "kimi";
  byId("pi-check").hidden = agent.value !== "pi";
  resetCopy();
  resetCheck();
  byId("source").href = selected.source;
  const [, owner, name, , commit] = new URL(selected.source).pathname.split("/");
  byId("repository").textContent = owner + "/" + name;
  byId("commit").textContent = commit;
  // Keep the URL shareable without storing the choice or adding a history entry per click.
  const fragment = "#" + guide + "/" + agent.value;
  if (event?.type === "change" && location.protocol === "https:" && location.hash !== fragment) {
    try { history.replaceState(null, "", fragment); } catch { /* a sandbox may block changes */ }
  }
  byId("shared").hidden = !selected.file.startsWith(".agents/");
  const copilot = agent.value === "github-copilot";
  byId("copilot-check").hidden = !copilot;
  // Rooted pathspecs also work from a nested app. Include ignored local copies.
  const paths = [".github", ".agents", ".claude"].map(dir => `":/${dir}/skills/${guide}"`);
  byId("copilot-files").textContent = copilot ? "git ls-files --full-name --cached --others -- " + paths.join(" ") : "";
  byId("copilot-get").textContent = copilot ? "/skills get " + guide : "";
  byId("name").textContent = guide;
  byId("django-demo").hidden = guide !== "first-django-worker";
  byId("postgres-setup").hidden = guide !== "first-postgres-worker";
  byId("summary").textContent = example.summary;
  byId("own-report").hidden = guide !== "first-node-csv-worker";
  byId("browser-demo").hidden = guide !== "first-node-csv-worker" && guide !== "first-nextjs-export";
  const fastapi = guide === "first-fastapi-worker";
  byId("fastapi-demo").hidden = !fastapi;
  // Only show the switch for guides with a second question.
  byId("fastapi-question").hidden = false;
  byId("other-question").hidden = !example.other;
  const approval = guide === "approved-job-receipt";
  byId("approval-files").hidden = !approval;
  byId("zip-checks-note").hidden = !approval;
  // Keep the chosen question across agents. Start with the first one after another stack.
  if (guide !== shownGuide) askOther = false;
  shownGuide = guide;
  for (const id of ["preview", "install", "list", "file"]) byId(id).textContent = selected[id];
  const published = zips.get(guide);
  const zip = published?.commit === commit && published.repo === owner + "/" + name ? published : undefined;
  // The public catalog covers the eight guides from this repo. Next.js ships separately.
  const direct = zip?.repo === examplesZip.repo && ["codex", "claude-code"].includes(agent.value);
  const command = "npx --workspaces=false --ignore-scripts skills@1.12.2 add https://primitivesystemsdev.github.io/examples/skills/";
  byId("catalog").hidden = !direct;
  byId("catalog-file").textContent = direct ? selected.file : "";
  byId("browse").textContent = direct ? command + " --list --no-telemetry" : "";
  byId("add").textContent = direct ? command + " --project --skill " + guide + " --agent " + agent.value + " --copy --no-telemetry" : "";
  // GitHub CLI writes installation metadata. A ZIP or raw guide has different bytes.
  function verifyCommand(digest) {
    if (!digest) return "";
    const files = [digest, selected.file];
    if (zip.acceptance) files.push(zip.acceptance, selected.file.replace("SKILL.md", "references/acceptance.md"));
    return "printf '%s  %s\\n' " + files.join(" ") + " | shasum -a 256 -c -";
  }
  byId("check-pin").hidden = !zip?.pinned;
  byId("verify").textContent = verifyCommand(zip?.pinned);
  byId("verify-current").textContent = verifyCommand(zip?.withRepoId);
  activeZip = zip;
  const zipLink = byId("zip-url");
  const devin = agent.value === "windsurf";
  // Open the download on Devin and close it when leaving that editor.
  if (devin || byId("devin-check").hidden === false) byId("zip").open = devin && !!zip;
  byId("devin-check").hidden = !devin;
  byId("devin-legacy").hidden = !devin || !zip;
  byId("zip").hidden = !zip;
  const filename = zip ? guide + "-" + zip.version + ".zip" : "";
  if (zip) zipLink.href = "https://github.com/" + zip.repo + "/releases/download/" + zip.tag + "/" + filename;
  else zipLink.removeAttribute("href");
  zipLink.textContent = filename;
  byId("zip-sha").textContent = zip?.sha ?? "";
  byId("zip-file").textContent = zip ? selected.file : "";
  byId("zip-checks").textContent = zip && approval ? selected.file.replace("SKILL.md", "references/acceptance.md") : "";
  byId("zip-check").textContent = zip ? "printf '%s  %s\\n' " + zip.sha + " " + filename + " | shasum -a 256 -c -" : "";
  byId("ask").textContent = agent.selectedOptions[0].text;
  showQuestion(example);
}

function fromLink() {
  const [guide, id] = location.hash.slice(1).split("/");
  const client = id === "devin" ? "windsurf" : id;
  const known = guides.some(g => g.id === guide);
  agent.value = known && clients.some(c => c.id === client) ? client : clients[0].id;
  for (const input of document.querySelectorAll('input[name="guide"]')) {
    input.checked = input.value === (known ? guide : guides[0].id);
  }
  render();
}
for (const { id, label } of guides) {
  const choice = document.createElement("label");
  const input = document.createElement("input");
  input.type = "radio";
  input.name = "guide";
  input.value = id;
  input.addEventListener("change", render);
  choice.append(input, label);
  byId("framework").append(choice);
}
agent.addEventListener("change", render);
for (const button of document.querySelectorAll("[data-copy]")) {
  const id = button.dataset.copy;
  const isQuestion = id === "prompt";
  const label = isQuestion ? "question" : (button.dataset.label || id) + " command";
  button.addEventListener("click", async () => {
    const code = byId(id);
    const request = resetCopy();
    try {
      // Leave the display quotes out of the copied question.
      const value = code.textContent;
      await navigator.clipboard.writeText(isQuestion && value.startsWith("“") ? value.slice(1, -1) : value);
      if (request !== lastCopy) return;
      button.textContent = "Copied";
      byId("status").textContent = "Copied the " + label + ".";
    } catch {
      if (request !== lastCopy) return;
      button.textContent = "Copy manually";
      const selection = window.getSelection();
      selection?.selectAllChildren(code);
      byId("status").textContent = "Clipboard access is unavailable. Copy the " + label + " manually.";
    }
  });
}
byId("other-question").addEventListener("click", () => {
  const example = exampleFor(shownGuide);
  if (!example.other) return;
  resetCopy();
  askOther = !askOther;
  showQuestion(example);
  byId("status").textContent = "Showing the " + (askOther ? example.other : example).topic + " question.";
});
// Clear before the picker opens so choosing the same file again still fires change.
zipPick.addEventListener("click", resetCheck);
zipPick.addEventListener("change", async () => {
  const request = ++lastCheck;
  const file = zipPick.files?.[0];
  zipStatus.textContent = "";
  if (!file || !activeZip) return;
  // Published guide ZIPs are under 64 KiB. Check the size before reading.
  if (file.size >= 64 * 1024) {
    zipStatus.textContent = "This file is too large to be the guide ZIP. Choose the ZIP linked above.";
    return;
  }
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    zipStatus.textContent = "This browser can’t check SHA-256 here. Use the terminal check below.";
    return;
  }
  try {
    const bytes = await file.arrayBuffer();
    if (request !== lastCheck) return;
    const digest = await subtle.digest("SHA-256", bytes);
    if (request !== lastCheck) return;
    const sha = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
    zipStatus.textContent = sha === activeZip.sha
      ? "The SHA-256 matches. Review the files before copying the guide."
      : "The SHA-256 doesn’t match. Don’t open this file. Choose the ZIP linked above or download it again.";
  } catch {
    if (request !== lastCheck) return;
    zipStatus.textContent = "This file couldn’t be checked. Download the ZIP again or use the terminal check below.";
  }
});
window.addEventListener("hashchange", fromLink);
fromLink();
byId("setup").hidden = false;
byId("alternatives").hidden = true;
