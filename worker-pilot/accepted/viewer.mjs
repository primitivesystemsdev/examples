import { timeline } from "./timing.mjs";

const get = id => document.getElementById(id);
const finish = get("finish");
const reopen = get("reopen");
const drop = get("drop");
const presets = [
  [get("lost"), 7, 1, true],
  [get("slow"), 23, 2, false],
  [get("late"), 7, 12, true],
];

function eventRow({ atMs, code, method, received }) {
  const text = !received ? "Reply lost" : code === 200 ? "200 · Done" : "202 · Pending";
  const row = document.createElement("tr");
  for (const value of [atMs / 1000 + " s", method, text]) {
    const cell = document.createElement("td");
    cell.textContent = value;
    row.append(cell);
  }
  if (!received) row.lastElementChild.className = "dropped";
  else if (code === 200) row.lastElementChild.className = "finished";
  return row;
}

function showManualCheck(result) {
  const actions = get("manualAction");
  actions.replaceChildren();
  actions.hidden = result.clientOutcome !== "pending";
  if (actions.hidden) return;

  // Only this simulation knows when the worker finishes.
  const atMs = result.serverFinishedAtMs;
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Simulate one manual GET at " + atMs / 1000 + " s";
  button.addEventListener("click", () => {
    // Keep keyboard focus, but ignore repeat activations and clicks from a previous trace.
    if (button !== actions.lastElementChild || button.getAttribute("aria-disabled") === "true") return;
    button.setAttribute("aria-disabled", "true");
    button.textContent = "Manual GET simulated at " + atMs / 1000 + " s";
    get("trace").append(eventRow({ atMs, method: "GET", code: 200, received: true }));
    get("answer").textContent = "Result received at " + atMs / 1000 + " s";
    get("detail").textContent = "The manual GET for " + get("resource").textContent +
      " returned 200. The client sent only one POST.";
  });
  actions.append(button);
}

function render() {
  const ready = Number(finish.value);
  const check = Number(reopen.value);
  get("finishLabel").textContent = ready + " s";
  get("reopenLabel").textContent = check + " s";
  finish.setAttribute("aria-valuetext", ready === 1 ? "1 second" : ready + " seconds");
  reopen.setAttribute("aria-valuetext", check === 1 ? "1 second" : check + " seconds");
  for (const [button, end, start, lost] of presets) {
    button.setAttribute("aria-pressed", String(ready === end && check === start && drop.checked === lost));
  }

  const result = timeline({ finishMs: ready * 1000, reopenMs: check * 1000, lostReply: drop.checked });
  get("trace").replaceChildren(...result.events.map(eventRow));
  showManualCheck(result);
  const reads = result.events.length - 1;
  const seen = result.resultSeenAtMs;
  if (seen === null) {
    get("answer").textContent = "Still pending at " + result.lastCheckMs / 1000 + " s";
    get("detail").textContent = "Polling stopped after five checks. Try a manual GET when the simulated worker " +
      "finishes at " + ready + " s.";
  } else {
    get("answer").textContent = "Result received at " + seen / 1000 + " s";
    const delay = seen / 1000 - ready;
    const timing = delay === 0 ? "The result was ready at this exact check." :
      "The result was ready " + delay + " s earlier.";
    get("detail").textContent = (reads === 1 ? "One GET was enough. " : reads + " GETs. ") + timing;
  }
}

for (const [button, end, start, lost] of presets) {
  button.addEventListener("click", () => {
    finish.value = String(end);
    reopen.value = String(start);
    drop.checked = lost;
    render();
  });
}
for (const control of [finish, reopen, drop]) control.addEventListener("input", render);
render();
get("demo").hidden = false;
