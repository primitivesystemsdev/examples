import { lstatSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { workerState } from "./files/invoice.server.js";

const pageFiles = ["+page.svelte", "+page.server.js"];

export default {
  id: "first-worker",
  name: "First local worker",
  shortDescription: "Save a local SvelteKit report and read it after a worker restart.",
  options: {
    page: {
      question: "Which local worker page do you want?",
      type: "select",
      default: "invoice",
      options: [
        { value: "invoice", label: "Invoice demo", hint: "/first-worker" },
        { value: "report", label: "My own report", hint: "/my-report with optional CSV download" }
      ]
    }
  },
  setup({ cwd, isKit, directory, dependencyVersion, unsupported }) {
    if (!isKit || !dependencyVersion("@sveltejs/kit")?.startsWith("3.") ||
        resolve(cwd, directory.kitRoutes) !== resolve(cwd, "src/routes")) {
      unsupported("Use a fresh SvelteKit 3 app with src/routes.");
    }
  },
  run({ cwd, cancel, dependencyVersion, sv, options = {} }) {
    const page = options.page ?? "invoice";
    if (page !== "invoice" && page !== "report") return cancel("Choose invoice or report.");
    const report = page === "report";
    const route = report ? "src/routes/my-report" : "src/routes/first-worker";
    const stat = file => lstatSync(resolve(cwd, file), { throwIfNoEntry: false });
    if (!stat("src")?.isDirectory() || !stat("src/routes")?.isDirectory() || stat(route)) {
      return cancel(`Keep your existing files. This needs an unused ${route}.`);
    }
    if (report && stat("../my-report")) {
      return cancel("Keep the existing ../my-report. Choose a private directory with room for both folders.");
    }
    if (!report && workerState(cwd) === "incompatible") {
      return cancel("Keep the existing invoice-worker. Try a fresh app in its own private folder.");
    }
    if (!dependencyVersion("@types/node")) sv.devDependency("@types/node", "^24.0.0");
    const folder = report ? "my-report" : "files";
    for (const name of report ? pageFiles : [...pageFiles, "invoice.server.js"]) {
      const text = readFileSync(new URL(`./${folder}/${name}`, import.meta.url), "utf8");
      sv.file(`${route}/${name}`, current => current ? false : text);
    }
  },
  nextSteps: ({ options } = {}) => options?.page === "report" ? [
    "Review src/routes/my-report. No worker or request has been created.",
    "Skip the guide's route creation and page copy. Create only ../my-report in a private folder.",
    "Put report.ts and sample.json there, then follow the worker setup before opening /my-report.",
    "https://github.com/primitivesystemsdev/examples/blob/main/examples/own-function/sv/README.md#use-your-own-report"
  ] : [
    "Use Node 24.24+ on 24.x. Start the dev app on localhost and open /first-worker.",
    "Follow the setup on that page, review the sample and save one request.",
    "From the app directory run node ../invoice-worker/first-job/worker.mjs work-next --id svelte-demo-1",
    "Reopen /first-worker and check the result."
  ]
};
