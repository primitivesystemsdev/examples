// Local demo only. A real server must authorize the owner on every save and read.
import { writeFileSync } from "node:fs";
import { postsPage, reopen } from "./mui/report.mjs";
import { checkListExport, exportMethods } from "./provider.mjs";
import { exportHandler } from "./route.mjs";

const [action, file, ...extra] = process.argv.slice(2);
if (extra.length || !(action === "read" || (action === "save" && file === undefined))) {
  throw new Error("Use node demo.mjs save or node demo.mjs read [new-file.csv].");
}

const id = "posts-2026-11-DESC";
const grid = postsPage(reopen(id));
console.log(`Page: ${grid.rows.length} rows. Export ID: ${id}`);
const route = exportHandler(() => "demo");
const provider = exportMethods(async (path, init) => {
  const response = await route(new Request("https://app.invalid" + path, init));
  console.log(init.method, path, response.status);
  if (init.method === "POST") throw new Error("Simulated lost reply");
  return response;
});

if (action === "save") {
  const saved = await provider.requestExport("posts", grid.params);
  console.log(`Requested ${saved.id}`);
} else {
  const { job } = await checkListExport(provider, "posts", grid.params, id);
  console.log(id, job.status);
  if (job.status === "succeeded") {
    // Compare every row with the frozen fixture before writing any file.
    const [header, ...rows] = job.csv.split("\r\n");
    if (header !== "id,title,month" || rows.length !== 1001 ||
        rows.some((row, i) => row !== `${1001 - i},Post ${1001 - i},2026-11`)) {
      throw new Error("Unexpected CSV. Check the original export.");
    }
    console.log(`${rows.length} rows\nFirst ${rows[0]}\nLast ${rows.at(-1)}`);
    if (file) {
      writeFileSync(file, job.csv, { flag: "wx", mode: 0o600 });
      console.log("Saved", file);
    }
  }
}
