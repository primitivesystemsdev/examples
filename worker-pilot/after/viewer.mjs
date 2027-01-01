import { replay } from "./replay.mjs";

const byId = id => document.getElementById(id);
const stages = [...document.querySelectorAll('input[name="stage"]')];
const accounts = [...document.querySelectorAll('input[name="account"]')];
const selected = radios => radios.find(radio => radio.checked).value;
const labels = {
  ran: "Callback ran",
  lost: "Callback lost",
  ready: "Report ready",
  hidden: "Report hidden (404)",
};

function update() {
  const result = replay(selected(stages), selected(accounts));
  for (const path of ["callback", "worker"]) {
    const { steps, status } = result[path];
    steps.forEach((step, index) => {
      byId(`${path}-${index}`).textContent = step;
    });
    const cell = byId(`${path}-status`);
    cell.dataset.status = status;
    cell.textContent = labels[status];
  }
  byId("receipt").textContent = result.receipt;
  byId("summary").textContent = `${labels[result.callback.status]}. ${labels[result.worker.status]}.`;
  byId("next").textContent = result.next;
}

for (const radio of [...stages, ...accounts]) radio.addEventListener("change", update);
update();
byId("scenario").hidden = true;
byId("controls").hidden = false;
