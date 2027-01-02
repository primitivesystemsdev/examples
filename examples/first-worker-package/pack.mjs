// From a reviewed checkout on macOS or Linux, run this script in the desired
// output directory. The repository root package stays private.
import { execFileSync } from "node:child_process";
import { hash } from "node:crypto";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import manifest from "./manifest.json" with { type: "json" };

const source = new URL("../../", import.meta.url);
const stage = mkdtempSync(join(tmpdir(), "first-worker-"));
try {
  function copy(url, name) {
    const dest = join(stage, name);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(url, dest);
    chmodSync(dest, name === manifest.bin["primitive-first-worker"] ? 0o755 : 0o644);
  }

  copy(new URL("./manifest.json", import.meta.url), "package.json");
  copy(new URL("./npm.md", import.meta.url), "README.md");
  copy(new URL("LICENSE", source), "LICENSE");
  // Keep npm guides separate from the repository's independently released skills.
  const guides = new Map([
    ["skills/primitive-local-forecast/SKILL.md", "./forecast-skill.md"],
    ["skills/primitive-compare-forecast/SKILL.md", "./compare-forecast-skill.md"],
    ["skills/primitive-tanstack-postgres/SKILL.md", "./postgres-skill.md"],
    ["skills/primitive-postgres-report/SKILL.md", "./query-skill.md"],
    ["skills/primitive-nextjs-postgres/SKILL.md", "./next-skill.md"],
    ["skills/primitive-period-report/SKILL.md", "./period-skill.md"],
    ["skills/primitive-period-report/orders.mts", "../bring-a-job/orders.mts"],
    ["skills/primitive-period-report/november.json", "../bring-a-job/november.json"],
    ["GUIDE.md", "./README.md"],
    ["CHANGELOG.md", "./CHANGELOG.md"],
  ]);
  for (const path of manifest.files) {
    const guide = guides.get(path);
    const url = guide ? new URL(guide, import.meta.url) : new URL(path, source);
    copy(url, path);
  }

  // The installed CLI copies this query into a new worker without reading the caller's files.
  const bills = readFileSync(join(stage, "examples/postgres-report/compose/bills.mts"));
  if (bills.length !== 673 || hash("sha256", bills) !== "4a1305150d21984e4af5eeda27a8c0483f0c24e35a4107bc49744509625abcbb") {
    throw new Error("Expected the reviewed overdue bills query");
  }

  // Stage the four files from Worker Planner 1.12.0 before packing (see examples.yml).
  // Reject stale local builds. Never download or rebuild the server here.
  const planner = {
    "server.mjs": "8042f2f026fe14f25eb0e64c125b78ddf0d503a49a9786fa598d814e8dbeac49",
    "comparison.html": "8efa83a9b635672a7c528496cdf98aa5a51f3236d5cd867e41b2f34ebb115a00",
    "THIRD-PARTY-NOTICES.txt": "ab6ac8a43c3646a94dd56315cd76bbfb950a0b6a53201791eae5b626c80a6202",
    "LICENSE": "e50040d3e65743d8190ef804b93462ebbc8759d954a616d8d5dc54b27e5f6f7c"
  };
  for (const [name, digest] of Object.entries(planner)) {
    const path = join(stage, "examples/worker-planner/dist", name);
    if (hash("sha256", readFileSync(path)) !== digest) {
      throw new Error("Expected Worker Planner 1.12.0 release bytes for " + name);
    }
  }

  execFileSync("npm", ["pack", "--offline", "--ignore-scripts", "--pack-destination", process.cwd()], {
    cwd: stage,
    stdio: "inherit",
  });
} finally {
  rmSync(stage, { recursive: true, force: true });
}
