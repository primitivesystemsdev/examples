import { choose, clients, guides, revision } from "./commands.mjs";

const byId = id => document.getElementById(id);
// Published ZIPs and their digests. Update them together, separately from revision.
const examplesZip = {
  repo: "primitivesystemsdev/examples",
  commit: "4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd",
  tag: "skills-v1.45.0",
  version: "1.45.0",
};
const nextZip = {
  repo: "primitivesystemsdev/nextjs-background-jobs",
  commit: "0b067c9b052f55c4236d2bec45bda9f758e9cc48",
  tag: "first-nextjs-export-0b067c9b",
  version: "0b067c9b",
};
const zips = new Map([
  ["first-node-csv-worker", { ...examplesZip, sha: "981fec86b9150d0b8b5a8b2436f25caa48e62e957202d41f0f8252073843acdf",
    pinned: "fd2eeaca4afa958ac66b0ec460c6937e031bbe0756163536d8f3e61880b6dda5" }],
  ["first-postgres-worker", { ...examplesZip, sha: "27e25861101de297c1d0e7c507767b2c4a27c61ce9f9210625ae088b32587091",
    pinned: "64ca765fc255627f0f710c5d8acddb05ecb55ae17f7a01a68f1dc6815a26e5a2" }],
  ["first-fastapi-worker", { ...examplesZip, sha: "8b1d6afe0b9a7be76fc8cf7310578fe5c6cd62caeba5aa03884fc4a283c2e58e",
    pinned: "76ccee34aa28d8eb6b02c9fa59dd242acb7283c0b280c0cf79dcbbbb961ab57f" }],
  ["first-django-worker", { ...examplesZip, sha: "69f17d64e4745764ffa7e5818caa793caaffdcd57219a6df22e14f69d4fb435e",
    pinned: "f5c3f942973b68ff9a127a770bda5370e814c424fc05d4fe27bcab978b9f9375" }],
  ["first-pydantic-ai-worker", { ...examplesZip, sha: "74617b8b61446c8b62a2ffd8af1f7131ada36c39670df08f3ab04fb86c54ce9c",
    pinned: "1decce4f51e20d0982e57e19f3fffe0d98d316dd2857afc619e680a9f888ee9a" }],
  ["approved-job-receipt", { ...examplesZip, sha: "35d39a0e574239c05e914faa0e166b5779685cde42bfc29cd31807a397e54f1f",
    pinned: "5df0cbd0e1ced3516a7e938332b1ff1abffaabf524a52483e9a915d45f5e3ce8",
    acceptance: "e72e196fd95e044e7b23ba1beeab1616c4c323d8e3abc0f790e2566898cc0b9a" }],
  ["first-nextjs-export", { ...nextZip, sha: "3993733fb3e73dcc691197bb28ae6b8c6bcc4a41883d819b0d176d29f6d222ae" }],
]);
const examples = {
  "first-node-csv-worker": {
    summary: "Try one invoice in VS Code. If you may have saved it already, reopen the original folder and confirm the request before doing anything else. For a restored CSV, check the saved fields before starting work. If your app is serverless, choose “Ask about a serverless app” below the sample question.",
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
    summary: "Decide whether a FastAPI callback is enough. For an invoice match after a restart, save the approved amounts in PostgreSQL before 202. SQLite needs one machine with a persistent disk.",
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
    summary: "Check whether enqueue() still does the work inside the view. Use the existing task backend where possible and test what happens after a commit.",
    question: "My Django view calls enqueue() but still waits. Can you check the backend and when the work starts before we change the app?",
    text: "Follow a Django task through a commit",
    link: "https://github.com/primitivesystemsdev/examples/blob/" + revision + "/skills/first-django-worker/SKILL.md#if-the-view-still-waits",
  },
  "first-nextjs-export": {
    summary: "Choose PostgreSQL above for live orders in an existing app. This standalone starter checks for a saved CSV after a lost HTTP reply. Its offline exercise leaves one 4,107-byte CSV.",
    question: "The HTTP reply was lost after I requested an export. How can I check for the CSV before trying again? Look at our current setup first.",
    text: "Run the starter's offline CSV check",
    link: "https://github.com/primitivesystemsdev/nextjs-background-jobs/blob/0b067c9b052f55c4236d2bec45bda9f758e9cc48/README.md#offline-csv-check",
  },
  "first-pydantic-ai-worker": {
    summary: "Let a local worker finish an approved job after the chat closes. Read its saved status in a fresh chat, or resume a deferred call after approval without repeating a completed read.",
    question: "I approved a Pydantic AI tool call and closed the chat. How can a new chat check the saved job without running it again? Look at our current setup first.",
    text: "Review the Pydantic AI worker guide",
    link: "https://github.com/primitivesystemsdev/examples/blob/" + revision + "/skills/first-pydantic-ai-worker/SKILL.md",
  },
  "approved-job-receipt": {
    summary: "Come back to a paid calculation you approved before the chat closed. Check the saved decision and attempt, then look up the original run. If the reply was lost, report the outcome as unknown and hold off on sending again.",
    question: "I said yes to a paid calculation in our Vercel AI SDK chat, then closed the tab before any reply came back. Can you check the saved approval, submission attempt and run ID to tell me whether the job started? Show me what you find and do not send a second paid job.",
    text: "See the lost reply demo steps",
    link: "https://github.com/primitivesystemsdev/examples/blob/" + revision + "/skills/approved-job-receipt/references/acceptance.md#optional-example-check",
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
  if (agent.value !== "zed" || guide !== "first-node-csv-worker") return example;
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
  // A Copilot slash command must also work when the user copies it by hand.
  byId("prompt").textContent = agent.value === "github-copilot"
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
  const files = zip?.pinned ? [zip.pinned, selected.file] : [];
  if (zip?.acceptance) files.push(zip.acceptance, selected.file.replace("SKILL.md", "references/acceptance.md"));
  byId("check-pin").hidden = !files.length;
  byId("verify").textContent = files.length ? "printf '%s  %s\\n' " + files.join(" ") + " | shasum -a 256 -c -" : "";
  activeZip = zip;
  const zipLink = byId("zip-url");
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
  const [guide, client] = location.hash.slice(1).split("/");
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
