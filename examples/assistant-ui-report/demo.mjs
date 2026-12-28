// One synthetic shop, no listener. Never expose this lookup as a public route.
import { readFileSync, writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createJobHandler } from "./forecast-worker/first-job/route.mjs";
import { question, ReportThread, useReportRuntime } from "./report-runtime.mjs";

const mode = process.argv[2];
if (mode !== "send" && mode !== "check") throw new Error("Choose send or check.");
const input = readFileSync(new URL("./forecast-worker/sample.json", import.meta.url));
if (!input.equals(Buffer.from('{ "seed": 2026, "stock": 350, "trials": 10000 }\n'))) {
  throw new Error("Restore the original sample.json before using this report.");
}

const handle = createJobHandler({
  lookup(_request, action) {
    if (action === "save" && mode !== "send") return null;
    return { key: "restock-1", input };
  },
  selectResult({ trials, stockouts }) {
    if (trials !== 10000 || !Number.isInteger(stockouts) || stockouts < 0 || stockouts > trials) {
      throw new Error("Unexpected forecast");
    }
    return { trials, stockouts };
  },
});

const request = method => handle(new Request("https://shop.invalid/report", { method }));

// Capture the same runtime a button would call, without opening a browser.
function freshThread(save) {
  let thread;
  function Probe() {
    thread = useReportRuntime(null, save).thread;
    return null;
  }
  renderToStaticMarkup(createElement(Probe));
  return thread;
}

if (mode === "send") {
  // Record the attempt before POST. A lost reply must never invite another save.
  try {
    writeFileSync(new URL("./forecast-worker/attempted", import.meta.url), "restock-1\n", { flag: "wx" });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    throw new Error("Already attempted. Use node demo.mjs check in the original folder.");
  }
  const sent = Promise.withResolvers();
  let posts = 0;
  const thread = freshThread(async () => {
    posts++;
    sent.resolve(request("POST"));
    await sent.promise;
  });
  thread.append(question);
  thread.append(question); // Simulate a double click.
  await sent.promise; // Deliberately discard the response before updating the store.
  console.log(JSON.stringify({ posts, reply: "discarded" }));
} else {
  const response = await request("GET");
  if (!response.ok) throw new Error("Could not confirm the original forecast. Stop here.");
  const report = await response.json();
  const html = renderToStaticMarkup(createElement(ReportThread, { report }));
  console.log(JSON.stringify({ status: report.status, html }));
}
