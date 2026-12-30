import { choose, clients, guides, revision } from "./commands.mjs";

const byId = id => document.getElementById(id);
// Published ZIPs and their digests. Update them together, separately from revision.
const examplesZip = {
  repo: "primitivesystemsdev/examples",
  commit: "47d9889ee033aaef69d38627491bc24dd8dd6709",
  tag: "skills-v1.57.0",
  version: "1.57.0",
};
const nextZip = {
  repo: "primitivesystemsdev/nextjs-background-jobs",
  commit: "0b067c9b052f55c4236d2bec45bda9f758e9cc48",
  tag: "first-nextjs-export-0b067c9b",
  version: "0b067c9b",
};
const zips = new Map([
  ["first-node-csv-worker", { ...examplesZip, sha: "9d05d66664b51f5893ad8d8785d641206ecb61de3a45123ca1241b86c6cd1259",
    withRepoId: "263ebf6b546aacca807649492f3ee90f91c54eb33725f73c55b2c40b36cc6283",
    pinned: "343a17d30122e907392ff1478f7ed3048657dcdf1b76b1b8d758eb64113fac47" }],
  ["first-postgres-worker", { ...examplesZip, sha: "31626bd62f69e439535911d370cda448c86b1e72a15acc54244574ff0aadce9d",
    withRepoId: "6ae71c8a52b523de68509a25c1320d1bbf1687efe4bc74cb089a8344784b736c",
    pinned: "a75cbda268bf95eb35cd5483288d4ac77a0a4bf055a1315dd1e14c8edec772f2" }],
  ["first-fastapi-worker", { ...examplesZip, sha: "defa3352cbc8cfb712f5f5c716df617aa85ad562000346e22f237778b3e9a5a6",
    withRepoId: "48f97c5e003cb16d075a224bc95fc6acb68581a982247056c632b0e588e2feb1",
    pinned: "4f0125878a4f410bd8805a80446034b17b665405d49c164643db97b36d0971a3" }],
  ["first-django-worker", { ...examplesZip, sha: "f6fad8eea8f58bebc3e103b1690cae6673ccdfb99cd7f476cb00e97248f03ace",
    withRepoId: "a5e13c22ba50057c6e180235f6e05ebe8b4718de77b1d3602f029ce6051b34e1",
    pinned: "40daa3a1192a486636f51ee2d113586571f4bbaa06e1a7c93e0bccf21e174e45" }],
  ["first-pydantic-ai-worker", { ...examplesZip, sha: "74617b8b61446c8b62a2ffd8af1f7131ada36c39670df08f3ab04fb86c54ce9c",
    withRepoId: "9e9948abe27d6b2bd4ef64a8d05773bdc2ca0198c2880853336c5d2bf8d79ed5",
    pinned: "5f4f60391f4c9db9b4324f502041de3b8a5ceec375f17ef2fbb153465e9d9e3c" }],
  ["approved-job-receipt", { ...examplesZip, sha: "18f82a9c5a01d51cb0b30d2f4d18245637836f7e6271debe63598438077c005b",
    withRepoId: "81c250a1b45bfc0622588d572a34029fafef8300341839ef41b02e81480839bc",
    pinned: "97027974f70b80d8bb31d6720a086a9c89a94608b7cb8a22457d48def4d6de2d",
    acceptance: "fff8fffa1702231fd5d9ffc2dc22c515842e8d30a9cdcf932db87665ba88dfba" }],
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
    summary: "To resume a daily CSV export, choose the PostgreSQL example under “Run the sample”. For an invoice match after a restart, save the approved amounts in PostgreSQL before 202. SQLite needs one machine with a persistent disk.",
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
  byId("prompt").textContent = agent.value === "github-copilot" || agent.value === "windsurf"
    ? "/" + shownGuide + " " + question
    : "“" + question + "”";
  byId("example").href = link;
  byId("example").textContent = text;
  byId("other-question").textContent = (askOther ? example.ask : example.other?.ask) ?? "";
}
function render(event) {
  const guide = document.querySelector('input[name="guide"]:checked').value;
  const selected = choose(guide, agent.value);
  const example = exampleFor(guide);
  byId("zed-check").hidden = agent.value !== "zed";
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
  byId("fastapi-question").hidden = !example.other;
  const approval = guide === "approved-job-receipt";
  byId("approval-files").hidden = !approval;
  byId("zip-checks-note").hidden = !approval;
  // Keep the chosen question across agents. Start with the first one after another stack.
  if (guide !== shownGuide) askOther = false;
  shownGuide = guide;
  for (const id of ["preview", "install", "list", "file"]) byId(id).textContent = selected[id];
  const published = zips.get(guide);
  const zip = published?.commit === commit && published.repo === owner + "/" + name ? published : undefined;
  // The public catalog covers the six guides from this repo. Next.js ships separately.
  const direct = zip?.repo === examplesZip.repo && ["codex", "claude-code"].includes(agent.value);
  const command = "npx --workspaces=false --ignore-scripts skills@1.12.2 add https://primitivesystemsdev.github.io/examples/skills/";
  byId("catalog").hidden = !direct;
  byId("catalog-file").textContent = direct ? selected.file : "";
  byId("browse").textContent = direct ? command + " --list" : "";
  byId("add").textContent = direct ? command + " --skill " + guide + " --agent " + agent.value + " --copy" : "";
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
  resetCopy();
  askOther = !askOther;
  const example = exampleFor(shownGuide);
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
