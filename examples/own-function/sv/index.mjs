import { lstatSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { workerState } from "./files/invoice.server.js";

const pageFiles = ["+page.svelte", "+page.server.js"];
const guide = "https://github.com/primitivesystemsdev/examples/blob/main/examples/own-function/sv/README.md";

export default {
  id: "first-worker",
  name: "First local worker",
  shortDescription: "Save a report or track a CSV import across local worker restarts in SvelteKit.",
  options: {
    page: {
      question: "Which local worker page do you want?",
      type: "select",
      default: "invoice",
      options: [
        { value: "invoice", label: "Invoice demo", hint: "/first-worker" },
        { value: "report", label: "My own report", hint: "/my-report with optional CSV download" },
        { value: "import", label: "Import an invoice CSV", hint: "/csv-import with a separate local worker" }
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
    if (!["invoice", "report", "import"].includes(page)) return cancel("Choose invoice, report or import.");
    const report = page === "report";
    const csv = page === "import";
    const route = csv ? "src/routes/csv-import" : report ? "src/routes/my-report" : "src/routes/first-worker";
    const stat = file => lstatSync(resolve(cwd, file), { throwIfNoEntry: false });
    if (!stat("src")?.isDirectory() || !stat("src/routes")?.isDirectory() || stat(route)) {
      return cancel(`Keep your existing files. This needs an unused ${route}.`);
    }
    if (report && stat("../my-report")) {
      return cancel("Keep the existing ../my-report. Choose a private directory with room for both folders.");
    }
    if (page === "invoice" && workerState(cwd) === "incompatible") {
      return cancel("Keep the existing invoice-worker. Try a fresh app in its own private folder.");
    }
    if (!dependencyVersion("@types/node")) sv.devDependency("@types/node", "^24.0.0");
    const folder = csv ? "csv-import" : report ? "my-report" : "files";
    for (const name of page === "invoice" ? [...pageFiles, "invoice.server.js"] : pageFiles) {
      const text = readFileSync(new URL(`./${folder}/${name}`, import.meta.url), "utf8");
      sv.file(`${route}/${name}`, current => current ? false : text);
    }
  },
  nextSteps: ({ options } = {}) => options?.page === "import" ? [
    "Review src/routes/csv-import. No worker or upload has been created.",
    "Worker 1.10.0 includes stream/approval.mjs. On 1.9.0, add it only if missing.",
    "Keep the original worker outside the app. Verify the staged file before saving.",
    `${guide}#import-an-invoice-csv`
  ] : options?.page === "report" ? [
    `Starting fresh? Review src/routes/my-report and follow ${guide}#prepare-the-worker`,
    "Saved latency-1 with the ZIP? Confirm it from the app root.",
    "node ../report-worker/first-job/worker.mjs confirm latency-1 < ../report-worker/sample.json",
    "Stop on conflict or error. Skip worker setup and use Check result without saving again.",
    `${guide}#connect-the-saved-report`
  ] : [
    "Use Node 24.24+ on 24.x. Start the dev app on localhost and open /first-worker.",
    "Follow the setup on that page, review the sample and save one request.",
    "From the app directory run node ../invoice-worker/first-job/worker.mjs work-next --id svelte-demo-1",
    "Reopen /first-worker and check the result."
  ]
};
