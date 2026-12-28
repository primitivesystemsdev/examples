// From a reviewed checkout on macOS or Linux, run this script in the desired
// output directory. The repository root package stays private.
import { execFileSync } from "node:child_process";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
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
  copy(new URL("./README.md", import.meta.url), "README.md");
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
  ]);
  for (const path of manifest.files) {
    const guide = guides.get(path);
    const url = guide ? new URL(guide, import.meta.url) : new URL(path, source);
    copy(url, path);
  }

  execFileSync("npm", ["pack", "--offline", "--ignore-scripts", "--pack-destination", process.cwd()], {
    cwd: stage,
    stdio: "inherit",
  });
} finally {
  rmSync(stage, { recursive: true, force: true });
}
