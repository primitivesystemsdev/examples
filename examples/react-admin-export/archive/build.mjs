// Loaded by the worker. Both months use the same frozen synthetic posts as the grid.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { exportPosts } from "../posts.mjs";

export function buildArchive({ months, order }) {
  if (JSON.stringify(months) !== '["2026-10","2026-11"]' || order !== "DESC") {
    throw new Error("Expected the October and November fixture.");
  }
  const csvs = months.map(month => exportPosts({ month, order }));
  const script = fileURLToPath(new URL("./pack.py", import.meta.url));
  const zip = execFileSync("python3", ["-ISB", script], {
    input: JSON.stringify(csvs), maxBuffer: 180 * 1024, timeout: 10_000,
  });
  // Leave room for base64 and quotes inside the worker's 256 KiB JSON limit.
  return zip.toString("base64");
}
