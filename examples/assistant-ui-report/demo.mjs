// One synthetic shop, no listener. Never expose this lookup as a public route.
import { execFileSync } from "node:child_process";
import { hash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createJobHandler } from "./forecast-worker/first-job/route.mjs";
import { question, ReportThread, useReportRuntime } from "./report-runtime.mjs";

const mode = process.argv[2];
if (!["send", "check", "stage", "compare"].includes(mode)) throw new Error("Choose send, check, stage or compare.");
const key = "restock-1";
const input = readFileSync(new URL("./forecast-worker/sample.json", import.meta.url));
if (!input.equals(Buffer.from('{ "seed": 2026, "stock": 350, "trials": 10000 }\n'))) {
  throw new Error("Restore the original sample.json before using this report.");
}

const handle = createJobHandler({
  lookup(_request, action) {
    if (action === "save" && mode !== "send") return null;
    return { key, input };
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

// Only the calculation goes in the review folder. Keep the thread and queue here.
if (mode === "stage" || mode === "compare") {
  const cwd = new URL("./forecast-worker/", import.meta.url);
  const cli = fileURLToPath(import.meta.resolve("@primitivesystemsdev/first-worker/examples/first-worker.mjs"));
  function run(...args) {
    try {
      return execFileSync(process.execPath, args, { cwd, input, env: {}, timeout: 40_000 });
    } catch {
      console.error("Stop. Check restock-1 with node demo.mjs check and keep the original review folder.");
      process.exit(1);
    }
  }
  if (mode === "stage") {
    process.stdout.write(run(cli, "--stage-job", key, "measure", "review"));
  } else {
    // The thread shows only stockouts. Bind the full saved answer to this comparison.
    const saved = run("first-job/worker.mjs", "result-checked", key);
    const proof = JSON.parse(readFileSync(new URL("review/comparison.json", cwd), "utf8"));
    if (proof.name !== "measure" || saved.at(-1) !== 10 ||
        hash("sha256", saved.subarray(0, -1)) !== proof.resultSha256 ||
        hash("sha256", readFileSync(new URL("forecast.ts", cwd))) !== proof.sourceSha256) {
      throw new Error("Check the original forecast and review folder. No comparison ran.");
    }
    const match = JSON.parse(run(cli, "--compare-job", "review"));
    console.log(JSON.stringify({ ...match, localId: key, answer: JSON.parse(saved) }));
  }
} else if (mode === "send") {
  // Record the attempt before POST. A lost reply must never invite another save.
  try {
    writeFileSync(new URL("./forecast-worker/attempted", import.meta.url), key + "\n", { flag: "wx" });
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
