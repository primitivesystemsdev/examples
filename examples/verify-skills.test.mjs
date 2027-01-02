import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

const verify = fileURLToPath(new URL("verify-skills.mjs", import.meta.url));
const source = new URL("../skills", import.meta.url);
const ref190 = "534e444b6ec5ee6e6693484d974293cac0628af3";
const releasedNode = new URL("./fixtures/first-node-csv-worker-1.9.0.txt", import.meta.url);
const pinnedNode = new URL("./fixtures/first-node-csv-worker-1.10.0.txt", import.meta.url);
const ref112 = "9e70ede4eef3ab1567b36ca0240359aa7f45ee0a";
const guide112 = name => new URL("./fixtures/" + name + "-1.12.0.txt", import.meta.url);
const ref113 = "a4062eed725394187d71ed4c7b79816a1f7a12ce";
const guide113 = name => new URL("./fixtures/" + name + "-1.13.0.txt", import.meta.url);
const ref114 = "9151a0cc2e337bb39be06ed833c7dce0af6264a2";
const ref115 = "e468c1d48883b3864a82cbc10b29fec8a86ce637";
const ref116 = "79c181cd83125861446784131e7aca853a30f7d7";
const ref117 = "bf1c6ba766ce66b83b6e32142b4db3c7a6c1696d";
const ref118 = "8800d7122cbdd03a14dc673cb9f4a569fc12303a";
const ref119 = "177b74af27e7db37629fa8f1ee4560218b68e738";
const ref120 = "0519b5bfbf3d85bc0c60209a27fa8f81e899cce5";
const ref121 = "e9fb9639b8a8b7717fdd76c36bb5f99cda22e191";
const ref122 = "2051452c2abb4de0364ffe7305ead19b773d03f9";
const ref123 = "a6fbdea1405ff03a424fd40a59d3da83f0041d4f";
const ref124 = "1d4ca290eee96e4ee0a0c4acefd8422429becc4a";
const ref125 = "63222517eca4e6791fbdef9304efe8ff0d26ed83";
const ref126 = "fb45144eec3a28daaca860682dd626c4e725a45d";
const ref127 = "ae46968be765a4577c1ed9eb2e9374cc815ded3f";
const ref128 = "d60d3f115d0c3ddbb2736867ce381280052f75ac";
const ref129 = "fceb35aa7c98e2a50b927c4b143e514a0c793ff1";
const ref130 = "fb180ff9bdf385f9ad094418c2cef8fc50155b56";
const ref131 = "99ba210e9deef9ef9806b7b00c817ae5c70b77cf";
const ref132 = "0ed9f8dd3c554dc2d35420c3a279f4fceecbd982";
const ref133 = "cc412ece945e0d97b95ef4268c59c0c6e9ca9896";
const ref134 = "ec9f7388ad5b97fbdb5bd1f9b4cb69041d7020ba";
const ref135 = "f002c846c15d91204f0c83a7a0a183c9e2f27c06";
const ref152 = "34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8";
const ref153 = "815a9e4f5939ffeb3825eea5676e4802809ea7ad";
const ref154 = "8967ff467900ed97158f72746c2a035e652755b9";
const ref155 = "2844f9a65b415b469fcde20057f1b53e01878ded";
const ref156 = "07dcf8139bfa14a3fd50f174980e72bed6ba1d0b";
const ref157 = "47d9889ee033aaef69d38627491bc24dd8dd6709";
const ref158 = "d3375a5286f49f19b29100d28a09fa6e4e60cb09";
const ref159 = "66c57734a4958932611ff93790f4c15fbd9ab8c7";
const ref160 = "36e52e7ea4ad8879a5b1e62cfb9c34c33f01c2e2";
const ref161 = "3e40e585a299be2a6765c1b163f53e5ea1a826da";
const ref162 = "d9ded0a0ba77cc338b1241db6f305124e98f57e8";
const ref163 = "3528cab046c93267e6528d25b2e49f7101b54d13";
const ref164 = "463f024ddb6520c0d18bd9a12669a5294f955574";
const ref165 = "477a175fe79eac2cd0ccdc8f0798c83f68ae6815";
const ref166 = "c04a04d381eefabaceac83c7e3271eceb3826db5";
const ref167 = "d011aa8aead8243e354d87e6e7b5112f13c87ac5";
const ref168 = "c822672c80f0efeff066f9ceff031582925aac4f";
const guide168 = name => name === "first-typescript-worker"
  ? new URL("./fixtures/first-typescript-worker-1.68.0.txt", import.meta.url)
  : new URL("../skills/" + name + "/SKILL.md", import.meta.url);
const guide167 = name => name === "first-typescript-worker"
  ? new URL("./fixtures/first-typescript-worker-1.67.0.txt", import.meta.url)
  : guide168(name);
const guide166 = name => name === "first-typescript-worker"
  ? new URL("./fixtures/first-typescript-worker-1.66.0.txt", import.meta.url)
  : guide167(name);
const guide165 = name => name === "first-postgres-worker"
  ? new URL("./fixtures/first-postgres-worker-1.65.0.txt", import.meta.url)
  : guide166(name);
const guide164 = name => name === "first-node-csv-worker"
  ? new URL("./fixtures/first-node-csv-worker-1.64.0.txt", import.meta.url)
  : guide165(name);
const guide163 = guide164;
const guide162 = name => name === "first-fastapi-worker"
  ? new URL("./fixtures/first-fastapi-worker-1.62.0.txt", import.meta.url)
  : guide163(name);
const frozen161 = ["first-node-csv-worker", "first-postgres-worker", "first-typescript-worker"];
const guide161 = name => frozen161.includes(name)
  ? new URL("./fixtures/" + name + "-1.61.0.txt", import.meta.url)
  : guide162(name);
const guide160 = guide161;
const guide159 = name => name === "first-fastapi-worker"
  ? new URL("./fixtures/first-fastapi-worker-1.59.0.txt", import.meta.url)
  : guide160(name);
const guide158 = name => name === "first-fastapi-worker"
  ? new URL("./fixtures/first-fastapi-worker-1.58.0.txt", import.meta.url)
  : guide159(name);
const guide157 = name => name === "approved-job-receipt"
  ? new URL("./fixtures/approved-job-receipt-1.57.0.txt", import.meta.url)
  : guide158(name);
const frozen156 = ["first-django-worker", "first-fastapi-worker"];
const guide156 = name => frozen156.includes(name)
  ? new URL("./fixtures/" + name + "-1.56.0.txt", import.meta.url)
  : guide157(name);
const guide155 = name => name === "first-postgres-worker"
  ? new URL("./fixtures/" + name + "-1.55.0.txt", import.meta.url)
  : guide156(name);
const guide154 = name => name === "first-fastapi-worker"
  ? new URL("./fixtures/" + name + "-1.54.0.txt", import.meta.url)
  : guide155(name);
const guide153 = name => name === "first-fastapi-worker"
  ? new URL("./fixtures/" + name + "-1.53.0.txt", import.meta.url)
  : guide155(name);
const guide152 = name => ["first-fastapi-worker", "first-postgres-worker"].includes(name)
  ? new URL("./fixtures/" + name + "-1.52.0.txt", import.meta.url)
  : guide156(name);
const ref151 = "4e4f286ee66088bc152a34d321043675c6d1cff9";
const guide151 = name => ["first-fastapi-worker", "first-postgres-worker", "first-node-csv-worker"].includes(name)
  ? new URL("./fixtures/" + name + "-1.51.0.txt", import.meta.url)
  : guide152(name);
const ref150 = "72c59e320719ce063c047ab6add305fd5f3c4b35";
const guide150 = name => ["first-node-csv-worker", "first-django-worker", "first-postgres-worker"].includes(name)
  ? new URL("./fixtures/" + name + "-1.50.0.txt", import.meta.url)
  : guide151(name);
const ref149 = "c61a24f63b6d7fa58e99e22439ad52ece924ffad";
const guide149 = name => ["first-node-csv-worker", "first-fastapi-worker"].includes(name)
  ? new URL("./fixtures/" + name + "-1.49.0.txt", import.meta.url)
  : guide150(name);
const ref148 = "fc52429e6555ad75d935feee54ed264aa3e76416";
const guide148 = name => name === "approved-job-receipt"
  ? new URL("./fixtures/approved-job-receipt-1.48.0.txt", import.meta.url)
  : guide149(name);
const ref147 = "0b5a9e6134edd11edcfcf0a52fdc9aaefaddd4ae";
const guide147 = name => name === "first-postgres-worker"
  ? new URL("./fixtures/" + name + "-1.47.0.txt", import.meta.url)
  : guide148(name);
const ref146 = "6175c2f24b13a33bfbbb9f87a0e81e3489532afa";
const guide146 = name => ["first-node-csv-worker", "first-fastapi-worker"].includes(name)
  ? new URL("./fixtures/" + name + "-1.46.0.txt", import.meta.url)
  : guide147(name);
const ref145 = "4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd";
const guide145 = name => name === "first-node-csv-worker"
  ? new URL("./fixtures/" + name + "-1.45.0.txt", import.meta.url)
  : guide146(name);
const ref144 = "d9a5f9c1e6ee4dae219cc45d390e6e69fcee69c2";
const guide144 = name => name === "first-node-csv-worker"
  ? new URL("./fixtures/" + name + "-1.44.0.txt", import.meta.url)
  : guide146(name);
const ref143 = "87eb60ac64c47c136470b936711100a8bfb60eb0";
const guide143 = name => name === "first-postgres-worker"
  ? new URL("./fixtures/" + name + "-1.43.0.txt", import.meta.url)
  : guide144(name);
const ref142 = "6c74ec3aa776451068edd6de74c29592666f22a5";
const guide142 = name => name === "first-postgres-worker"
  ? new URL("./fixtures/" + name + "-1.42.0.txt", import.meta.url)
  : guide143(name);
const ref141 = "df99dfee9984d9e5302bfd8a678ff8b420dc6e8b";
const guide141 = name => ["first-node-csv-worker", "first-fastapi-worker"].includes(name)
  ? new URL("./fixtures/" + name + "-1.41.0.txt", import.meta.url)
  : guide142(name);
const ref140 = "4163105b1983a3e8b35299afcff48a388bc57856";
const guide140 = name => ["first-node-csv-worker", "first-fastapi-worker"].includes(name)
  ? new URL("./fixtures/" + name + "-1.40.0.txt", import.meta.url)
  : guide141(name);
const ref139 = "a5c707171dc189ed91200d9091129af3f9a1a26d";
const guide139 = name => ["first-node-csv-worker", "first-postgres-worker"].includes(name)
  ? new URL("./fixtures/" + name + "-1.39.0.txt", import.meta.url)
  : guide140(name);
const ref138 = "3e464c449a0947c33d06506607312a859641e1cd";
const guide138 = name => name === "first-postgres-worker"
  ? new URL("./fixtures/" + name + "-1.38.0.txt", import.meta.url)
  : guide139(name);
const ref137 = "7958fa363d41a3a99aecf954b680f02ebc07770e";
const frozen137 = ["first-django-worker", "first-fastapi-worker", "first-postgres-worker"];
const guide137 = name => frozen137.includes(name)
  ? new URL("./fixtures/" + name + "-1.37.0.txt", import.meta.url)
  : guide139(name);
const ref136 = "940d8d6bbfa08bbfb5722efc3827132f880e0db3";
// The PostgreSQL guide was identical in 1.35 and 1.36.
const guide136 = name => name === "first-postgres-worker"
  ? new URL("./fixtures/" + name + "-1.36.0.txt", import.meta.url)
  : guide137(name);
// Both guides were unchanged between 1.34 and 1.35.
const guide134 = name => ["first-fastapi-worker", "first-node-csv-worker"].includes(name)
  ? new URL("./fixtures/" + name + "-1.35.0.txt", import.meta.url)
  : guide136(name);
const guide133 = name => ["first-fastapi-worker", "first-node-csv-worker"].includes(name)
  ? new URL("./fixtures/" + name + "-1.33.0.txt", import.meta.url)
  : guide137(name);
const guide132 = name => ["first-fastapi-worker", "first-node-csv-worker"].includes(name)
  ? new URL("./fixtures/" + name + "-1.32.0.txt", import.meta.url)
  : guide137(name);
const guide131 = name => ["first-fastapi-worker", "first-node-csv-worker"].includes(name)
  ? new URL("./fixtures/" + name + "-1.31.0.txt", import.meta.url)
  : guide137(name);
const guide130 = name => name === "first-node-csv-worker"
  ? new URL("./fixtures/" + name + "-1.30.0.txt", import.meta.url)
  : guide131(name);
// The Node guide was identical in 1.26.0 through 1.29.0.
const guide129 = name => name === "first-node-csv-worker"
  ? new URL("./fixtures/" + name + "-1.29.0.txt", import.meta.url)
  : guide131(name);
const guide128 = guide129;
const guide127 = name => name === "first-fastapi-worker"
  ? new URL("./fixtures/" + name + "-1.27.0.txt", import.meta.url)
  : guide129(name);
// These releases share the same FastAPI guide, each with its own installation metadata.
const guide126 = name => name === "first-fastapi-worker"
  ? new URL("./fixtures/" + name + "-1.22.0.txt", import.meta.url)
  : guide129(name);
// 1.24.0 and 1.25.0 shipped identical Node guides with separate installation metadata.
const guide124 = name => name === "first-node-csv-worker"
  ? new URL("./fixtures/" + name + "-1.24.0.txt", import.meta.url)
  : guide126(name);
const guide123 = name => name === "first-node-csv-worker"
  ? new URL("./fixtures/" + name + "-1.23.0.txt", import.meta.url)
  : guide126(name);
const guide122 = name => name === "first-node-csv-worker"
  ? new URL("./fixtures/" + name + "-1.22.0.txt", import.meta.url)
  : guide126(name);
const guide121 = name => name === "first-node-csv-worker" || name === "first-fastapi-worker"
  ? new URL("./fixtures/" + name + "-1.21.0.txt", import.meta.url)
  : guide137(name);
const guide120 = name => name === "first-node-csv-worker"
  ? new URL("./fixtures/" + name + "-1.20.0.txt", import.meta.url)
  : guide121(name);
const guide119 = name => name === "first-node-csv-worker" || name === "first-fastapi-worker"
  ? new URL("./fixtures/" + name + "-1.19.0.txt", import.meta.url)
  : guide137(name);
const guide118 = name => name === "first-node-csv-worker"
  ? new URL("./fixtures/" + name + "-1.18.0.txt", import.meta.url)
  : guide119(name);
const guide117 = name => name === "first-fastapi-worker" || name === "first-node-csv-worker"
  ? new URL("./fixtures/" + name + "-1.17.0.txt", import.meta.url)
  : guide137(name);
const guide116 = name => name === "first-node-csv-worker"
  ? new URL("./fixtures/" + name + "-1.16.0.txt", import.meta.url)
  : guide117(name);
const guide115 = name => new URL("./fixtures/" + name + "-1.15.0.txt", import.meta.url);
const guide114 = name => name === "first-node-csv-worker"
  ? new URL("./fixtures/" + name + "-1.14.0.txt", import.meta.url)
  : guide115(name);
function check(t, ...clients) {
  // Match the subprocess cwd even when macOS points TMPDIR through /var.
  const project = realpathSync(mkdtempSync(join(tmpdir(), "skill-copies-")));
  t.after(() => rmSync(project, { recursive: true, force: true }));
  for (const dir of [".agents", ".claude"]) cpSync(source, join(project, dir, "skills"), { recursive: true });
  return {
    project,
    dir: join(project, ".agents", "skills", "primitive-background-jobs"),
    run: (skill, targets = clients) => spawnSync(process.execPath,
      [verify, "--offline", ...(skill ? ["--gh-installed", project, skill] : ["--installed", project]), ...targets],
      { encoding: "utf8", cwd: project }),
  };
}

test("both project clients can be verified offline", (t) => {
  const result = check(t, "codex", "claude-code").run();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.match(/ matches$/gm)?.length, 4);
});
test("verify one copied checklist without requiring the other", (t) => {
  const { project, dir, run } = check(t, "codex");
  const one = (name, client = "codex") => spawnSync(process.execPath,
    [verify, "--offline", "--installed-checklist", project, name, client], { encoding: "utf8" });
  rmSync(join(dir, "..", "diagnose-job-retries"), { recursive: true });
  const workload = one("primitive-background-jobs");
  assert.equal(workload.status, 0, workload.stderr);
  assert.match(workload.stdout, /codex primitive-background-jobs matches/);
  assert.doesNotMatch(workload.stdout, /diagnose-job-retries/);
  assert.notEqual(run().status, 0);
  assert.notEqual(one("diagnose-job-retries").status, 0);
  assert.equal(one("diagnose-job-retries", "claude-code").status, 0);
  for (const name of ["first-node-csv-worker", "toString", "unknown"]) {
    assert.match(one(name).stderr, /Use --offline/);
  }
  const file = join(dir, "SKILL.md");
  const changed = readFileSync(file);
  changed[0] ^= 1;
  writeFileSync(file, changed);
  assert.match(one("primitive-background-jobs").stderr, /differs from/);
});
test("accept the pinned GitHub CLI copy only in its own mode, including metadata", (t) => {
  const { dir, run } = check(t, "codex");
  const name = "primitive-background-jobs";
  const file = join(dir, "SKILL.md");
  const original = new URL("./fixtures/primitive-background-jobs-1c8d8c0.txt", import.meta.url);
  const pinned = readFileSync(original, "utf8");
  writeFileSync(file, pinned);
  assert.notEqual(run().status, 0);
  const [, title, description, , , ...body] = pinned.split("\n");
  const installed = [
    "---", description, "metadata:",
    "    github-path: skills/primitive-background-jobs",
    "    github-ref: 1c8d8c0fa3f0806a2dc78775eea4d6eb149e726a",
    "    github-repo: https://github.com/primitivesystemsdev/examples",
    "    github-tree-sha: 3e12e313270ba0575fa6a0e42980fb30791153e6",
    title, "---", ...body,
  ].join("\n");
  writeFileSync(file, installed);
  const result = run(name);
  assert.equal(result.status, 0, result.stderr);
  assert.match(run().stderr, /changed size/);
  writeFileSync(file, installed.replace("github-ref: 1", "github-ref: 2"));
  assert.match(run(name).stderr, /differs from/);
});
test("the website must serve one complete reviewed checklist release", () => {
  const site = "https://primitivesystems.dev";
  const index = site + "/.well-known/agent-skills/";
  const workload = "primitive-background-jobs";
  const retry = "diagnose-job-retries";
  const current = name => readFileSync(new URL("../skills/" + name + "/SKILL.md", import.meta.url), "utf8");
  const prior = readFileSync(new URL("./fixtures/primitive-background-jobs-1c8d8c0.txt", import.meta.url), "utf8");
  function release(body) {
    const files = {};
    const skills = [];
    for (const [name, text, alias] of [
      [retry, current(retry), "/skills/diagnose-job-retries/SKILL.md"],
      [workload, body, "/SKILL.md"],
    ]) {
      const url = index + name + "/SKILL.md";
      const description = text.match(/^description: (.+)$/m)[1];
      const digest = "sha256:" + createHash("sha256").update(text).digest("hex");
      skills.push({ name, description, type: "skill-md", url, digest });
      files[url] = files[site + alias] = text;
    }
    files[index + "index.json"] = JSON.stringify({
      $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json", skills,
    });
    return files;
  }
  const run = files => spawnSync(process.execPath, ["--input-type=module", "-e", `
    import { readFileSync } from "node:fs";
    const files = JSON.parse(readFileSync(0, "utf8"));
    globalThis.fetch = async url => new Response(files[url], {status: Object.hasOwn(files, url) ? 200 : 404});
    await import(${JSON.stringify(new URL("verify-skills.mjs", import.meta.url).href)});
  `], { encoding: "utf8", input: JSON.stringify(files) });
  const old = release(prior);
  const next = release(current(workload));
  for (const files of [old, next]) {
    const result = run(files);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout.includes("Website still serves the prior"), files === old);
    for (const key of Object.keys(files)) {
      const replacement = (files === old ? next : old)[key];
      const bad = replacement === files[key] ? replacement + " " : replacement;
      assert.notEqual(run({ ...files, [key]: bad }).status, 0, key);
    }
  }
  assert.match(run(release(prior + " ")).stderr, /Unrecognized website checklist index/);
});
test("reject same-length edits and extra files for the selected clients", (t) => {
  const { dir, run } = check(t, "codex");
  const file = join(dir, "SKILL.md");
  const sourceBytes = readFileSync(file);
  const changed = Buffer.from(sourceBytes);
  changed[0] ^= 1;
  writeFileSync(file, changed);
  assert.match(run().stderr, /differs from/);
  writeFileSync(file, sourceBytes);
  writeFileSync(join(dir, "unreviewed.txt"), "unexpected");
  assert.match(run().stderr, /one regular/);
});
test("reject linked directories and invalid client names", (t) => {
  const { dir, run } = check(t, "codex");
  rmSync(dir, {recursive: true});
  symlinkSync(new URL("../skills/primitive-background-jobs", import.meta.url), dir, "dir");
  assert.match(run().stderr, /copied directories/);
  assert.match(check(t, "unknown").run().stderr, /Use --offline/);
});

const tagRef = "refs/tags/skills-v1.11.0";
const oldTag = "refs/tags/skills-v1.10.0";

function githubInstall(name, path, ref, tree, pin) {
  const fields = readFileSync(path, "utf8").split("\n");
  const license = fields[2] === "license: MIT" ? fields.splice(2, 1) : [];
  const [, title, description, , , ...body] = fields;
  return [
    "---", description, ...license, "metadata:",
    "    github-path: skills/" + name,
    ...(pin ? ["    github-pinned: " + ref] : []),
    "    github-ref: " + ref,
    "    github-repo: https://github.com/primitivesystemsdev/examples",
    "    github-tree-sha: " + tree,
    title, "---", ...body,
  ].join("\n");
}

function checkTagCopy(file, run, name, pinned, tagged, guide, ref = tagRef) {
  const selector = name + "@" + ref.slice("refs/tags/".length);
  assert.ok(guide.includes('"' + selector + '"'));
  assert.notEqual(run(selector).status, 0, "A pinned install cannot stand in for a tag");
  writeFileSync(file, tagged);
  const result = run(selector);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes(name + " matches"));
  assert.ok(result.stdout.includes(name + " GitHub CLI " + ref));
  assert.notEqual(run(pinned).status, 0, "A tag cannot stand in for a pinned install");
  assert.notEqual(run(name).status, 0, "Never infer a tag from the file");
  assert.notEqual(run(name + "@skills-v1.10.1").status, 0);
  writeFileSync(file, tagged.replace(ref, "refs/tags/skills-v1.10.1"));
  assert.match(run(selector).stderr, /differs from/);
  writeFileSync(file, tagged.replace("github-tree-sha:", "github-tree-bad:"));
  assert.match(run(selector).stderr, /differs from/);
}

function checkClientCopies(project, run, name, selected) {
  const shared = join(project, ".agents", "skills", name, "SKILL.md");
  for (const client of ["cline", "gemini-cli"]) {
    const result = run(selected, [client]);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(result.stdout.includes(client + " " + name + " matches"));
  }
  for (const [client, dir] of [["kiro-cli", ".kiro"], ["junie", ".junie"], ["windsurf", ".windsurf"]]) {
    const file = join(project, dir, "skills", name, "SKILL.md");
    cpSync(shared, file);
    const result = run(selected, [client]);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(result.stdout.includes(client + " " + name + " matches"));
    // A valid shared copy must not mask an edit in the client's own directory.
    writeFileSync(file, readFileSync(file, "utf8").replace("github-pinned:", "github-edited:"));
    assert.match(run(selected, [client]).stderr, /differs from/);
    assert.match(run(undefined, [client]).stderr, /Use --offline/);
  }
}

test("Grok checks its native project skill even with a matching shared copy", t => {
  const { project, run } = check(t, "grok");
  const name = "first-node-csv-worker";
  const native = join(project, ".grok", "skills", name);
  const verifyNative = () => spawnSync(process.execPath,
    [verify, "--offline", "--worker-source", project, "grok"], { encoding: "utf8" });
  assert.match(verifyNative().stderr, /ENOENT/);
  cpSync(join(project, ".agents", "skills", name), native, { recursive: true });
  const result = verifyNative();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /grok first-node-csv-worker matches/);
  const file = join(native, "SKILL.md");
  const changed = readFileSync(file);
  changed[0] ^= 1;
  writeFileSync(file, changed);
  assert.match(verifyNative().stderr, /differs from/);
  assert.match(run(name + "@" + ref117).stderr, /Use --offline/);
});

test("OpenCode V2 checks the project skill ID even when the GitHub copy matches", t => {
  const { project, run } = check(t, "opencode");
  const name = "first-node-csv-worker";
  const selected = name + "@" + ref117;
  const shared = join(project, ".agents", "skills");
  const native = join(project, ".opencode", "skills");
  const tree = "f7c82d9877fd0bfb84a0e40845ca4d2e194143b2";
  writeFileSync(join(shared, name, "SKILL.md"), githubInstall(name, guide117(name), ref117, tree, true));
  assert.equal(run(selected).status, 0);

  const flat = join(native, name + ".md");
  const team = join(native, "team");
  const nested = join(team, name, "SKILL.md");
  const other = "---\nname: Another display name\ndescription: An older guide\n---\n";
  cpSync(guide116(name), flat);
  writeFileSync(flat, other);
  assert.match(run(selected).stderr, /OpenCode V2.*first-node-csv-worker/);
  assert.equal(run(selected, ["cursor"]).status, 0);
  rmSync(flat);
  cpSync(guide116(name), nested);
  assert.match(run(selected).stderr, /OpenCode V2.*first-node-csv-worker/);

  // A skill is a boundary. Its own examples cannot override another ID.
  writeFileSync(join(team, "SKILL.md"), other);
  cpSync(guide116(name), join(native, ".archive", name, "SKILL.md"));
  assert.equal(run(selected).status, 0);
  assert.equal(readFileSync(join(team, "SKILL.md"), "utf8"), other);
  symlinkSync(team, join(native, "linked"), "dir");
  assert.match(run(selected).stderr, /OpenCode V2 check incomplete/);
  rmSync(join(native, "linked"));
  writeFileSync(join(shared, "SKILL.md"), other);
  assert.match(run(selected).stderr, /OpenCode V2.*first-node-csv-worker/);
});

test("OpenCode V2 checks a copied TypeScript guide before reporting a match", t => {
  const { project } = check(t, "opencode");
  const name = "first-typescript-worker";
  const file = join(project, ".agents", "skills", name, "SKILL.md");
  const raw = (...clients) => spawnSync(process.execPath,
    [verify, "--offline", "--typescript-source", project, ...clients], { encoding: "utf8" });
  const clean = raw("opencode");
  assert.equal(clean.status, 0, clean.stderr);
  assert.match(clean.stdout, /opencode first-typescript-worker matches/);
  assert.match(raw("opencode", "codex").stderr, /one client per directory/);

  const native = join(project, ".opencode", "skills", name + ".md");
  // OpenCode resolves this flat file by its path even with another name in the header.
  cpSync(join(project, ".agents", "skills", "first-node-csv-worker", "SKILL.md"), native);
  const conflict = raw("opencode");
  assert.notEqual(conflict.status, 0);
  assert.match(conflict.stderr, /OpenCode V2 may load another skill.*first-typescript-worker/);
  assert.doesNotMatch(conflict.stdout, /matches/);
  assert.equal(raw("codex").status, 0);

  rmSync(native);
  editSameSize(file);
  assert.match(raw("opencode").stderr, /opencode first-typescript-worker differs/);
});

test("verify the current worker source separately from older pinned installs", t => {
  const { project } = check(t);
  const run = () => spawnSync(process.execPath,
    [verify, "--offline", "--worker-source", project, "codex", "claude-code"], { encoding: "utf8" });
  const file = join(project, ".agents", "skills", "first-node-csv-worker", "SKILL.md");
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /codex first-node-csv-worker matches/);
  assert.match(result.stdout, /claude-code first-node-csv-worker matches/);
  assert.match(result.stdout, /first-node-csv-worker sha256:[a-f0-9]{64} local/);
  const changed = readFileSync(file);
  changed[0] ^= 1;
  writeFileSync(file, changed);
  assert.match(run().stderr, /differs from/);
  cpSync(guide164("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(releasedNode, file);
  assert.notEqual(run().status, 0);
  cpSync(guide140("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide141("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide144("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide145("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide151("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide150("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide149("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide146("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide112("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide113("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide114("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide116("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide115("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide118("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide119("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide120("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide121("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide122("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide124("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide123("first-node-csv-worker"), file);
  assert.notEqual(run().status, 0);
});

test("the 1.12.0 through 1.34.0 Node guides need explicit pins for sync and Copilot", t => {
  const docs = readFileSync(new URL("../docs/plugins.md", import.meta.url), "utf8");
  for (const mode of ["--synced-worker", "--copilot-worker"]) {
    assert.ok(docs.includes(mode + " " + ref163));
    assert.ok(docs.includes(mode + " " + ref164));
  }
  checkWorkerPin(t, ref112, guide112, guide113, "1ed345a439d3a9a6c214d6c1344e9a8114b6febd1a250aaf2da241c7f6c8ea78");
  checkWorkerPin(t, ref113, guide113, guide112, "96f471306a84274e0f6eeebf8ea674b7f47c4e3b2af4c8479178818f567fa295");
  checkWorkerPin(t, ref114, guide114, guide113, "8a53de52935d5c3e92bcfb7ef83de45f985f04e9371d6dd966e1c662655cb209");
  checkWorkerPin(t, ref115, guide115, guide114, "66f030de88a1eab39c56f93c35dbcc525dfff8125ca739256956adaaf81e2ab3");
  checkWorkerPin(t, ref116, guide116, guide115, "c54fbec148cb7723d0e0e166177111ebd00af2e2e2e62332216b78835cbc9674");
  checkWorkerPin(t, ref117, guide117, guide116, "2a88be9792e3de911f1f8788fb24c7d7612dcc997dba50512139ff257a678f69");
  checkWorkerPin(t, ref118, guide118, guide117, "c750eaaccb23d8cf1e5c9f4cf17b2345d6f480331f35e3d6ea746a5dc747e7b9");
  checkWorkerPin(t, ref119, guide119, guide118, "4d54f6a2cf47730004f96a2982a8e723e9e0e1e62416c37cc45128e9d46e4f80");
  checkWorkerPin(t, ref120, guide120, guide119, "d252071037a78be886e81e29390d210573736df232dc0ce9a90e53fc0e596837");
  checkWorkerPin(t, ref121, guide121, guide120, "284b9891e696cd79d3044e65b544c6847afe8151da7febee2cae0f05349871cc");
  checkWorkerPin(t, ref122, guide122, guide121, "6a32b67aa403da8a670911012f0540a01f4a9439131aef0411b62c27ddbcf7a9");
  checkWorkerPin(t, ref123, guide123, guide122, "1ee1c0ec0109c80ae850df95cbc8befd569533949065abd1381b29ee3a18e8be");
  checkWorkerPin(t, ref124, guide124, guide123, "998134703cfc57becd5f489dd8fcc3e59c9bd83820c3bc9d7c0d7dda5b4d4a96");
  checkWorkerPin(t, ref125, guide124, guide123, "998134703cfc57becd5f489dd8fcc3e59c9bd83820c3bc9d7c0d7dda5b4d4a96");
  checkWorkerPin(t, ref126, guide126, guide124, "0c76936158ed1d8bad217f9ef3b3bfe6982cdc15d5185740ddf155540cda4a24");
  checkWorkerPin(t, ref127, guide127, guide124, "0c76936158ed1d8bad217f9ef3b3bfe6982cdc15d5185740ddf155540cda4a24");
  checkWorkerPin(t, ref128, guide128, guide124, "0c76936158ed1d8bad217f9ef3b3bfe6982cdc15d5185740ddf155540cda4a24");
  checkWorkerPin(t, ref129, guide129, guide124, "0c76936158ed1d8bad217f9ef3b3bfe6982cdc15d5185740ddf155540cda4a24");
  checkWorkerPin(t, ref130, guide130, guide129, "7410cec58a572d469f20a830da5b67de50855a1820f9273566ddda3e92630168");
  checkWorkerPin(t, ref131, guide131, guide130, "0fc2a8ffd482a62ed50943398546200f27f15c09ac6569034cebf388b81d4151");
  checkWorkerPin(t, ref132, guide132, guide131, "c5d3cc463fbc14706673dfe9007892569948a243d6bb6dd118ffb6b5d18210cd");
  checkWorkerPin(t, ref133, guide133, guide132, "32f2ac582142448949f73de68e7d20a4ebfe5d4f6088da4ff2fcdf539a885bdd");
  checkWorkerPin(t, ref134, guide134, guide133, "deec9f138fa46c5eabcb3ae8d9a71c9e599f441f15c6b6f38ad8e6dc828c00b4");
});

function checkWorkerPin(t, ref, guide, other, computedHash, sameGuideRef) {
  const { project } = check(t);
  const name = "first-node-csv-worker";
  const source = "primitivesystemsdev/examples";
  const skills = [{ source, ref, skills: [name] }];
  writeFileSync(join(project, "package.json"), JSON.stringify({ skills }));
  const row = {
    source, ref, sourceType: "github", commit: ref, via: ".", skillPath: "skills/" + name + "/SKILL.md",
    computedHash,
  };
  writeFileSync(join(project, "skills-lock.json"), JSON.stringify({ version: 2, skills: { [name]: row } }));
  const sync = (...args) => spawnSync(process.execPath, [verify, "--offline", "--synced-worker", ...args],
    { cwd: project, encoding: "utf8" });
  const item = { name, path: join(".agents", "skills", name), enabled: true, source: "project" };
  const file = join(project, item.path, "SKILL.md");
  cpSync(other(name), file);
  assert.notEqual(sync(ref).status, 0, "A different guide cannot satisfy this lock");
  assert.notEqual(copilotList(project, [item], ref).status, 0);
  cpSync(guide(name), file);
  assert.equal(sync(ref).status, 0);
  assert.notEqual(sync().status, 0);
  assert.equal(copilotList(project, [item], ref).status, 0);
  assert.notEqual(copilotList(project, [item]).status, 0);
  if (sameGuideRef) {
    // Identical guide bytes do not make the package declaration or lock interchangeable.
    assert.match(sync(sameGuideRef).stderr, /pinned worker declaration/);
    writeFileSync(join(project, "package.json"), JSON.stringify({ skills: [{ ...skills[0], ref: sameGuideRef }] }));
    assert.match(sync(sameGuideRef).stderr, /pinned worker source/);
    writeFileSync(join(project, "package.json"), JSON.stringify({ skills }));
  }
  const changed = readFileSync(file);
  changed[0] ^= 1;
  writeFileSync(file, changed);
  assert.match(sync(ref).stderr, /differs from the reviewed file/);
  assert.match(copilotList(project, [item], ref).stderr, /different worker guide/);
  cpSync(pinnedNode, file);
  assert.notEqual(sync(ref).status, 0);
  assert.notEqual(copilotList(project, [item], ref).status, 0);
}

test("check the declared source, sync lock and actual worker copy independently", t => {
  const { project } = check(t);
  const name = "first-node-csv-worker";
  const docs = readFileSync(new URL("../docs/plugins.md", import.meta.url), "utf8");
  const section = docs.split("## Pin the Node guide in package.json\n")[1].split("\n## ")[0];
  const pkg = JSON.parse(section.match(/^\x60{3}json\n([\s\S]+?)\n\x60{3}/m)[1]);
  const [{ source }] = pkg.skills;
  const ref = "68d77cadbb8e95343736f5e047e7ab6310befa3d";
  assert.equal(pkg.skills[0].ref, ref168);
  // Exercise the previous default even after the documentation moves forward.
  pkg.skills[0].ref = ref;
  const row = {
    source, ref, sourceType: "github", commit: ref, via: ".", skillPath: "skills/" + name + "/SKILL.md",
    computedHash: "1ac4deb125fdabc892cacf7c1533b7dbc2719eaea1d5a8fe422865307fd3171e",
  };
  const writeLock = () => writeFileSync(join(project, "skills-lock.json"),
    JSON.stringify({ version: 2, skills: { [name]: row } }));
  const verifyCopy = (...args) => spawnSync(process.execPath, [verify, "--offline", "--synced-worker", ...args],
    { cwd: project, encoding: "utf8" });
  writeFileSync(join(project, "package.json"), JSON.stringify(pkg));
  writeLock();
  const file = join(project, ".agents", "skills", name, "SKILL.md");
  cpSync(pinnedNode, file);
  const result = verifyCopy();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Verified the synced worker guide/);
  const dir = join(project, ".agents", "skills", name);
  const original = readFileSync(file, "utf8");
  assert.notEqual(verifyCopy(ref190).status, 0);
  assert.notEqual(verifyCopy("unreviewed").status, 0);
  assert.match(verifyCopy("skills-v1.11.0").stderr, /use --offline --synced-worker/);
  assert.match(verifyCopy("skills-v1.50.0").stderr, /use --offline --synced-worker/);
  cpSync(releasedNode, file);
  assert.match(verifyCopy().stderr, /differs from the reviewed file/);
  writeFileSync(file, original.replace("Node.js", "Node.JS"));
  assert.match(verifyCopy().stderr, /differs from the reviewed file/);
  writeFileSync(file, original);
  writeFileSync(join(dir, "extra.md"), "Unexpected");
  assert.match(verifyCopy().stderr, /one regular SKILL.md/);
  rmSync(join(dir, "extra.md"));
  row.computedHash = "0".repeat(64);
  writeLock();
  assert.match(verifyCopy().stderr, /differs from skills-lock/);
  row.commit = "0".repeat(40);
  writeLock();
  assert.match(verifyCopy().stderr, /pinned worker source/);
  pkg.skills[0].ref = ref190;
  writeFileSync(join(project, "package.json"), JSON.stringify(pkg));
  assert.match(verifyCopy(ref190).stderr, /pinned worker source/);
  Object.assign(row, {
    ref: ref190, commit: ref190,
    computedHash: "fbfc984e58170346efd7d62efd7cdc44f462fa93563cc01b13772624d686a7b2",
  });
  writeLock();
  assert.notEqual(verifyCopy(ref190).status, 0, "New bytes cannot satisfy the 1.9.0 lock");
  cpSync(releasedNode, file);
  assert.equal(verifyCopy(ref190).status, 0);
  assert.notEqual(verifyCopy().status, 0, "Never infer the pin from an older project");
  writeFileSync(join(project, "package.json"), '{"skills":[]}');
  assert.match(verifyCopy().stderr, /pinned worker declaration/);
  writeFileSync(join(project, "package.json"), '{"not-public"');
  const invalid = verifyCopy();
  assert.match(invalid.stderr, /Invalid JSON in package.json/);
  assert.doesNotMatch(invalid.stderr, /not-public/);
});

// Reduced OpenClaw v2026.12.21 "skills info --json" reports. No Gateway or account.
test("OpenClaw checks the model-visible worker, including a higher-priority workspace copy", t => {
  const { project } = check(t);
  const name = "first-node-csv-worker";
  const shared = join(project, ".agents", "skills", name);
  const file = join(shared, "SKILL.md");
  const sourceInfo = {
    name, description: readFileSync(file, "utf8").match(/^description: (.+)$/m)[1],
    source: "agents-skills-project", baseDir: shared, filePath: file,
    eligible: true, disabled: false, blockedByAllowlist: false, blockedByAgentFilter: false, modelVisible: true,
  };
  const inspect = (row, ...args) => spawnSync(process.execPath, [verify, "--offline", "--openclaw-worker", ...args], {
    cwd: project, encoding: "utf8", input: typeof row === "string" ? row : JSON.stringify(row),
  });
  // Start with the unmodified source from this checkout, without an archive license.
  const sourceResult = inspect(sourceInfo, "source");
  assert.equal(sourceResult.status, 0, sourceResult.stderr);
  const first = { target: "./invoice-worker/route.mjs", line: 195 };
  const missingFiles = { count: 1, first };
  assert.match(inspect({ ...sourceInfo, missingFiles }, "source").stderr, /missing files/);
  const selected = inspect(sourceInfo, ref165);
  assert.equal(selected.status, 0, selected.stderr);
  assert.match(inspect({ ...sourceInfo, missingFiles }, ref165).stderr, /missing files/);
  assert.notEqual(inspect(sourceInfo, "skills-v1.65.0").status, 0);
  assert.equal(inspect(sourceInfo, ref166).status, 0);
  assert.match(inspect({ ...sourceInfo, missingFiles }, ref166).stderr, /missing files/);
  assert.notEqual(inspect(sourceInfo, "skills-v1.66.0").status, 0);
  assert.equal(inspect(sourceInfo, ref167).status, 0);
  assert.match(inspect({ ...sourceInfo, missingFiles }, ref167).stderr, /missing files/);
  assert.notEqual(inspect(sourceInfo, "skills-v1.67.0").status, 0);
  assert.equal(inspect(sourceInfo, ref168).status, 0);
  assert.match(inspect({ ...sourceInfo, missingFiles }, ref168).stderr, /missing files/);
  assert.notEqual(inspect(sourceInfo, "skills-v1.68.0").status, 0);
  assert.match(inspect(sourceInfo, ref164).stderr, /different worker guide/);

  cpSync(guide164(name), file);
  assert.match(inspect(sourceInfo, ref165).stderr, /different worker guide/);
  assert.match(inspect(sourceInfo, ref166).stderr, /different worker guide/);
  assert.match(inspect(sourceInfo, ref167).stderr, /different worker guide/);
  assert.match(inspect(sourceInfo, ref168).stderr, /different worker guide/);
  assert.match(inspect(sourceInfo, "source").stderr, /different worker guide/);
  assert.equal(inspect(sourceInfo, ref162).status, 0);
  assert.equal(inspect(sourceInfo, ref163).status, 0);
  const current = inspect(sourceInfo, ref164);
  assert.equal(current.status, 0, current.stderr);
  assert.doesNotMatch(current.stdout, /invoice example generates it separately/);
  assert.notEqual(inspect(sourceInfo, ref161).status, 0);
  assert.notEqual(inspect(sourceInfo).status, 0);
  assert.match(inspect({ ...sourceInfo, missingFiles }, ref162).stderr, /missing files/);
  assert.match(inspect({ ...sourceInfo, missingFiles }, ref164).stderr, /missing files/);
  assert.match(inspect({ ...sourceInfo, missingFiles }, ref163).stderr, /missing files/);
  assert.notEqual(inspect(sourceInfo, "skills-v1.62.0").status, 0);
  assert.notEqual(inspect(sourceInfo, "skills-v1.64.0").status, 0);
  assert.notEqual(inspect(sourceInfo, "skills-v1.63.0").status, 0);
  editSameSize(file);
  assert.match(inspect(sourceInfo, ref162).stderr, /different worker guide/);
  assert.match(inspect(sourceInfo, ref164).stderr, /different worker guide/);
  assert.match(inspect(sourceInfo, ref163).stderr, /different worker guide/);

  cpSync(guide148(name), file);
  cpSync(new URL("../skills/LICENSE", import.meta.url), join(shared, "LICENSE"));
  const info = { ...sourceInfo, description: readFileSync(file, "utf8").match(/^description: (.+)$/m)[1] };
  const ok = inspect(info);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /\.agents[/\\]skills/);
  assert.notEqual(inspect(info, "other").status, 0);
  const online = spawnSync(process.execPath, [verify, "--openclaw-worker"], {
    cwd: project, encoding: "utf8", input: JSON.stringify(info),
  });
  assert.match(online.stderr, /use --offline --openclaw-worker/);
  for (const row of [
    "unrelated: malformed JSON", { skills: [info] }, { ...info, name: "unrelated" },
    { ...info, eligible: false }, { ...info, modelVisible: false }, { ...info, modelVisible: undefined },
    { ...info, blockedByAgentFilter: true }, { ...info, disabled: true }, { ...info, blockedByAllowlist: true },
    { ...info, source: "agents-skills-personal" }, { ...info, description: "unrelated" },
    { ...info, baseDir: "/unrelated" }, { ...info, filePath: "/unrelated/SKILL.md" },
    { ...info, missingFiles: { count: 1 } },
  ]) {
    const result = inspect(row);
    assert.notEqual(result.status, 0);
    assert.doesNotMatch(result.stderr + result.stdout, /unrelated/);
  }

  // The old invoice example only triggers a warning for the exact archived guide.
  cpSync(guide161(name), file);
  const released = { ...info, description: readFileSync(file, "utf8").match(/^description: (.+)$/m)[1] };
  assert.notEqual(inspect(released, ref162).status, 0);
  assert.notEqual(inspect(released, ref164).status, 0);
  assert.notEqual(inspect(released, ref163).status, 0);
  const checked = inspect(released, ref161);
  assert.equal(checked.status, 0, checked.stderr);
  assert.ok(readFileSync(file, "utf8").split("\n")[first.line - 1].includes(first.target));
  const reported = { ...released, missingFiles };
  assert.notEqual(inspect(reported, "source").status, 0);
  const visible = inspect(reported, ref161);
  assert.equal(visible.status, 0, visible.stderr);
  assert.match(visible.stdout, /invoice example generates it separately/);
  for (const row of [
    { ...reported, modelVisible: false },
    { ...reported, description: "unrelated" },
    { ...released, missingFiles: { count: 2, first } },
    { ...released, missingFiles: { count: 1, first: { ...first, line: 194 } } },
    { ...released, missingFiles: { count: 1, first: { ...first, target: "unrelated" } } },
  ]) {
    const result = inspect(row, ref161);
    assert.notEqual(result.status, 0);
    assert.doesNotMatch(result.stderr + result.stdout, /unrelated/);
  }
  assert.notEqual(inspect(released).status, 0, "The original command must still expect 1.48");
  assert.notEqual(inspect(released, ref161, ref148).status, 0);
  editSameSize(file);
  assert.match(inspect(reported, ref161).stderr, /different worker guide/);
  cpSync(guide161(name), file);

  const baseDir = join(project, "skills", name);
  const filePath = join(baseDir, "SKILL.md");
  const native = { ...info, source: "openclaw-workspace", baseDir, filePath };
  // These earlier guides exceed the 1.47.0 size limit.
  for (const previous of [guide141, guide144, guide145]) {
    cpSync(previous(name), filePath);
    assert.match(inspect(native).stderr, /exceeds the reviewed size/);
  }
  cpSync(guide146(name), filePath);
  assert.match(inspect(native).stderr, /different worker guide/);
  cpSync(guide148(name), filePath);
  assert.equal(inspect(native).status, 0);
  assert.match(inspect(native, ref161).stderr, /different worker guide/);
  assert.notEqual(inspect({ ...native, missingFiles }).status, 0);
  editSameSize(filePath);
  assert.match(inspect(native).stderr, /different worker guide/);
  rmSync(filePath);
  symlinkSync(file, filePath);
  assert.match(inspect(native).stderr, /one regular/);
  writeFileSync(join(shared, "LICENSE"), "changed");
  assert.match(inspect(released, ref161).stderr, /license differs/);
});

function copilotList(project, input, ...args) {
  return spawnSync(process.execPath, [verify, "--offline", "--copilot-worker", ...args], {
    cwd: project, encoding: "utf8", input: typeof input === "string" ? input : JSON.stringify(input),
  });
}

test("require an enabled project worker in Copilot's list without echoing other skills", t => {
  const { project } = check(t, "github-copilot");
  const name = "first-node-csv-worker";
  const path = join(".agents", "skills", name);
  const item = { name, path, enabled: true, source: "project" };
  const file = join(project, path, "SKILL.md");
  cpSync(pinnedNode, file);
  assert.notEqual(copilotList(project, [item], ref190).status, 0);
  assert.notEqual(copilotList(project, [item], "unreviewed").status, 0);
  const result = copilotList(project, [{ name: "unrelated" }, item]);
  assert.equal(result.status, 0, result.stderr);
  for (const input of [
    [], [item, item], [{ ...item, enabled: false }], [{ ...item, path: "../unrelated" }],
    [{ ...item, source: "personal" }], [{ ...item, path: undefined }], "unrelated: malformed JSON",
  ]) {
    const failed = copilotList(project, input);
    assert.notEqual(failed.status, 0);
    assert.doesNotMatch(failed.stderr, /unrelated/);
  }
  rmSync(file);
  symlinkSync(pinnedNode, file);
  assert.match(copilotList(project, [item]).stderr, /one regular/);
});

test("Copilot accepts the reviewed offline ZIP layout and rejects a changed or linked license", t => {
  const { project } = check(t, "github-copilot");
  const name = "first-node-csv-worker";
  const path = join(".agents", "skills", name);
  const listed = (...args) => copilotList(project, [{ name, path, enabled: true, source: "project" }], ...args);
  const license = join(project, path, "LICENSE");
  const original = new URL("../skills/LICENSE", import.meta.url);
  cpSync(pinnedNode, join(project, path, "SKILL.md"));
  cpSync(original, license);
  const result = listed();
  assert.equal(result.status, 0, result.stderr);
  cpSync(releasedNode, join(project, path, "SKILL.md"));
  assert.notEqual(listed().status, 0);
  assert.equal(listed(ref190).status, 0);
  cpSync(guide115(name), join(project, path, "SKILL.md"));
  assert.equal(listed(ref115).status, 0);
  cpSync(guide116(name), join(project, path, "SKILL.md"));
  assert.equal(listed(ref116).status, 0);
  cpSync(guide117(name), join(project, path, "SKILL.md"));
  assert.equal(listed(ref117).status, 0);
  cpSync(guide118(name), join(project, path, "SKILL.md"));
  assert.equal(listed(ref118).status, 0);
  cpSync(guide119(name), join(project, path, "SKILL.md"));
  assert.equal(listed(ref119).status, 0);
  cpSync(guide120(name), join(project, path, "SKILL.md"));
  assert.equal(listed(ref120).status, 0);
  cpSync(guide121(name), join(project, path, "SKILL.md"));
  assert.equal(listed(ref121).status, 0);
  cpSync(guide122(name), join(project, path, "SKILL.md"));
  assert.equal(listed(ref122).status, 0);
  cpSync(guide123(name), join(project, path, "SKILL.md"));
  assert.equal(listed(ref123).status, 0);
  cpSync(guide124(name), join(project, path, "SKILL.md"));
  assert.equal(listed(ref124).status, 0);
  assert.equal(listed(ref125).status, 0);
  assert.notEqual(listed(ref126).status, 0);
  cpSync(guide126(name), join(project, path, "SKILL.md"));
  assert.notEqual(listed(ref125).status, 0);
  assert.equal(listed(ref126).status, 0);
  assert.equal(listed(ref127).status, 0);
  assert.equal(listed(ref128).status, 0);
  assert.equal(listed(ref129).status, 0);
  assert.notEqual(listed(ref130).status, 0);
  cpSync(guide130(name), join(project, path, "SKILL.md"));
  assert.notEqual(listed(ref129).status, 0);
  assert.equal(listed(ref130).status, 0);
  assert.notEqual(listed(ref131).status, 0);
  cpSync(guide131(name), join(project, path, "SKILL.md"));
  assert.notEqual(listed(ref130).status, 0);
  assert.equal(listed(ref131).status, 0);
  assert.notEqual(listed(ref132).status, 0);
  cpSync(guide132(name), join(project, path, "SKILL.md"));
  assert.notEqual(listed(ref131).status, 0);
  assert.equal(listed(ref132).status, 0);
  assert.notEqual(listed(ref133).status, 0);
  cpSync(guide133(name), join(project, path, "SKILL.md"));
  assert.notEqual(listed(ref132).status, 0);
  assert.equal(listed(ref133).status, 0);
  assert.notEqual(listed(ref134).status, 0);
  cpSync(guide134(name), join(project, path, "SKILL.md"));
  assert.notEqual(listed(ref133).status, 0);
  assert.equal(listed(ref134).status, 0);
  assert.notEqual(listed("skills-v1.34.0").status, 0, "A ZIP cannot stand in for a GitHub CLI tag");
  assert.equal(listed(ref135).status, 0);
  assert.notEqual(listed(ref136).status, 0);
  cpSync(guide136(name), join(project, path, "SKILL.md"));
  assert.notEqual(listed(ref135).status, 0);
  assert.equal(listed(ref136).status, 0);
  assert.equal(listed(ref137).status, 0, "The Node guide is unchanged in 1.37");
  assert.equal(listed(ref138).status, 0, "The Node guide is unchanged in 1.38");
  assert.equal(listed(ref139).status, 0, "The Node guide is unchanged in 1.39");
  assert.notEqual(listed(ref140).status, 0);
  cpSync(guide140(name), join(project, path, "SKILL.md"));
  assert.notEqual(listed(ref139).status, 0);
  assert.equal(listed(ref140).status, 0);
  assert.notEqual(listed(ref141).status, 0);
  cpSync(guide141(name), join(project, path, "SKILL.md"));
  assert.notEqual(listed(ref140).status, 0);
  assert.equal(listed(ref141).status, 0);
  assert.notEqual(listed(ref142).status, 0);
  cpSync(guide142(name), join(project, path, "SKILL.md"));
  assert.notEqual(listed(ref141).status, 0);
  assert.equal(listed(ref142).status, 0);
  // Only the PostgreSQL guide changed. Both pins accept the same raw Node file.
  assert.equal(listed(ref143).status, 0);
  cpSync(guide143(name), join(project, path, "SKILL.md"));
  assert.equal(listed(ref142).status, 0);
  assert.equal(listed(ref143).status, 0);
  assert.equal(listed(ref144).status, 0);
  assert.notEqual(listed(ref145).status, 0);
  cpSync(guide145(name), join(project, path, "SKILL.md"));
  assert.notEqual(listed(ref144).status, 0);
  assert.equal(listed(ref145).status, 0);
  assert.notEqual(listed(ref146).status, 0);
  cpSync(guide146(name), join(project, path, "SKILL.md"));
  assert.notEqual(listed(ref145).status, 0);
  assert.equal(listed(ref146).status, 0);
  assert.notEqual(listed(ref147).status, 0);
  cpSync(guide147(name), join(project, path, "SKILL.md"));
  assert.notEqual(listed(ref146).status, 0);
  assert.equal(listed(ref147).status, 0);
  assert.equal(listed(ref148).status, 0, "The Node guide is unchanged since 1.47.0");
  assert.equal(listed(ref149).status, 0);
  assert.notEqual(listed("skills-v1.49.0").status, 0, "A ZIP cannot stand in for a GitHub CLI tag");
  assert.notEqual(listed("skills-v1.48.0").status, 0, "A ZIP cannot stand in for a GitHub CLI tag");
  assert.notEqual(listed("skills-v1.47.0").status, 0, "A ZIP cannot stand in for a GitHub CLI tag");
  assert.notEqual(listed("skills-v1.46.0").status, 0, "A ZIP cannot stand in for a GitHub CLI tag");
  assert.notEqual(listed("skills-v1.45.0").status, 0, "A ZIP cannot stand in for a GitHub CLI tag");
  assert.notEqual(listed("skills-v1.44.0").status, 0, "A ZIP cannot stand in for a GitHub CLI tag");
  assert.notEqual(listed("skills-v1.43.0").status, 0, "A ZIP cannot stand in for a GitHub CLI tag");
  assert.notEqual(listed("skills-v1.42.0").status, 0, "A ZIP cannot stand in for a GitHub CLI tag");
  assert.notEqual(listed("skills-v1.41.0").status, 0, "A ZIP cannot stand in for a GitHub CLI tag");
  assert.notEqual(listed("skills-v1.40.0").status, 0, "A ZIP cannot stand in for a GitHub CLI tag");
  assert.notEqual(listed("skills-v1.39.0").status, 0, "A ZIP cannot stand in for a GitHub CLI tag");
  assert.notEqual(listed("skills-v1.38.0").status, 0, "A ZIP cannot stand in for a GitHub CLI tag");
  assert.notEqual(listed("skills-v1.37.0").status, 0, "A ZIP cannot stand in for a GitHub CLI tag");
  assert.notEqual(listed("skills-v1.36.0").status, 0, "A ZIP cannot stand in for a GitHub CLI tag");
  assert.notEqual(listed(ref150).status, 0);
  cpSync(guide150(name), join(project, path, "SKILL.md"));
  assert.notEqual(listed(ref149).status, 0);
  assert.equal(listed(ref150).status, 0);
  assert.notEqual(listed("skills-v1.50.0").status, 0, "A ZIP cannot stand in for a GitHub CLI tag");
  assert.notEqual(listed(ref114).status, 0);
  cpSync(guide114(name), join(project, path, "SKILL.md"));
  assert.equal(listed(ref114).status, 0);
  assert.notEqual(listed(ref113).status, 0);
  cpSync(guide113(name), join(project, path, "SKILL.md"));
  assert.equal(listed(ref113).status, 0);
  assert.notEqual(listed(ref112).status, 0);
  cpSync(guide112(name), join(project, path, "SKILL.md"));
  assert.equal(listed(ref112).status, 0);
  assert.notEqual(listed().status, 0);
  writeFileSync(license, Buffer.alloc(readFileSync(original).length));
  assert.match(listed(ref112).stderr, /license differs/);
  cpSync(releasedNode, join(project, path, "SKILL.md"));
  assert.notEqual(listed(ref190).status, 0);
  cpSync(pinnedNode, join(project, path, "SKILL.md"));
  assert.notEqual(listed().status, 0);
  rmSync(license);
  symlinkSync(original, license);
  assert.notEqual(listed().status, 0);
});

test("verify only the requested worker revision including GitHub CLI metadata", (t) => {
  const { dir, run, project } = check(t, "github-copilot");
  const name = "first-node-csv-worker";
  const file = join(dir, "..", name, "SKILL.md");
  const guide = readFileSync(new URL("../docs/plugins.md", import.meta.url), "utf8");
  const rev = "68d77cadbb8e95343736f5e047e7ab6310befa3d";
  assert.ok(guide.includes('gh skill install primitivesystemsdev/examples "skills/$skill" --pin "$rev" --scope project'));
  const selected = name + "@" + rev;
  assert.notEqual(run(name).status, 0);
  const previous = new URL("./fixtures/first-node-csv-worker-1.0.1.txt", import.meta.url);
  const installed = (path, ref, tree, pin = false) => githubInstall(name, path, ref, tree, pin);
  const previousRef = "8f6e0a1c22a05813a5874589dac04fca12fd3eb0";
  assert.ok(guide.includes(previousRef));
  const pinned = new URL("./fixtures/first-node-csv-worker-1.1.0.txt", import.meta.url);
  const pinnedTree = "5a30a269b0165c245e6418b22733c451701bf05e";
  const released = new URL("./fixtures/first-node-csv-worker-1.3.0.txt", import.meta.url);
  const releasedRef = "264ef394656c39d15d70ad373f37b7743a7a31be";
  const releasedTree = "4294cc09b3fb22b03e71eba5890e4b330e912ef3";
  assert.ok(guide.includes(releasedRef));
  const guide140 = new URL("./fixtures/first-node-csv-worker-1.4.0.txt", import.meta.url);
  const ref140 = "3ef71ca704c01729cf5f52e17029252ef7c1c2fc";
  assert.ok(guide.includes(ref140));
  const old = installed(guide140, ref140, "ce0a4a839e56888114d9c560313fcd58211ee9f5", true);
  const guide150 = new URL("./fixtures/first-node-csv-worker-1.5.0.txt", import.meta.url);
  const ref150 = "b96c2c8d94c9c7cdaf73ae0279e6864da6e80b3a";
  assert.ok(guide.includes(ref150));
  const from150 = installed(guide150, ref150, "30c26e858cdd2ab0964edb6592fced5d1ee8e63c", true);
  const guide160 = new URL("./fixtures/first-node-csv-worker-1.6.0.txt", import.meta.url);
  const ref160 = "6f426ade07cccdab13e992e48a5dd99c4f54a741";
  assert.ok(guide.includes(ref160));
  const from160 = installed(guide160, ref160, "ccfaa43df58a09b5ba8cab2898fda323058fa9f9", true);
  const guide161 = new URL("./fixtures/first-node-csv-worker-1.6.1.txt", import.meta.url);
  const ref161 = "d92ffdf158c1d4b8489da6ce2666380d10ac131e";
  assert.ok(guide.includes(ref161));
  const from161 = installed(guide161, ref161, "a11129137db4ff0e8e84553c3ce23b20880106d2", true);
  const guide170 = new URL("./fixtures/first-node-csv-worker-1.7.0.txt", import.meta.url);
  const tree170 = "8f6786ca34f44d93efc0f5d28a2f237bdbf827d3";
  const ref170 = "dc3d891089a99230e4cf12d26c458ae566381e9a";
  assert.ok(guide.includes(ref170));
  const from170 = installed(guide170, ref170, tree170, true);
  const guide180 = new URL("./fixtures/first-node-csv-worker-1.8.0.txt", import.meta.url);
  const tree180 = "20ab9ca14921ef894c9544de1e97b4e09fc3d788";
  const ref180 = "3a580cbc86d1ae1593cc221f2b6396f962a45d27";
  assert.ok(guide.includes(ref180));
  const from180 = installed(guide180, ref180, tree180, true);
  const tree190 = "16da1ae796b3bdf19b6338dd43a9ec41b4386c11";
  const from190 = installed(releasedNode, ref190, tree190, true);
  assert.ok(guide.includes('"$skill@' + ref190 + '"'));
  const currentTree = "405269fed826745f7ea31188d0f714c23eab8a2e";
  const current = installed(pinnedNode, rev, currentTree, true);
  const tagged = installed(pinnedNode, tagRef, currentTree);
  const priorTagged = installed(pinnedNode, oldTag, currentTree);
  writeFileSync(file, installed(pinnedNode, ref190, tree190, true));
  assert.notEqual(run(name + "@" + ref190).status, 0, "New bytes must fail under the 1.9.0 pin");
  writeFileSync(file, installed(releasedNode, rev, currentTree, true));
  assert.notEqual(run(selected).status, 0, "Old bytes must fail under the new pin");
  writeFileSync(file, installed(file, ref180, tree180, true));
  assert.notEqual(run(name + "@" + ref180).status, 0, "The updated guide cannot stand in for 1.8.0");
  writeFileSync(file, installed(file, ref170, tree170, true));
  assert.notEqual(run(name + "@" + ref170).status, 0, "The invoice guide cannot stand in for 1.7.0");
  writeFileSync(file, from161.replace("first-worker@0.6.1", "first-worker@0.7.0"));
  assert.match(run(name + "@" + ref161).stderr, /differs from/);
  writeFileSync(file, from160.replace("first-worker@0.6.0", "first-worker@0.6.1"));
  assert.match(run(name + "@" + ref160).stderr, /differs from/);
  writeFileSync(file, from150.replace("first-worker@0.5.0", "first-worker@0.6.0"));
  assert.match(run(name + "@" + ref150).stderr, /differs from/);
  writeFileSync(file, old.replace("first-worker@0.4.0", "first-worker@0.5.0"));
  assert.match(run(name + "@" + ref140).stderr, /differs from/);
  writeFileSync(file, installed(file, releasedRef, releasedTree, true));
  assert.notEqual(run(name + "@" + releasedRef).status, 0);
  writeFileSync(file, from170.replace("first-worker@0.7.0", "first-worker@0.6.1"));
  assert.match(run(name + "@" + ref170).stderr, /differs from/);
  writeFileSync(file, from180.replace("first-worker@0.8.0", "first-worker@0.7.0"));
  assert.match(run(name + "@" + ref180).stderr, /differs from/);
  writeFileSync(file, from190.replace("first-worker@0.8.1", "first-worker@0.8.0"));
  assert.match(run(name + "@" + ref190).stderr, /differs from/);
  writeFileSync(file, current.replace("first-worker@0.9.0", "first-worker@0.8.1"));
  assert.match(run(selected).stderr, /differs from/);
  // New contents with the old pin and tree must still be rejected.
  writeFileSync(file, installed(guide140, previousRef, pinnedTree, true));
  assert.notEqual(run(name + "@" + previousRef).status, 0);
  const tree = "cdd892107764604ecbd5835b84d93f368ba1a4f0";
  for (const [selector, text] of [
    [name, installed(previous, "fec546c12838c6d315748eb86bcc35762f2ba2db", tree)],
    [name + "@skills-v1.0.1", installed(previous, "refs/tags/skills-v1.0.1", tree)],
    [name + "@" + previousRef, installed(pinned, previousRef, pinnedTree, true)],
    [name + "@" + releasedRef, installed(released, releasedRef, releasedTree, true)],
    [name + "@" + ref140, old],
    [name + "@" + ref150, from150],
    [name + "@" + ref160, from160],
    [name + "@" + ref161, from161],
    [name + "@" + ref170, from170],
    [name + "@" + ref180, from180],
    [name + "@" + ref190, from190],
    [selected, current],
  ]) {
    writeFileSync(file, text);
    const result = run(selector);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /github-copilot first-node-csv-worker matches/);
    assert.notEqual(run(selector === selected ? name : selected).status, 0);
    writeFileSync(file, text.replace("github-ref:", "github-tag:"));
    assert.match(run(selector).stderr, /differs from/);
  }
  writeFileSync(file, current);
  checkTagCopy(file, run, name, selected, tagged, guide);
  checkTagCopy(file, run, name, selected, priorTagged, guide, oldTag);
  writeFileSync(file, current);
  // A verified GitHub CLI install can coexist with different bytes under .github.
  const native = join(project, ".github", "skills", name, "SKILL.md");
  const listed = (path, ...args) => copilotList(project, [{ name, path, source: "project", enabled: true }], ...args);
  cpSync(guide170, native);
  assert.equal(run(selected).status, 0);
  assert.match(listed(native).stderr, /different worker guide/);
  assert.equal(listed(file).status, 0);
  cpSync(releasedNode, native);
  assert.notEqual(listed(native).status, 0);
  assert.equal(listed(native, ref190).status, 0);
  writeFileSync(file, from190);
  assert.equal(listed(file, ref190).status, 0);
  assert.notEqual(listed(file).status, 0);
  writeFileSync(file, current);
  cpSync(pinnedNode, native);
  assert.equal(listed(native).status, 0);
  // The two releases have identical source bytes and different GitHub metadata.
  const tag = "skills-v1.11.0";
  assert.notEqual(listed(native, tag).status, 0);
  writeFileSync(file, tagged);
  assert.equal(listed(file, tag).status, 0);
  assert.notEqual(listed(file, "skills-v1.10.0").status, 0);
  assert.notEqual(listed(file).status, 0);
  writeFileSync(file, tagged.replace("github-ref:", "github-tag:"));
  assert.notEqual(listed(file, tag).status, 0);
  writeFileSync(file, priorTagged);
  assert.equal(listed(file, "skills-v1.10.0").status, 0);
  writeFileSync(file, current);
  writeFileSync(native, readFileSync(native, "utf8").replace("first-worker@0.9.0", "first-worker@0.8.1"));
  assert.match(listed(native).stderr, /different worker guide/);
  checkClientCopies(project, run, name, selected);
  for (const client of ["cursor", "opencode"]) {
    const result = run(selected, [client]);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(result.stdout.includes(client + " " + name + " matches"));
    assert.match(run(undefined, [client]).stderr, /Use --offline/);
  }
  assert.match(run(selected, ["cursor", "opencode"]).stderr, /one client per directory/);
  writeFileSync(file, current.replace("github-pinned:", "github-edited:"));
  assert.match(run(selected).stderr, /differs from/);
  assert.match(check(t, "github-copilot", "codex").run(name).stderr, /one client per directory/);
});

test("check only raw Django guides at the selected project paths", t => {
  const { project, run } = check(t, "codex");
  const verifyDjango = () => spawnSync(process.execPath,
    [verify, "--offline", "--django-source", project, "codex", "claude-code"], { encoding: "utf8" });
  const result = verifyDjango();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /codex first-django-worker matches/);
  assert.match(result.stdout, /claude-code first-django-worker matches/);
  assert.match(result.stdout, /first-django-worker sha256:[a-f0-9]{64} local/);
  assert.notEqual(run("first-django-worker").status, 0);

  const dir = join(project, ".claude", "skills", "first-django-worker");
  const file = join(dir, "SKILL.md");
  const original = readFileSync(file);
  cpSync(guide156("first-django-worker"), file);
  assert.notEqual(verifyDjango().status, 0);
  cpSync(guide150("first-django-worker"), file);
  assert.notEqual(verifyDjango().status, 0);
  const changed = Buffer.from(original);
  changed[0] ^= 1;
  writeFileSync(file, changed);
  assert.match(verifyDjango().stderr, /differs from/);
  rmSync(file);
  writeFileSync(join(dir, "guide.md"), original);
  assert.match(verifyDjango().stderr, /one regular SKILL.md/);
});

test("an existing Next.js reports page can keep its URL", () => {
  const name = "first-postgres-worker";
  const current = readFileSync(new URL("../skills/" + name + "/SKILL.md", import.meta.url), "utf8");
  const previous = readFileSync(guide147(name), "utf8");
  assert.ok(previous.includes("first-worker@0.43.0 --init --postgres --nextjs"));
  const manual = readFileSync(guide150(name), "utf8");
  assert.ok(manual.includes("first-worker@0.49.0 --init --postgres --nextjs"));
  const released = readFileSync(guide151(name), "utf8");
  assert.ok(released.includes("first-worker@0.70.0 --plan-next-report"));
  assert.ok(released.includes("first-worker@0.70.0 --init --postgres --nextjs"));
  const fitted = readFileSync(guide152(name), "utf8");
  assert.ok(fitted.includes("first-worker@0.71.0 --plan-next-report"));
  assert.ok(fitted.includes("first-worker@0.71.0 --init --postgres --nextjs --fit-app"));
  const prior = readFileSync(guide165(name), "utf8");
  assert.ok(prior.includes("first-worker@0.73.0 --plan-next-report --json"));
  assert.ok(prior.includes("first-worker@0.71.0 --init --postgres --nextjs --fit-app"));

  const cli = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1";
  const start = current.indexOf("## Add the files for a separate report queue");
  const plan = current.indexOf("\n" + cli + " --plan-next-report --json\n");
  const init = current.indexOf("`" + cli + " --init --postgres --nextjs --fit-app`");
  assert.ok(start > 0 && plan > start && init > plan);
  assert.match(current.slice(start, plan), /Existing `postgres-worker\/`[?] Skip setup.*\n\n.*package serving the page/);
  assert.doesNotMatch(current, /first-worker@0\.(71|73)\.0 /);
  const decision = current.slice(plan, init);
  for (const field of ["schemaVersion: 1", "stop: true", "setupAuthorized: false", "ok: true",
    'workerStatus: "missing"', "Omit `--json` for text", "Skip setup on `existing`", "text `found`",
    "Keep the worker, path and database", "REFUSED_", "Even on exit 0, stop after review", "After approval"]) {
    assert.ok(decision.includes(field), field);
  }
  assert.match(decision, /PLAN_REPORTS[\s\S]*PLAN_API_REPORTS/);
  assert.match(decision, /app\/\(team\)\/reports\/page\.tsx.*app\/\(team\)\/feed\.xml\/route\.ts.*PLAN_API_REPORTS.*`src\/`/);
  assert.ok(current.includes("src/app/api/reports/[[...path]]/route.ts"));
  const recovery = current.slice(0, current.indexOf("## Check the fit"));
  assert.match(recovery, /orderReport\(id, month\)\.confirm\(\).*GET by ID alone cannot verify the month/);
  assert.match(recovery, /202 `pending`.*Retry-After.*GET the `Location` path/);
  assert.ok(Buffer.byteLength(current) + 334 <= 32768);
  assert.ok(current.includes("/api/reports") && current.includes("src/app/"));
  assert.ok(current.includes("reportPath"));
  const offline = readFileSync(new URL("../docs/offline-skills.md", import.meta.url), "utf8");
  assert.ok(offline.includes("POST /api/reports/requests/confirm"));
});

test("check only raw PostgreSQL guides at the selected project paths", t => {
  const { project, run } = check(t, "codex");
  const name = "first-postgres-worker";
  const verifyPostgres = () => spawnSync(process.execPath,
    [verify, "--offline", "--postgres-source", project, "codex", "claude-code"], { encoding: "utf8" });
  const result = verifyPostgres();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /codex first-postgres-worker matches/);
  assert.match(result.stdout, /claude-code first-postgres-worker matches/);
  assert.notEqual(run(name).status, 0);

  const file = join(project, ".claude", "skills", name, "SKILL.md");
  const changed = readFileSync(file);
  cpSync(guide165(name), file);
  assert.notEqual(verifyPostgres().status, 0);
  cpSync(guide155(name), file);
  assert.notEqual(verifyPostgres().status, 0);
  cpSync(guide152(name), file);
  assert.notEqual(verifyPostgres().status, 0);
  cpSync(guide151(name), file);
  assert.notEqual(verifyPostgres().status, 0);
  cpSync(guide150(name), file);
  assert.notEqual(verifyPostgres().status, 0);
  cpSync(guide143(name), file);
  assert.notEqual(verifyPostgres().status, 0);
  cpSync(guide142(name), file);
  assert.match(verifyPostgres().stderr, /claude-code first-postgres-worker changed size/);
  changed[0] ^= 1;
  writeFileSync(file, changed);
  assert.match(verifyPostgres().stderr, /differs from/);
});

test("the TypeScript guide checks one independent answer before introducing a queue", () => {
  const guide = readFileSync(new URL("../skills/first-typescript-worker/SKILL.md", import.meta.url), "utf8");
  assert.ok(Buffer.byteLength(guide) + 334 <= 32768);
  const [start, trial] = guide.split("### Check the report without a queue\n");
  assert.match(start, /#check-the-example-files\) and stop[\s\S]*confirm report-1[\s\S]*## Start fresh/);
  assert.ok(start.includes("'[50,75,125]' > worker-sample.json"));
  const example = trial.split("### 2. Review without running it\n")[0];
  const answer = JSON.stringify({ count: 3, total: 250 });
  assert.ok(example.includes("'" + answer + "' > expected.json"));
  for (const flag of ["stagingAuthorized", "submissionAuthorized"]) assert.ok(example.includes('"' + flag + '":false'));
  assert.ok(example.includes('`"inlineBytes":' + Buffer.byteLength(answer) + '`'));
  const cli = "npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 ";
  const args = " './src/report.mts#buildReport' measure expected.json";
  const limit = " --timeout-seconds 120 < worker-sample.json";
  assert.deepEqual(example.split("\n").filter(line => /^(npx |node )/.test(line)), [
    cli.replace(" --offline", "") + "--plan-example" + args + limit,
    cli + "--stage-example" + args + " review" + limit,
    cli + "--check-example" + args + " review" + limit,
    cli + "--compare-job review" + limit,
  ]);
  assert.match(example, /--plan-example[\s\S]*"answerSource":"expected-file"[\s\S]*separate approval to write[\s\S]*--stage-example/);
  assert.match(example, /--check-example[\s\S]*Stop here[\s\S]*shasum -a 256[\s\S]*separate approval to execute[\s\S]*--compare-job/);
  assert.ok(example.includes('{"mode":"local","matchesSavedResult":true,"job":"measure"}'));
  assert.match(example, /digest staged from `expected\.json`[\s\S]*no worker receipt/);
});

test("the TypeScript guide checks the original request before running a new function", () => {
  const guide = readFileSync(new URL("../skills/first-typescript-worker/SKILL.md", import.meta.url), "utf8");
  const [before, after] = guide.split("### Check the report without a queue\n");
  const saved = after.split("### 2. Review without running it\n")[1];
  const calls = (before + saved).split("\n").filter(line => /^(npx |node first-job\/worker\.mjs )/.test(line));
  const worker = "node first-job/worker.mjs ";
  const input = " < worker-sample.json";
  assert.equal(calls[0], worker + "confirm report-1" + input);
  const entry = "'./src/report.mts#buildReport'";
  assert.ok(calls[1].endsWith("--try-function " + entry + input));
  assert.doesNotMatch(calls[1], /--run-trusted|--init/);
  assert.equal(calls[2], calls[1].slice(0, -input.length) + " --run-trusted --timing --timeout-ms 120000" + input);
  assert.ok(calls[3].endsWith("--init --from " + entry));
  const cli = "npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 ";
  assert.ok(calls.slice(1, 4).every(call => call.startsWith(cli.replace(" --offline", ""))));
  assert.ok(saved.includes('`"inlineBytes":' + Buffer.byteLength(JSON.stringify({ count: 3, total: 250 })) + '`'));
  assert.ok(saved.includes('`"stagingAuthorized":false`') && saved.includes('`"submissionAuthorized":false`'));
  const review = '"${report_dir:?}/review" --timeout-seconds 120' + input;
  assert.deepEqual(calls.slice(4), [
    worker + "check-module",
    worker + "request report-1" + input,
    worker + "work-checked report-1 --timeout-ms 120000" + input,
    worker + "result-checked report-1" + input,
    cli + "--plan-stage report-1 measure --timeout-seconds 120" + input,
    cli + "--stage-job report-1 measure " + review,
    cli + "--check-stage report-1 measure " + review,
    cli + "--compare-job " + review,
  ]);
});

test("check the indexed TypeScript guide at just the selected project paths", t => {
  const { project, run } = check(t, "codex");
  const name = "first-typescript-worker";
  const file = join(project, ".claude", "skills", name, "SKILL.md");
  const index = JSON.parse(readFileSync(new URL("../skills/index.json", import.meta.url), "utf8"));
  const version = createHash("sha256").update(readFileSync(file)).digest("hex");
  assert.deepEqual(index.skills.filter(item => item.name === name), [{ name, version, files: ["SKILL.md"] }]);

  const raw = (...clients) => spawnSync(process.execPath,
    [verify, "--offline", "--typescript-source", project, ...clients], { encoding: "utf8" });
  editSameSize(join(project, ".agents", "skills", "first-node-csv-worker", "SKILL.md"));
  const result = raw("codex", "claude-code");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /codex first-typescript-worker matches/);
  assert.match(result.stdout, /claude-code first-typescript-worker matches/);
  assert.ok(result.stdout.includes(name + " sha256:" + version + " local"));
  assert.notEqual(run(name).status, 0);
  assert.notEqual(run(name + "@skills-v1.60.0").status, 0);

  editSameSize(file);
  assert.equal(raw("codex").status, 0);
  assert.match(raw("codex", "claude-code").stderr, /claude-code first-typescript-worker differs/);
  writeFileSync(join(project, ".agents", "skills", name, "extra.md"), "");
  assert.match(raw("codex").stderr, /first-typescript-worker should contain one regular SKILL.md/);
});

test("check only the selected raw JavaScript guides and reject unreviewed installs", t => {
  const { project, run } = check(t, "codex");
  const name = "first-javascript-worker";
  const shared = join(project, ".agents", "skills", name);
  const file = join(project, ".claude", "skills", name, "SKILL.md");
  const raw = (...clients) => spawnSync(process.execPath,
    [verify, "--offline", "--javascript-source", project, ...clients], { encoding: "utf8" });
  editSameSize(join(project, ".agents", "skills", "first-typescript-worker", "SKILL.md"));
  const result = raw("codex", "claude-code");
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.stdout.trim().split("\n"), [
    "codex first-javascript-worker matches",
    "claude-code first-javascript-worker matches",
    name + " sha256:" + sha256(readFileSync(file)) + " local",
  ]);
  for (const selector of [name, name + "@" + ref168, name + "@skills-v1.68.0"]) {
    const rejected = run(selector);
    assert.notEqual(rejected.status, 0);
    assert.match(rejected.stderr, /Use --offline/);
    assert.equal(rejected.stdout, "");
  }
  assert.match(raw("grok").stderr, /Use --offline/);
  editSameSize(file);
  assert.equal(raw("codex").status, 0);
  assert.match(raw("claude-code").stderr, /claude-code first-javascript-worker differs/);
  cpSync(new URL("../skills/LICENSE", import.meta.url), join(shared, "LICENSE"));
  assert.match(raw("codex").stderr, /codex first-javascript-worker should contain one regular SKILL.md/);
});

test("OpenCode checks the JavaScript copy against the reviewed source and project paths", t => {
  const { project } = check(t);
  const name = "first-javascript-worker";
  const file = join(project, ".agents", "skills", name, "SKILL.md");
  const script = join(project, "examples", "verify-skills.mjs");
  const reviewed = join(project, "skills", name, "SKILL.md");
  cpSync(verify, script);
  cpSync(file, reviewed);
  const raw = (...clients) => spawnSync(process.execPath,
    [script, "--offline", "--javascript-source", project, ...clients], { encoding: "utf8" });
  const clean = raw("opencode");
  assert.equal(clean.status, 0, clean.stderr);
  assert.match(clean.stdout, /opencode first-javascript-worker matches/);
  assert.match(raw("opencode", "codex").stderr, /one client per directory/);

  const native = join(project, ".opencode", "skills", name + ".md");
  cpSync(file, native);
  const conflict = raw("opencode");
  assert.match(conflict.stderr, /OpenCode V2 may load another skill.*first-javascript-worker/);
  assert.equal(conflict.stdout, "");
  rmSync(native);

  // Matching edits to the checkout and project must still fail the pinned source check.
  editSameSize(file);
  editSameSize(reviewed);
  const changed = raw("opencode");
  assert.notEqual(changed.status, 0);
  assert.match(changed.stderr, /first-javascript-worker guide source changed/);
  assert.equal(changed.stdout, "");
});

test("the Python guide checks the original trial before running a separate example", () => {
  const guide = readFileSync(new URL("../skills/first-python-worker/SKILL.md", import.meta.url), "utf8");
  const calls = guide.replace(/\\\n +/g, "").split("\n").filter(line => line.startsWith("python3 "));
  const helper = '"$src/own_calculation/trial.py"';
  const example = '"$src/rank_report/score.py" "$src/own_calculation/ranks.json" rank-trial';
  assert.deepEqual(calls, [
    "python3 -ISB " + helper + ' check "$module" "$case" "$trial"',
    "python3 -IB " + helper + " run " + example,
    "python3 -ISB " + helper + " check " + example,
  ]);
});

test("check the indexed Python guide at just the selected project paths", t => {
  const { project, run } = check(t, "codex");
  const name = "first-python-worker";
  const file = join(project, ".claude", "skills", name, "SKILL.md");
  const index = JSON.parse(readFileSync(new URL("../skills/index.json", import.meta.url), "utf8"));
  const version = createHash("sha256").update(readFileSync(file)).digest("hex");
  assert.deepEqual(index.skills.filter(item => item.name === name), [{ name, version, files: ["SKILL.md"] }]);

  const raw = (...clients) => spawnSync(process.execPath,
    [verify, "--offline", "--python-source", project, ...clients], { encoding: "utf8" });
  editSameSize(join(project, ".agents", "skills", "first-fastapi-worker", "SKILL.md"));
  const result = raw("codex", "claude-code");
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.stdout.trim().split("\n"), [
    "codex first-python-worker matches",
    "claude-code first-python-worker matches",
    name + " sha256:" + version + " local",
  ]);
  assert.notEqual(run(name).status, 0);
  assert.notEqual(run(name + "@skills-v1.63.0").status, 0);

  editSameSize(file);
  assert.equal(raw("codex").status, 0);
  assert.match(raw("claude-code").stderr, /claude-code first-python-worker differs/);
  writeFileSync(join(project, ".agents", "skills", name, "extra.md"), "");
  assert.match(raw("codex").stderr, /codex first-python-worker should contain one regular SKILL.md/);
});

test("check the Git-pinned Python copy and its lock without a checkout", t => {
  const { project } = check(t);
  const script = join(project, "verify-skills.mjs");
  cpSync(verify, script);
  const name = "first-python-worker";
  const lock = join(project, "skills-lock.json");
  // Direct project copy from skills@1.12.2. No package.json declaration.
  const row = {
    source: "primitivesystemsdev/examples", sourceType: "github", installMode: "copy",
    skillPath: "skills/" + name + "/SKILL.md", ref: ref164, commit: ref164,
    computedHash: "917df96f7624a936bb63aab27164c2bfa3daec68cae9efb777cc53637d41f7d0",
  };
  const save = (change = {}) => writeFileSync(lock, JSON.stringify({
    version: 2, skills: { [name]: { ...row, ...change }, unrelated: {} },
  }));
  const run = (ref = ref164, client = "codex") => spawnSync(process.execPath,
    [script, "--offline", "--python-git", ".", ref, client], { encoding: "utf8", cwd: project });
  assert.match(run().stderr, /Expected a regular skills-lock/);
  save();
  for (const client of ["codex", "claude-code"]) {
    const result = run(ref164, client);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout.trim(), client + " " + name + " matches skills-lock.json and commit " + ref164);
  }
  assert.notEqual(run("skills-v1.64.0").status, 0);
  assert.notEqual(run(ref163).status, 0);
  save({ ref: ref168, commit: ref168 });
  for (const client of ["codex", "claude-code"]) {
    assert.equal(run(ref168, client).status, 0);
    assert.match(run(ref164, client).stderr, /pinned worker source/);
  }
  assert.notEqual(run("skills-v1.68.0").status, 0);
  save();
  for (const change of [{ commit: ref163 }, { ref: ref163 }, { source: "other/examples" },
    { sourceType: "well-known" }, { skillPath: "other/SKILL.md" }, { installMode: "symlink" }, { via: "." }]) {
    save(change);
    const result = run();
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /pinned worker source/);
  }
  save({ computedHash: "0".repeat(64) });
  assert.match(run().stderr, /differs from skills-lock/);
  save();
  editSameSize(join(project, ".agents", "skills", name, "SKILL.md"));
  assert.match(run().stderr, /differs from the reviewed file/);
  writeFileSync(lock, '{"private-value"');
  const invalid = run();
  assert.match(invalid.stderr, /Invalid JSON in skills-lock/);
  assert.doesNotMatch(invalid.stderr, /private-value/);
  rmSync(lock);
  symlinkSync(script, lock);
  assert.match(run().stderr, /Expected a regular skills-lock/);
});

test("OpenCode checks the Python guide path and its pinned source", t => {
  const { project } = check(t, "opencode");
  const name = "first-python-worker";
  const file = join(project, ".agents", "skills", name, "SKILL.md");
  // Keep the reviewed source separate from the project copy, even when both change.
  const script = join(project, "examples", "verify-skills.mjs");
  const reviewed = join(project, "skills", name, "SKILL.md");
  cpSync(verify, script);
  cpSync(file, reviewed);
  const raw = (...clients) => spawnSync(process.execPath,
    [script, "--offline", "--python-source", project, ...clients], { encoding: "utf8" });
  const clean = raw("opencode");
  assert.equal(clean.status, 0, clean.stderr);
  assert.match(clean.stdout, /opencode first-python-worker matches/);
  assert.match(raw("opencode", "codex").stderr, /one client per directory/);

  const native = join(project, ".opencode", "skills", name + ".md");
  cpSync(file, native);
  const conflict = raw("opencode");
  assert.notEqual(conflict.status, 0);
  assert.match(conflict.stderr, /OpenCode V2 may load another skill.*first-python-worker/);
  assert.doesNotMatch(conflict.stdout, /matches/);
  assert.equal(raw("codex").status, 0);
  rmSync(native);

  editSameSize(file);
  assert.match(raw("opencode").stderr, /opencode first-python-worker differs/);
  editSameSize(reviewed);
  const changed = raw("opencode");
  assert.notEqual(changed.status, 0);
  assert.match(changed.stderr, /first-python-worker guide source changed/);
  assert.doesNotMatch(changed.stdout, /matches/);
});

test("check only raw Pydantic AI guides at the selected project paths", t => {
  const { project, run } = check(t, "codex");
  const name = "first-pydantic-ai-worker";
  const verifyPydantic = (script = verify) => spawnSync(process.execPath,
    [script, "--offline", "--pydantic-source", project, "codex", "claude-code"], { encoding: "utf8" });
  const result = verifyPydantic();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /codex first-pydantic-ai-worker matches/);
  assert.match(result.stdout, /claude-code first-pydantic-ai-worker matches/);
  assert.match(result.stdout, /first-pydantic-ai-worker sha256:9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc local/);
  assert.notEqual(run(name).status, 0);

  const dir = join(project, ".claude", "skills", name);
  const file = join(dir, "SKILL.md");
  const original = readFileSync(file);
  const changed = Buffer.from(original);
  changed[0] ^= 1;
  writeFileSync(file, changed);
  assert.match(verifyPydantic().stderr, /differs from/);
  writeFileSync(file, original);
  writeFileSync(join(dir, "extra.md"), "Unexpected file\n");
  assert.match(verifyPydantic().stderr, /one regular SKILL.md/);
  rmSync(join(dir, "extra.md"));

  // Run a copied verifier so its reviewed source can change without touching the repository.
  const script = join(project, "examples", "verify-skills.mjs");
  const reviewed = join(project, "skills", name, "SKILL.md");
  cpSync(verify, script);
  cpSync(file, reviewed);
  assert.equal(verifyPydantic(script).status, 0);
  // Matching copies must not hide a source that differs from the pinned digest.
  for (const path of [reviewed, file, join(project, ".agents", "skills", name, "SKILL.md")]) writeFileSync(path, changed);
  assert.match(verifyPydantic(script).stderr, /guide source changed/);
});

const releasedCalculation = new URL("./fixtures/first-fastapi-worker-c0c9886.txt", import.meta.url);

test("new FastAPI installs use the extension that preserves a sibling module", () => {
  const guide = readFileSync(new URL("../skills/first-fastapi-worker/SKILL.md", import.meta.url), "utf8");
  const repo = "primitivesystemsdev/gh-fastapi-worker";
  const previous = readFileSync(guide151("first-fastapi-worker"), "utf8");
  const commit = "6f191e4610bb060353eecd8ae3aa384805eccc94";
  assert.ok(previous.includes("git+https://github.com/" + repo + "@" + commit + "' primitive-fastapi-worker demo"));
  assert.ok(previous.includes("gh extension install " + repo + " --pin v1.7.1"));
  assert.ok(previous.includes("v1.7.0 (`ce1f8237`)"));
  const prior = readFileSync(guide152("first-fastapi-worker"), "utf8");
  assert.ok(prior.includes("gh extension install " + repo + " --pin v1.11.0"));
  assert.ok(prior.includes("primitive_fastapi_forecast_demo-0.0.9-py3-none-any.whl"));
  const uvx = "7edcb5689744ee44728e74a694b26f3cc798b474";
  assert.ok(guide.includes("git+https://github.com/" + repo + "@" + uvx + "' primitive-fastapi-worker demo"));
  assert.ok(guide.includes("gh extension install " + repo + " --pin v1.12.0"));
  assert.ok(guide.includes(repo + "/blob/d05e0dd3f2b34780061a9a15c0b0a8937310ab74/README.md#install"));
  assert.ok(guide.includes("return Jobs(database).work_approved(owner, key, revision, batch)"));
  const wheel = guide.split("#### Generate the router from a wheel")[1].split("report_jobs --app-jobs")[0];
  assert.match(wheel, /Stop if creating or copying .+ could hide `report_jobs\.py`/);
});

test("the FastAPI guide checks saved downloads and verifies the offline replay before running it", () => {
  const guide = readFileSync(new URL("../skills/first-fastapi-worker/SKILL.md", import.meta.url), "utf8");
  const [recovery, sample] = guide.split("## Run the sample");
  for (const flag of ["--confirm 1:march", "--check-download march.json", "--check-csv march.csv"]) {
    assert.ok(recovery.includes(flag));
  }
  const digest = "4bbc07def83fcdde41c10fa417f2ecc116cf2d975f4af9689a7de8a352aac86d";
  assert.ok(sample.includes(digest + " report-workers.pyz | shasum -a 256 -c - &&\n  python3 -ISB report-workers.pyz --example"));
  assert.ok(sample.includes('"firstOnTimeSlots":3'));
});

test("the two FastAPI invoice setups run the same private download check", () => {
  const guide = readFileSync(new URL("../skills/first-fastapi-worker/SKILL.md", import.meta.url), "utf8");
  const demo = guide.split("### Download an invoice CSV")[1].split("\n### ")[0];
  const wheel = "primitive_fastapi_forecast_demo-0.0.10-py3-none-any.whl";
  const hash = "341f5694b53f8664edc27644a947001ac5b091ca775d064b2d9c2d91952817e5";
  assert.ok(demo.startsWith("\n\nExisting queue? Skip setup."));
  assert.ok(demo.includes("gh fastapi-worker init-invoice-csv"));
  assert.ok(demo.includes("python-worker-27d71644/" + wheel));
  assert.ok(demo.includes("wheel=" + wheel) && demo.includes(hash));
  assert.ok(demo.includes("invoice-demo --invoice-csv"));
  assert.equal(demo.split("python3 -EsB -m unittest -v check_invoice_csv").length - 1, 2);
  const previous = readFileSync(guide153("first-fastapi-worker"), "utf8");
  const router = previous.split("#### Generate the router from a wheel")[1].split("report_jobs --app-jobs")[0];
  assert.ok(router.includes("wheel=" + wheel) && router.includes(hash));
});

test("the FastAPI sales guide checks the edited function with its own known answer", () => {
  const guide = readFileSync(new URL("../skills/first-fastapi-worker/SKILL.md", import.meta.url), "utf8");
  const router = guide.split("#### Generate the router from a wheel")[1].split("#### Finish one approved report")[0];
  const wheel = "primitive_fastapi_forecast_demo-0.0.15-py3-none-any.whl";
  assert.ok(router.includes("python-worker-1d814551/" + wheel));
  assert.ok(router.includes("wheel=" + wheel));
  assert.ok(router.includes("9814e2fb9664769cce2234b2c0383c844ff5b0301ebc3c2bc00a6d50e0f91c35"));
  assert.ok(router.includes("report_jobs --app-jobs"));
  assert.ok(router.includes("from report_jobs.test_jobs import check_calculation"));
  assert.ok(router.includes('check_calculation(Sales, {"amounts":[17,23]}, {"total":40})'));
  assert.ok(Buffer.byteLength(guide) + 334 <= 32768);
  assert.ok(guide.split("## Run the sample")[0].includes('inputSha256` to SHA-256 of `{"amounts":[17,23]}`'));
  assert.match(router, /test ! -e trial[.]json && test ! -L trial[.]json && mkdir -m 700 trial[.]started && python3 -EsB[\s\S]*asyncio[.]wait_for[(]test, 120[)][\s\S]*open[(]"trial[.]json", "x"[)]/);
  assert.ok(router.includes("json.dump(receipt, out)"));
  assert.match(guide.split("## Run the sample")[0], /trial[.]started.*unknown.*Never rerun/);
});

test("the FastAPI HTTP calculation stops on incomplete setup before offering a fresh wheel", () => {
  const guide = readFileSync(new URL("../skills/first-fastapi-worker/SKILL.md", import.meta.url), "utf8");
  const http = guide.split("### Run your own function")[1].split("### Try one batch without HTTP")[0];
  const [recovery, setup] = http.split("For new jobs,");
  assert.ok(recovery.includes("If first startup was interrupted, stop even on `ready`"));
  assert.ok(recovery.includes("Never approve or use `--recover` to fix setup"));
  assert.ok(recovery.includes("#recover-without-a-second-request"));
  const wheel = "primitive_fastapi_forecast_demo-0.0.12-py3-none-any.whl";
  assert.ok(setup.includes("/releases/download/python-worker-94b13c8f/" + wheel));
  assert.ok(setup.includes("wheel=" + wheel));
  assert.ok(setup.includes("c665c846de26ef6bf7d94f356f125faaeb527d62a30742a388c83ee090ac0bd2"));
  assert.ok(setup.includes('primitive-forecast-init my-worker --calculation'));
  assert.match(setup, /Submit once after developer approval.*Check the receipt before pickup/);
});

test("the FastAPI batch guide stops after interrupted preparation even with a ready receipt", () => {
  const guide = readFileSync(new URL("../skills/first-fastapi-worker/SKILL.md", import.meta.url), "utf8");
  const batch = guide.split("### Try one batch without HTTP")[1].split("### Run the stock forecast")[0];
  const [setup, recovery] = batch.split("#### Recover a batch reply");
  assert.ok(setup.includes("/releases/download/python-batch-fd581809/first-python-batch.zip"));
  assert.ok(setup.includes("'8cdaeef76607528f59d4707e7dfe33991bbdd9e341f00a73bc966911ae71dff0' first-python-batch.zip | shasum -a 256 -c -"));
  assert.ok(setup.includes("Stop for explicit approval."));
  assert.ok(recovery.includes("Keep the original folder and `calculation.sqlite`"));
  assert.match(recovery, /`python3 -EBS -m first_worker receipt`.*A receipt grants no approval[.]/);
  assert.ok(recovery.includes("If `prepare` was interrupted, stop."));
  assert.doesNotMatch(recovery, /run_batch[.]py (prepare|approve)/);
});

test("check the FastAPI router source separately from installed GitHub copies", t => {
  const { project } = check(t);
  const run = () => spawnSync(process.execPath,
    [verify, "--offline", "--fastapi-source", project, "codex", "claude-code"], { encoding: "utf8" });
  const file = join(project, ".agents", "skills", "first-fastapi-worker", "SKILL.md");
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /codex first-fastapi-worker matches/);
  assert.match(result.stdout, /claude-code first-fastapi-worker matches/);
  writeFileSync(file, readFileSync(file, "utf8").replace("--app-jobs", "--app-jobx"));
  assert.match(run().stderr, /differs from/);
  cpSync(releasedCalculation, file);
  assert.notEqual(run().status, 0);
  cpSync(guide140("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide141("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide162("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide159("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide158("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide156("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide154("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide153("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide152("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide151("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide149("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide146("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide112("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide113("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide119("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide127("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide126("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
  cpSync(guide121("first-fastapi-worker"), file);
  assert.notEqual(run().status, 0);
});

test("verify the FastAPI guide and its pinned GitHub metadata", (t) => {
  const { dir, run, project } = check(t, "codex");
  const name = "first-fastapi-worker";
  const file = join(dir, "..", name, "SKILL.md");
  const guide = readFileSync(new URL("../docs/plugins.md", import.meta.url), "utf8");
  const rev = "c0c98865c6935b6dadf50b9fca12bc23000b610f";
  const selected = name + "@" + rev;
  assert.notEqual(run(selected).status, 0, "An unpinned copy must not pass");
  const render = (path, ref, tree, pin = true) => githubInstall(name, path, ref, tree, pin);
  const previous = new URL("./fixtures/first-fastapi-worker-1.3.0.txt", import.meta.url);
  const waitGuide = new URL("./fixtures/first-fastapi-worker-1.4.0.txt", import.meta.url);
  const standalone = new URL("./fixtures/first-fastapi-worker-1.5.0.txt", import.meta.url);
  const approval = new URL("./fixtures/first-fastapi-worker-148c67d.txt", import.meta.url);
  const editable = new URL("./fixtures/first-fastapi-worker-25fed65.txt", import.meta.url);
  const editableRef = "25fed65ceb413ca22fd320588ea12ecb456d1f66";
  const editableTree = "f513b73173b37370de759fe22c846aeb89eff524";
  assert.ok(guide.includes(editableRef));
  const currentTree = "a6742a98676c8886ee70a7af8a922b01e50faa47";
  const released = new URL("./fixtures/first-fastapi-worker-534e444.txt", import.meta.url);
  const priorRef = "534e444b6ec5ee6e6693484d974293cac0628af3";
  const priorTagged = render(released, oldTag, currentTree, false);
  assert.ok(guide.includes(priorRef));
  const calculationTree = "36c93571792fcad7c05fa4844327dbf5d603616b";
  const installed = render(releasedCalculation, rev, calculationTree);
  const tagged = render(releasedCalculation, tagRef, calculationTree, false);
  const wrongSource = render(file, rev, calculationTree);
  writeFileSync(file, render(file, editableRef, editableTree));
  assert.notEqual(run(name + "@" + editableRef).status, 0);
  writeFileSync(file, wrongSource);
  assert.notEqual(run(selected).status, 0, "New text cannot use the previous pin");
  for (const [fixture, pin, tree] of [
    [previous, "50db53f8d287480c61f5c3dd571ea19a34c8548e", "be6190cc8e673dd48fa73b319e5187cfb8991e65"],
    [previous, "fd1b56840aad172ef34a35e027b53aaaa49294f1", "be6190cc8e673dd48fa73b319e5187cfb8991e65"],
    [waitGuide, "6a5f6e8ae0cab8fb157c0d2899f8afd0b7b78ff3", "82d2662d35f3321ffb36dd73153da7bdfe163e6d"],
    [standalone, "6c2f9ded1c57ded2e94e6a9c85f4452219f444d8", "ec76cd3af23e59e2813c28c0413591e203389ba9"],
    [approval, "148c67ddc86b4c6aad49a8094ce1ce98913b7b82", "4784df92eab2f62b8020f94d5cd1bf9c82c4c3b8"],
    [editable, editableRef, editableTree],
    [released, priorRef, currentTree],
  ]) {
    writeFileSync(file, render(fixture, pin, tree));
    const earlier = run(name + "@" + pin);
    assert.equal(earlier.status, 0, earlier.stderr);
    assert.notEqual(run(selected).status, 0, "A previous install cannot stand in for the current pin");
  }
  writeFileSync(file, installed);
  const result = run(selected);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /codex first-fastapi-worker matches/);
  checkTagCopy(file, run, name, selected, tagged, guide);
  checkTagCopy(file, run, name, selected, priorTagged, guide, oldTag);
  writeFileSync(file, installed);
  checkClientCopies(project, run, name, selected);
  assert.notEqual(run(name).status, 0);
  writeFileSync(file, installed.replace("github-pinned:", "github-edited:"));
  assert.match(run(selected).stderr, /differs from/);
  writeFileSync(file, installed.replace("receipt --recover", "receipt --rebuild"));
  assert.match(run(selected).stderr, /differs from/);
  writeFileSync(file, installed.replace("31,002", "34,927"));
  assert.match(run(selected).stderr, /differs from/);
});

const releasedGuides = new Map([
  [ref112, ["1.12.0", guide112]],
  [ref113, ["1.13.0", guide113]],
  [ref114, ["1.14.0", guide114]],
  [ref115, ["1.15.0", guide115]],
  [ref116, ["1.16.0", guide116]],
  [ref117, ["1.17.0", guide117]],
  [ref118, ["1.18.0", guide118]],
  [ref119, ["1.19.0", guide119]],
  [ref120, ["1.20.0", guide120]],
  [ref121, ["1.21.0", guide121]],
  [ref122, ["1.22.0", guide122]],
  [ref123, ["1.23.0", guide123]],
  [ref124, ["1.24.0", guide124]],
  [ref125, ["1.25.0", guide124]],
  [ref126, ["1.26.0", guide126]],
  [ref127, ["1.27.0", guide127]],
  [ref128, ["1.28.0", guide128]],
  [ref129, ["1.29.0", guide129]],
  [ref130, ["1.30.0", guide130]],
  [ref131, ["1.31.0", guide131]],
  [ref132, ["1.32.0", guide132]],
  [ref133, ["1.33.0", guide133]],
  [ref134, ["1.34.0", guide134]],
]);

const githubGuides = [
  ["first-node-csv-worker", ref112, "1ff5357a8908ad33b5aa79d9c8ea0b5a0e4b3522", pinnedNode],
  ["first-fastapi-worker", ref112, "be5f4bd01953f66d19754253071152b7e6e19924", releasedCalculation],
  ["first-node-csv-worker", ref113, "8d5e8102d99fcdb4920b068b949815dd4b6839bc", guide112("first-node-csv-worker")],
  ["first-fastapi-worker", ref113, "35521e01b6bfc615bf5b85707afa315c3271f11c", guide112("first-fastapi-worker")],
  ["first-node-csv-worker", ref114, "88545639b44e55e9d794e6e24d81163e552ec3e2", guide113("first-node-csv-worker")],
  ["first-fastapi-worker", ref114, "657629918de9ae4ba22174331e0b222f83ba0684", guide113("first-fastapi-worker")],
  ["first-node-csv-worker", ref115, "f8f7cd716ea8339831edd91b835a825a3600ff5e", guide114("first-node-csv-worker")],
  ["first-fastapi-worker", ref115, "657629918de9ae4ba22174331e0b222f83ba0684"],
  ["first-django-worker", ref115, "1e62bb8594d2a7414bfa583d47829a4eef5bd0d4"],
  ["first-django-worker", ref116, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref116, "34d7264abcc22685bd30d083a86cf1d0dbc4f756", guide115("first-fastapi-worker")],
  ["first-node-csv-worker", ref116, "f09d3fda0c1ea0e2421e695063d54780d5c2ca53", guide115("first-node-csv-worker")],
  ["first-django-worker", ref117, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref117, "34d7264abcc22685bd30d083a86cf1d0dbc4f756", guide115("first-fastapi-worker")],
  ["first-node-csv-worker", ref117, "f7c82d9877fd0bfb84a0e40845ca4d2e194143b2", guide116("first-node-csv-worker")],
  ["first-django-worker", ref118, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref118, "407ee380895d9b311a624efbba6eb936ece93a16", guide117("first-fastapi-worker")],
  ["first-node-csv-worker", ref118, "6480dfbaa2415b1de2140ba95154cbd8feeaad72", guide117("first-node-csv-worker")],
  ["first-django-worker", ref119, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref119, "407ee380895d9b311a624efbba6eb936ece93a16", guide117("first-fastapi-worker")],
  ["first-node-csv-worker", ref119, "6da379ae2572bf46667401bfc0682b805c19a89a", guide118("first-node-csv-worker")],
  ["first-django-worker", ref120, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref120, "8ea6f6c86ae1853c0ebe4918619026741383960c", guide119("first-fastapi-worker")],
  ["first-node-csv-worker", ref120, "16c7ec12a1ea4d97f55a63c60989fc806d652e74", guide119("first-node-csv-worker")],
  ["first-django-worker", ref121, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref121, "8ea6f6c86ae1853c0ebe4918619026741383960c", guide119("first-fastapi-worker")],
  ["first-node-csv-worker", ref121, "4c9c63e80057dc6a857cd58a76240ec2e0169cfc", guide120("first-node-csv-worker")],
  ["first-django-worker", ref122, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref122, "63d8b5edffff2374dd620fbfcc19bdddfe377949", guide121("first-fastapi-worker")],
  ["first-node-csv-worker", ref122, "48aaf7d1fe1274588cefcb83c9a108ee427d49aa", guide121("first-node-csv-worker")],
  ["first-django-worker", ref123, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref123, "63d8b5edffff2374dd620fbfcc19bdddfe377949", guide121("first-fastapi-worker")],
  ["first-node-csv-worker", ref123, "2a023cd616c1929224fba3b811b4e076fd6a3864", guide122("first-node-csv-worker")],
  ["first-django-worker", ref124, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref124, "63d8b5edffff2374dd620fbfcc19bdddfe377949", guide121("first-fastapi-worker")],
  ["first-node-csv-worker", ref124, "b49a5a561c3d8399ad2a589f5f708a7a9f6d4b9b", guide123("first-node-csv-worker")],
  ["first-django-worker", ref125, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref125, "63d8b5edffff2374dd620fbfcc19bdddfe377949", guide121("first-fastapi-worker")],
  ["first-node-csv-worker", ref125, "b49a5a561c3d8399ad2a589f5f708a7a9f6d4b9b", guide123("first-node-csv-worker")],
  ["first-pydantic-ai-worker", ref125, "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
  ["first-django-worker", ref126, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref126, "63d8b5edffff2374dd620fbfcc19bdddfe377949", guide121("first-fastapi-worker")],
  ["first-node-csv-worker", ref126, "2f384f1b824eb9976f8ed30bd135fc1405f049a7", guide124("first-node-csv-worker")],
  ["first-pydantic-ai-worker", ref126, "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
  ["first-django-worker", ref127, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref127, "3ff86f67c79f7605a323c9e1542a516dd6d7f251", guide126("first-fastapi-worker")],
  ["first-node-csv-worker", ref127, "2f384f1b824eb9976f8ed30bd135fc1405f049a7", guide124("first-node-csv-worker")],
  ["first-pydantic-ai-worker", ref127, "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
  ["first-django-worker", ref128, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref128, "f93bfbaae6010fd3042f9d47fcc084ff10c87cc7", guide127("first-fastapi-worker")],
  ["first-node-csv-worker", ref128, "2f384f1b824eb9976f8ed30bd135fc1405f049a7", guide124("first-node-csv-worker")],
  ["first-pydantic-ai-worker", ref128, "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
  ["first-django-worker", ref129, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref129, "f93bfbaae6010fd3042f9d47fcc084ff10c87cc7", guide127("first-fastapi-worker")],
  ["first-node-csv-worker", ref129, "2f384f1b824eb9976f8ed30bd135fc1405f049a7", guide124("first-node-csv-worker")],
  ["first-pydantic-ai-worker", ref129, "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
  ["first-django-worker", ref130, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref130, "f93bfbaae6010fd3042f9d47fcc084ff10c87cc7", guide127("first-fastapi-worker")],
  ["first-node-csv-worker", ref130, "5931967d0be2f16105fcf36a1887e0d97731f15d", guide129("first-node-csv-worker")],
  ["first-pydantic-ai-worker", ref130, "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
  ["first-django-worker", ref131, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref131, "f93bfbaae6010fd3042f9d47fcc084ff10c87cc7", guide127("first-fastapi-worker")],
  ["first-node-csv-worker", ref131, "ef2a64b7974107982825ed884dbf0b637a2a4186", guide130("first-node-csv-worker")],
  ["first-pydantic-ai-worker", ref131, "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
  ["first-django-worker", ref132, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref132, "85b20ee53eb1beb8418af81777a4a9d6e38f5479", guide131("first-fastapi-worker")],
  ["first-node-csv-worker", ref132, "07c26f20fbaf23f2fe393ab9d76d5e453d6e0b3d", guide131("first-node-csv-worker")],
  ["first-pydantic-ai-worker", ref132, "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
  ["first-django-worker", ref133, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref133, "e0ef39fbb65354b0701cb2e86f1b72ac18574d1d", guide132("first-fastapi-worker")],
  ["first-node-csv-worker", ref133, "be157a7372fea049271161299735854e859d72f0", guide132("first-node-csv-worker")],
  ["first-pydantic-ai-worker", ref133, "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
  ["first-django-worker", ref134, "ec18050a4a379b1accade0b05fce6098b0ca99b0", guide115("first-django-worker")],
  ["first-fastapi-worker", ref134, "cfc19fa2cb972760c28cd0a7fecb5852abd6751a", guide133("first-fastapi-worker")],
  ["first-node-csv-worker", ref134, "806517d6811c817bdf7ca86b1a1e4363df645f07", guide133("first-node-csv-worker")],
  ["first-pydantic-ai-worker", ref134, "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
];

for (const [name, rev, tree, previous] of githubGuides) {
  const [version, sourceFile] = releasedGuides.get(rev);
  test("verify the " + version + " pin and tag independently for " + name, t => {
    const { dir, run, project } = check(t, "codex");
    const file = join(dir, "..", name, "SKILL.md");
    const guide = readFileSync(new URL("../docs/plugins.md", import.meta.url), "utf8");
    const tag = "refs/tags/skills-v" + version;
    assert.match(rev, /^[a-f0-9]{40}$/);
    const selected = name + "@" + rev;
    const path = sourceFile(name);
    const pinned = githubInstall(name, path, rev, tree, true);
    const tagged = githubInstall(name, path, tag, tree, false);
    assert.notEqual(run(selected).status, 0, "A raw source file is not a GitHub install");
    const earlier = name === "first-node-csv-worker" ? '"$skill@' + rev + '"' : rev + "/skills/" + name;
    assert.ok(guide.includes(earlier) || guide.includes('"' + selected + '"'));
    if (!readFileSync(file).equals(readFileSync(path))) {
      writeFileSync(file, githubInstall(name, file, rev, tree, true));
      assert.notEqual(run(selected).status, 0, "Current guide with " + version + " metadata");
    }
    if (previous) {
      writeFileSync(file, githubInstall(name, previous, rev, tree, true));
      assert.notEqual(run(selected).status, 0, "Old guide with new metadata");
    }
    writeFileSync(file, pinned);
    const result = run(selected);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(result.stdout.includes("codex " + name + " matches"));
    assert.ok(result.stdout.includes(name + " GitHub CLI " + rev));
    // Releases can share a skill tree. The installed metadata must still match its pin.
    for (const [otherName, otherRev, otherTree] of githubGuides) {
      if (name === otherName && tree === otherTree && rev !== otherRev) {
        assert.match(run(name + "@" + otherRev).stderr, /differs from/);
      }
    }
    const amp = run(selected, ["amp"]);
    assert.equal(amp.status, 0, amp.stderr);
    assert.ok(amp.stdout.includes("amp " + name + " matches"));
    assert.match(run(selected, ["amp", "codex"]).stderr, /one client per directory/);
    if (name === "first-node-csv-worker") {
      const item = { name, path: file, enabled: true, source: "project" };
      assert.equal(copilotList(project, [item], rev).status, 0);
      assert.notEqual(copilotList(project, [item], rev === ref114 ? ref113 : ref114).status, 0);
      const release = "skills-v" + version;
      assert.notEqual(copilotList(project, [item], release).status, 0);
      writeFileSync(file, tagged);
      assert.equal(copilotList(project, [item], release).status, 0);
      assert.notEqual(copilotList(project, [item], rev).status, 0);
      writeFileSync(file, pinned);
    }
    checkClientCopies(project, run, name, selected);
    checkTagCopy(file, run, name, selected, tagged, guide, tag);
    if (name === "first-pydantic-ai-worker") {
      writeFileSync(file, pinned.replace("license: MIT\n", ""));
      assert.match(run(selected).stderr, /changed size/);
      writeFileSync(file, pinned.replace("license: MIT", "license: ISC"));
      assert.match(run(selected).stderr, /differs from/);
    }
    for (const [selector, text] of [[selected, pinned], [name + "@skills-v" + version, tagged]]) {
      writeFileSync(file, text.replace("\n# ", "\n! "));
      assert.match(run(selector).stderr, /differs from/);
      assert.match(run(selector, ["amp"]).stderr, /differs from/);
    }
  });
}

const receipt = "approved-job-receipt";
const receiptRef = ref129;
const receiptTag = "skills-v1.29.0";
const receiptTree = "9b5f54dbedb20269c19f07a2c6769bef74b2f74a";
const receiptTree157 = "977e9e3d0b31f681643cecac7e939bd2f6b20feb";
const receiptAcceptance157 = new URL("./fixtures/approved-job-receipt-acceptance-1.57.0.txt", import.meta.url);
const receiptSource = guide148(receipt);
const receiptAcceptance = new URL("./fixtures/approved-job-receipt-acceptance-1.48.0.txt", import.meta.url);
const receiptForms = () => ({
  raw: readFileSync(receiptSource, "utf8"),
  pinned: githubInstall(receipt, receiptSource, receiptRef, receiptTree, true),
  tagged: githubInstall(receipt, receiptSource, "refs/tags/" + receiptTag, receiptTree, false),
});
const sha256 = text => createHash("sha256").update(text).digest("hex");

function installReceipt(project, text, checks = receiptAcceptance) {
  for (const dir of [".agents", ".claude"]) {
    writeFileSync(join(project, dir, "skills", receipt, "SKILL.md"), text);
    cpSync(checks, join(project, dir, "skills", receipt, "references", "acceptance.md"));
  }
}

function editSameSize(file) {
  const bytes = readFileSync(file);
  bytes[bytes.length >> 1] ^= 1;
  writeFileSync(file, bytes);
}

function acceptReceipts(result) {
  assert.equal(result.status, 0, result.stderr);
  for (const client of ["codex", "claude-code"]) {
    assert.ok(result.stdout.includes(client + " " + receipt + " matches"));
  }
}

// Change only the second client's copy, so checking the first one is not enough.
function rejectReceiptChanges(project, verifyCopies, otherForms) {
  const dir = join(project, ".claude", "skills", receipt);
  const good = join(project, "good-copy");
  const skill = join(dir, "SKILL.md");
  const reference = join(dir, "references", "acceptance.md");
  cpSync(dir, good, { recursive: true });
  const reset = () => {
    rmSync(dir, { recursive: true });
    cpSync(good, dir, { recursive: true });
  };
  // Every link points to matching content. Only the link itself is wrong.
  const link = (path, type) => {
    rmSync(join(dir, path), { recursive: true });
    symlinkSync(join(good, path), join(dir, path), type);
  };
  const changes = [
    ["missing reference", () => rmSync(reference)],
    ["replaced reference", () => writeFileSync(reference, "# Another checklist\n")],
    ["same-size SKILL.md edit", () => editSameSize(skill)],
    ["same-size reference edit", () => editSameSize(reference)],
    ["linked SKILL.md", () => link("SKILL.md", "file")],
    ["linked reference", () => link(join("references", "acceptance.md"), "file")],
    ["linked references directory", () => link("references", "dir")],
    ["linked skill directory", () => link(".", "dir")],
    ["license beside SKILL.md", () => cpSync(new URL("../skills/LICENSE", import.meta.url), join(dir, "LICENSE"))],
    ["extra file in references", () => writeFileSync(join(dir, "references", "extra.md"), "Unexpected\n")],
    ...Object.entries(otherForms).map(([form, text]) => [form + " SKILL.md", () => writeFileSync(skill, text)]),
  ];
  for (const [label, change] of changes) {
    reset();
    change();
    assert.notEqual(verifyCopies().status, 0, label);
  }
  // The rejections above mean nothing if reset leaves a bad copy.
  reset();
  acceptReceipts(verifyCopies());
  editSameSize(join(project, ".agents", "skills", receipt, "references", "acceptance.md"));
  assert.notEqual(verifyCopies().status, 0, "The first client's reference must also match");
}

test("check both files in raw approval guides at the selected project paths", t => {
  const { project } = check(t);
  const verifyApproval = () => spawnSync(process.execPath,
    [verify, "--offline", "--approval-source", project, "codex", "claude-code"], { encoding: "utf8" });
  acceptReceipts(verifyApproval());
  const { pinned, tagged } = receiptForms();
  rejectReceiptChanges(project, verifyApproval, { pinned, tagged });
});

test("the approval index and raw install require the current guide and its own checks", t => {
  const { project } = check(t);
  const dir = join(project, ".agents", "skills", receipt);
  const metadata = JSON.parse(readFileSync(new URL("../skills/index.json", import.meta.url), "utf8"));
  const entry = metadata.skills.find(item => item.name === receipt);
  assert.deepEqual(entry.files, ["SKILL.md", "references/acceptance.md"]);
  assert.equal(entry.version, entry.files.map(file => sha256(readFileSync(join(dir, file)))).join("."));
  const raw = () => spawnSync(process.execPath,
    [verify, "--offline", "--approval-source", project, "codex"], { encoding: "utf8" });
  assert.equal(raw().status, 0);
  cpSync(receiptAcceptance157, join(dir, "references", "acceptance.md"));
  assert.match(raw().stderr, /acceptance\.md differ/);
  cpSync(receiptAcceptance, join(dir, "references", "acceptance.md"));
  assert.match(raw().stderr, /acceptance\.md differ/);
  cpSync(receiptSource, join(dir, "SKILL.md"));
  assert.notEqual(raw().status, 0, "A complete older pair cannot stand in for a current copy");
  cpSync(new URL("../skills/approved-job-receipt/references/acceptance.md", import.meta.url),
    join(dir, "references", "acceptance.md"));
  assert.notEqual(raw().status, 0, "Older guide with current checks");
});

test("a historical approval install requires the archived checks in both the project and verifier", t => {
  const { project } = check(t);
  const script = join(project, "examples", "verify-skills.mjs");
  const fixture = file => join(project, "examples", "fixtures", basename(fileURLToPath(file)));
  cpSync(verify, script);
  for (const file of [receiptSource, receiptAcceptance]) cpSync(file, fixture(file));
  const reference = join(project, ".agents", "skills", receipt, "references", "acceptance.md");
  const current = readFileSync(reference);
  const pinned = githubInstall(receipt, receiptSource, ref148, receiptTree, true);
  installReceipt(project, pinned);
  const pin = () => spawnSync(process.execPath,
    [script, "--offline", "--gh-installed", project, receipt + "@" + ref148, "codex"], { encoding: "utf8" });
  assert.equal(pin().status, 0);
  writeFileSync(reference, current);
  assert.match(pin().stderr, /acceptance\.md differ/);
  cpSync(receiptAcceptance, reference);
  editSameSize(fixture(receiptAcceptance));
  assert.match(pin().stderr, /acceptance\.md differ/);
  cpSync(receiptAcceptance, fixture(receiptAcceptance));
  editSameSize(fixture(receiptSource));
  assert.match(pin().stderr, /Source changed since the pinned GitHub CLI install/);
});

test("the universal GitHub CLI target checks both project files for Zed", t => {
  const { project, run } = check(t, "universal");
  const selection = receipt + "@" + ref144;
  installReceipt(project, githubInstall(receipt, receiptSource, ref144, receiptTree, true));
  const result = run(selection);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /universal approved-job-receipt matches/);
  assert.match(run(selection, ["universal", "codex"]).stderr, /one client per directory/);
  editSameSize(join(project, ".agents", "skills", receipt, "references", "acceptance.md"));
  assert.notEqual(run(selection).status, 0);
});

test("check both files in pinned GitHub CLI approval guides", t => {
  const { project, run } = check(t, "codex", "claude-code");
  const { raw, pinned, tagged } = receiptForms();
  // Digest of the file GitHub CLI installed, so the generated copy cannot drift from it.
  assert.equal(sha256(pinned), "adf34c21ee2a4bab7c824d1dc84da3811298cf5e18fb0c64480d5bafb70da187");
  installReceipt(project, pinned);
  const verifyPinned = () => run(receipt + "@" + receiptRef);
  acceptReceipts(verifyPinned());
  rejectReceiptChanges(project, verifyPinned, { raw, tagged });
});

test("check both files in tagged GitHub CLI approval guides", t => {
  const { project, run } = check(t, "codex", "claude-code");
  const { raw, pinned, tagged } = receiptForms();
  assert.equal(sha256(tagged), "1a86d4c9a3f0221f89999db8e5bb33efc2551d105c6237caebe21b0b1e780ec4");
  installReceipt(project, tagged);
  const verifyTagged = () => run(receipt + "@" + receiptTag);
  acceptReceipts(verifyTagged());
  // The pinned test covers file layout. Here, check the tag's own digest and reference.
  const dir = join(project, ".claude", "skills", receipt);
  for (const [form, text] of Object.entries({ raw, pinned })) {
    writeFileSync(join(dir, "SKILL.md"), text);
    assert.notEqual(verifyTagged().status, 0, form + " SKILL.md");
  }
  writeFileSync(join(dir, "SKILL.md"), tagged);
  editSameSize(join(dir, "references", "acceptance.md"));
  assert.notEqual(verifyTagged().status, 0, "A tag must also check the reference");
});

test("OpenCode checks the approval reference and a conflicting native skill", t => {
  const { project, run } = check(t, "opencode");
  installReceipt(project, receiptForms().pinned);
  const selected = receipt + "@" + receiptRef;
  const result = run(selected);
  assert.equal(result.status, 0, result.stderr);
  const reference = join(project, ".agents", "skills", receipt, "references", "acceptance.md");
  const original = readFileSync(reference);
  editSameSize(reference);
  assert.notEqual(run(selected).status, 0, "Edited reference");
  writeFileSync(reference, original);
  cpSync(receiptSource, join(project, ".opencode", "skills", receipt, "SKILL.md"));
  assert.notEqual(run(selected).status, 0, "Conflicting native skill");
  // Cursor reads the same shared copy, so only the native skill caused the failure.
  assert.equal(run(selected, ["cursor"]).status, 0);
});

test("both approval files also verify at 1.30.0 with the original acceptance checks", t => {
  const { project, run } = check(t, "codex", "claude-code");
  const pinned = githubInstall(receipt, receiptSource, ref130, receiptTree, true);
  const tagged = githubInstall(receipt, receiptSource, "refs/tags/skills-v1.30.0", receiptTree, false);
  installReceipt(project, pinned);
  const pin = () => run(receipt + "@" + ref130);
  const tag = () => run(receipt + "@skills-v1.30.0");
  assert.equal(pin().status, 0);
  assert.notEqual(tag().status, 0);
  installReceipt(project, tagged);
  assert.equal(tag().status, 0);
  assert.notEqual(pin().status, 0);
  writeFileSync(join(project, ".claude", "skills", receipt, "references", "acceptance.md"), "changed");
  assert.notEqual(tag().status, 0);
});

test("both approval files also verify at 1.31.0 with the original acceptance checks", t => {
  const { project, run } = check(t, "codex", "claude-code");
  const pinned = githubInstall(receipt, receiptSource, ref131, receiptTree, true);
  const tagged = githubInstall(receipt, receiptSource, "refs/tags/skills-v1.31.0", receiptTree, false);
  installReceipt(project, pinned);
  const pin = () => run(receipt + "@" + ref131);
  const tag = () => run(receipt + "@skills-v1.31.0");
  assert.equal(pin().status, 0);
  assert.notEqual(tag().status, 0);
  installReceipt(project, tagged);
  assert.equal(tag().status, 0);
  assert.notEqual(pin().status, 0);
  writeFileSync(join(project, ".claude", "skills", receipt, "references", "acceptance.md"), "changed");
  assert.notEqual(tag().status, 0);
});

test("both approval files also verify at 1.32.0 with the original acceptance checks", t => {
  const { project, run } = check(t, "codex", "claude-code");
  const pinned = githubInstall(receipt, receiptSource, ref132, receiptTree, true);
  const tagged = githubInstall(receipt, receiptSource, "refs/tags/skills-v1.32.0", receiptTree, false);
  installReceipt(project, pinned);
  const pin = () => run(receipt + "@" + ref132);
  const tag = () => run(receipt + "@skills-v1.32.0");
  assert.equal(pin().status, 0);
  assert.notEqual(tag().status, 0);
  installReceipt(project, tagged);
  assert.equal(tag().status, 0);
  assert.notEqual(pin().status, 0);
  writeFileSync(join(project, ".claude", "skills", receipt, "references", "acceptance.md"), "changed");
  assert.notEqual(tag().status, 0);
});

test("both approval files also verify at 1.33.0 with the original acceptance checks", t => {
  const { project, run } = check(t, "codex", "claude-code");
  const pinned = githubInstall(receipt, receiptSource, ref133, receiptTree, true);
  const tagged = githubInstall(receipt, receiptSource, "refs/tags/skills-v1.33.0", receiptTree, false);
  installReceipt(project, pinned);
  const pin = () => run(receipt + "@" + ref133);
  const tag = () => run(receipt + "@skills-v1.33.0");
  assert.equal(pin().status, 0);
  assert.notEqual(tag().status, 0);
  installReceipt(project, tagged);
  assert.equal(tag().status, 0);
  assert.notEqual(pin().status, 0);
  writeFileSync(join(project, ".claude", "skills", receipt, "references", "acceptance.md"), "changed");
  assert.notEqual(tag().status, 0);
});

test("both approval files also verify at 1.34.0 with the original acceptance checks", t => {
  const { project, run } = check(t, "codex", "claude-code");
  const pinned = githubInstall(receipt, receiptSource, ref134, receiptTree, true);
  const tagged = githubInstall(receipt, receiptSource, "refs/tags/skills-v1.34.0", receiptTree, false);
  installReceipt(project, pinned);
  const pin = () => run(receipt + "@" + ref134);
  const tag = () => run(receipt + "@skills-v1.34.0");
  assert.equal(pin().status, 0);
  assert.notEqual(tag().status, 0);
  installReceipt(project, tagged);
  assert.equal(tag().status, 0);
  assert.notEqual(pin().status, 0);
  writeFileSync(join(project, ".claude", "skills", receipt, "references", "acceptance.md"), "changed");
  assert.notEqual(tag().status, 0);
});

// A new release changes GitHub CLI metadata even when the guide tree stays the same.
for (const [name, tree135, tree136 = tree135, tree137 = tree136, tree138 = tree137, tree139 = tree138, tree140 = tree139, tree141 = tree140, tree142 = tree141, tree143 = tree142, tree144 = tree143, tree145 = tree144, tree146 = tree145, tree147 = tree146, tree148 = tree147] of [
  ["first-node-csv-worker", "806517d6811c817bdf7ca86b1a1e4363df645f07", "f063c66b4159262cba79d6d48ffb94f38723c0ac", undefined, undefined, undefined, "bc67ecbcb953598d72f6b0ae9a3ab16ab95936e3", "8c7dd4625175334cea44f2a778eb53d8b04d02d5", "2551213da6a64cc054dab70a15050f4c62a16840", undefined, undefined, "1e6d80d1fff60c918ecbc9bccc0e064f81619d02", "a10271913eeeefbeab8143fa8689ea454e8f826e", "3a59147c22e6988e1a8076d9c858a766ff9100de"],
  ["first-fastapi-worker", "cfc19fa2cb972760c28cd0a7fecb5852abd6751a", "5cd0c31e885c2470fe21b5bbeb55dc33b0221baf", undefined, "3fe447b6307cfe5c81ad8f8abdbc05ddd2ef8140", undefined, undefined, "ee726aa721118be0cd4e7b81fdee2556cb20b8b2", "ea546e911549f6fb349be7447f1465bf42b3371d", undefined, undefined, undefined, undefined, "c43864ae0f6882d95bba2e22abcfbbed7fda82b9"],
  ["first-django-worker", "ec18050a4a379b1accade0b05fce6098b0ca99b0", undefined, undefined, "7d263eddbe73072785e6c47a9a1f53f0dbac0577"],
  ["approved-job-receipt", "9b5f54dbedb20269c19f07a2c6769bef74b2f74a"],
  ["first-pydantic-ai-worker", "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
  ["first-postgres-worker", "bf99605cf9c298f7c14f9f284fe48c731930e843", undefined, "8825841fab0aead0aca0f5c1d62664d8bc30b1b2", "670d2a15a827a49a60a54ca33cf6a55473af0b32", "8021f7f6815b4ec0ad1504b1fd96ceb3c762cdae", "f0a59b093b517b0481c50224ef7e69d38b5d5d52", undefined, undefined, "f1138cef72188af8b16c6c9471540cb8349485fd", "0fd8cac56ae9b09df939175c66f4630be23eba60", undefined, undefined, undefined, "5aee567c2bf125f41be7ca2b961aae7e9c9c2ed8"],
]) {
  checkPickerGuide(name, tree135, "1.35.0", ref135, ref134, guide134(name));
  checkPickerGuide(name, tree136, "1.36.0", ref136, ref135, guide136(name));
  checkPickerGuide(name, tree137, "1.37.0", ref137, ref136, guide137(name));
  checkPickerGuide(name, tree138, "1.38.0", ref138, ref137, guide138(name));
  checkPickerGuide(name, tree139, "1.39.0", ref139, ref138, guide139(name));
  checkPickerGuide(name, tree140, "1.40.0", ref140, ref139, guide140(name));
  checkPickerGuide(name, tree141, "1.41.0", ref141, ref140, guide141(name));
  checkPickerGuide(name, tree142, "1.42.0", ref142, ref141, guide142(name));
  checkPickerGuide(name, tree143, "1.43.0", ref143, ref142, guide143(name));
  checkPickerGuide(name, tree144, "1.44.0", ref144, ref143, guide144(name));
  checkPickerGuide(name, tree145, "1.45.0", ref145, ref144, guide145(name));
  checkPickerGuide(name, tree146, "1.46.0", ref146, ref145, guide146(name));
  checkPickerGuide(name, tree147, "1.47.0", ref147, ref146, guide147(name));
  checkPickerGuide(name, tree148, "1.48.0", ref148, ref147, guide148(name));
  const tree149 = name === receipt ? receiptTree157 : tree148;
  checkPickerGuide(name, tree149, "1.49.0", ref149, ref148, guide149(name));
  checkRepoId(name, tree148, ref148, "skills-v1.48.0", guide148);
  checkRepoId(name, tree149, ref149, "skills-v1.49.0", guide149);
  const tree150 = name === "first-node-csv-worker" ? "40c1a092abdad064df9a2c00bd6262d7d60471e8" :
    name === "first-fastapi-worker" ? "768bbe05d0fb1e83d7a0a6e3fb16b7bc0b8467a9" : tree149;
  checkPickerGuide(name, tree150, "1.50.0", ref150, ref149, guide150(name));
  checkRepoId(name, tree150, ref150, "skills-v1.50.0", guide150);
  const tree151 = name === "first-node-csv-worker" ? "f28e96a786f07aa89317b650c7ce0c8ba0a7343b" :
    name === "first-django-worker" ? "4ed5b2fbb36ddac4163e5dd1ea6eb100e2558ad2" :
    name === "first-postgres-worker" ? "838ba18539480ff4e66484589cb1336a5c4c69d1" : tree150;
  checkPickerGuide(name, tree151, "1.51.0", ref151, ref150, guide151(name));
  checkRepoId(name, tree151, ref151, "skills-v1.51.0", guide151);
  const tree152 = name === "first-node-csv-worker" ? "79b426ff6ee74c4cf09bf19d3f6b0be693f535ff" :
    name === "first-fastapi-worker" ? "a115504ff8500423324cd66460c99e642fad1626" :
    name === "first-postgres-worker" ? "1f7903b7dcf774cf15b96cacfdf9f607c0e74acb" : tree151;
  checkPickerGuide(name, tree152, "1.52.0", ref152, ref151, guide152(name));
  checkRepoId(name, tree152, ref152, "skills-v1.52.0", guide152);
  const tree153 = name === "first-fastapi-worker" ? "885167b47e9755e7a4aec9e00453632a95933e56" :
    name === "first-postgres-worker" ? "89d25ccd059911cd03e063d916c8fa3edbc0306a" : tree152;
  checkPickerGuide(name, tree153, "1.53.0", ref153, ref152, guide153(name));
  checkRepoId(name, tree153, ref153, "skills-v1.53.0", guide153);
  const tree154 = name === "first-fastapi-worker" ? "badb96c2bf96226997b24f19e2c7900327b67381" : tree153;
  checkPickerGuide(name, tree154, "1.54.0", ref154, ref153, guide154(name));
  checkRepoId(name, tree154, ref154, "skills-v1.54.0", guide154);
  const tree155 = name === "first-fastapi-worker" ? "424cc25922c84023e3c6e0f922e10b399356e0c9" : tree154;
  checkPickerGuide(name, tree155, "1.55.0", ref155, ref154, guide155(name));
  checkRepoId(name, tree155, ref155, "skills-v1.55.0", guide155);
  const tree156 = name === "first-postgres-worker" ? "8d5c927faf1c920c95a5021deadebe7162c89d37" : tree155;
  checkPickerGuide(name, tree156, "1.56.0", ref156, ref155, guide156(name));
  checkRepoId(name, tree156, ref156, "skills-v1.56.0", guide156);
  const tree157 = name === "first-fastapi-worker" ? "fad1e2bf7b82291949fe42b6bb33ef9eb4d016c3" :
    name === "first-django-worker" ? "01d668aa79c1bfee7f29ce0ba11949322cc9454f" : tree156;
  checkPickerGuide(name, tree157, "1.57.0", ref157, ref156, guide157(name));
  checkRepoId(name, tree157, ref157, "skills-v1.57.0", guide157);
  const tree158 = name === receipt ? "376f3cf96906263e24b0bb36f0b5cc6794b43d9b" : tree157;
  checkPickerGuide(name, tree158, "1.58.0", ref158, ref157, guide158(name));
  checkRepoId(name, tree158, ref158, "skills-v1.58.0", guide158);
  const tree159 = name === "first-fastapi-worker" ? "b1a5d008f5b155776405c8f182dbfc0e38051b4d" : tree158;
  checkPickerGuide(name, tree159, "1.59.0", ref159, ref158, guide159(name));
  checkRepoId(name, tree159, ref159, "skills-v1.59.0", guide159);
  const tree160 = name === "first-fastapi-worker" ? "8020d262556cd61f63707386a0ad4e65ac01ae89" : tree159;
  checkPickerGuide(name, tree160, "1.60.0", ref160, ref159, guide160(name));
  checkRepoId(name, tree160, ref160, "skills-v1.60.0", guide160);
  checkPickerGuide(name, tree160, "1.61.0", ref161, ref160, guide161(name));
  checkRepoId(name, tree160, ref161, "skills-v1.61.0", guide161);

  for (const [version, frozen, guide, ref, tree] of [
    ["1.37.0", frozen137, guide137, ref137, tree137],
    ["1.56.0", frozen156, guide156, ref156, tree156],
    ["1.58.0", ["first-fastapi-worker"], guide158, ref158, tree158],
    ["1.59.0", ["first-fastapi-worker"], guide159, ref159, tree159],
    ["1.61.0", frozen161, guide161, ref161, tree160],
    ["1.62.0", ["first-fastapi-worker"], guide162, ref162, tree160],
  ]) {
    if (!frozen.includes(name)) continue;
    test("verify the archived " + version + " source independently of the current " + name, t => {
      const { project } = check(t, "codex");
      const script = join(project, "examples", "verify-skills.mjs");
      const fixture = join(project, "examples", "fixtures", name + "-" + version + ".txt");
      const current = join(project, "skills", name, "SKILL.md");
      const file = join(project, ".agents", "skills", name, "SKILL.md");
      cpSync(verify, script);
      cpSync(guide(name), fixture);
      cpSync(fixture, current);
      editSameSize(current);
      writeFileSync(file, githubInstall(name, fixture, ref, tree, true));
      const pin = () => spawnSync(process.execPath,
        [script, "--offline", "--gh-installed", project, name + "@" + ref, "codex"], { encoding: "utf8" });
      const result = pin();
      assert.equal(result.status, 0, result.stderr);
      cpSync(fixture, current);
      editSameSize(fixture);
      assert.match(pin().stderr, /Source changed since the pinned GitHub CLI install/);
    });
  }

  test("document the picker releases for " + name, () => {
    const guide = readFileSync(new URL("../docs/plugins.md", import.meta.url), "utf8");
    if (name === "first-postgres-worker") {
      assert.ok(guide.includes("--gh-installed ../my-app " + name + "@" + ref168 + " codex"));
    } else {
      assert.ok(guide.includes("rev=" + ref168 + "\nskill=" + name));
    }
    assert.ok(guide.includes(ref135));
    assert.ok(guide.includes(ref136));
    assert.ok(guide.includes(ref137));
    assert.ok(guide.includes(ref138));
    assert.ok(guide.includes(ref139));
    assert.ok(guide.includes(ref140));
    assert.ok(guide.includes(ref141));
    assert.ok(guide.includes(ref142));
    assert.ok(guide.includes(ref143));
    assert.ok(guide.includes(ref144));
    assert.ok(guide.includes(ref145));
    assert.ok(guide.includes(ref146));
    assert.ok(guide.includes(ref147));
    assert.ok(guide.includes(ref148));
    assert.ok(guide.includes(ref149));
    assert.ok(guide.includes(ref150));
    assert.ok(guide.includes(ref151));
    assert.ok(guide.includes(ref167));
    assert.ok(guide.includes(ref166));
    assert.ok(guide.includes(ref165));
    assert.ok(guide.includes(ref164));
    assert.ok(guide.includes(ref163));
    assert.ok(guide.includes(ref162));
    assert.ok(guide.includes(ref161));
    assert.ok(guide.includes(ref160));
    assert.ok(guide.includes(ref159));
    assert.ok(guide.includes(ref158));
    assert.ok(guide.includes(ref157));
    assert.ok(guide.includes(ref156));
    assert.ok(guide.includes(ref155));
    assert.ok(guide.includes(ref154));
    assert.ok(guide.includes(ref153));
    assert.ok(guide.includes(ref152));
    assert.ok(guide.includes(name + "@skills-v1.68.0"));
    assert.ok(guide.includes(name + "@skills-v1.67.0"));
    assert.ok(guide.includes(name + "@skills-v1.66.0"));
    assert.ok(guide.includes(name + "@skills-v1.65.0"));
    assert.ok(guide.includes(name + "@skills-v1.64.0"));
    assert.ok(guide.includes(name + "@skills-v1.63.0"));
    assert.ok(guide.includes(name + "@skills-v1.62.0"));
    assert.ok(guide.includes(name + "@skills-v1.61.0"));
    assert.ok(guide.includes(name + "@skills-v1.60.0"));
    assert.ok(guide.includes(name + "@skills-v1.59.0"));
    assert.ok(guide.includes(name + "@skills-v1.58.0"));
    assert.ok(guide.includes(name + "@skills-v1.57.0"));
    assert.ok(guide.includes(name + "@skills-v1.56.0"));
    assert.ok(guide.includes(name + "@skills-v1.55.0"));
    assert.ok(guide.includes(name + "@skills-v1.54.0"));
    assert.ok(guide.includes(name + "@skills-v1.53.0"));
    assert.ok(guide.includes(name + "@skills-v1.52.0"));
    assert.ok(guide.includes(name + "@skills-v1.51.0"));
    assert.ok(guide.includes(name + "@skills-v1.50.0"));
    assert.ok(guide.includes(name + "@skills-v1.49.0"));
    assert.ok(guide.includes(name + "@skills-v1.48.0"));
    assert.ok(guide.includes(name + "@skills-v1.47.0"));
    assert.ok(guide.includes(name + "@skills-v1.46.0"));
    assert.ok(guide.includes(name + "@skills-v1.45.0"));
    assert.ok(guide.includes(name + "@skills-v1.44.0"));
    assert.ok(guide.includes(name + "@skills-v1.43.0"));
    assert.ok(guide.includes(name + "@skills-v1.42.0"));
    assert.ok(guide.includes(name + "@skills-v1.41.0"));
    assert.ok(guide.includes(name + "@skills-v1.40.0"));
    assert.ok(guide.includes(name + "@skills-v1.39.0"));
    assert.ok(guide.includes(name + "@skills-v1.38.0"));
    assert.ok(guide.includes(name + "@skills-v1.37.0"));
    assert.ok(guide.includes(name + "@skills-v1.35.0"));
    assert.ok(guide.includes(name + "@skills-v1.36.0"));
  });
}

const typescript = "first-typescript-worker";
const typescriptTree = "6c40864cbc5ea640e1c5d9e3fbeb3214a008c4e8";
checkPickerGuide(typescript, typescriptTree, "1.61.0", ref161, ref160, guide161(typescript));
checkRepoId(typescript, typescriptTree, ref161, "skills-v1.61.0", guide161);

for (const [name, tree] of [
  ["first-node-csv-worker", "55773f2aa9cf10be52e86f00436a371fddd69532"],
  ["first-fastapi-worker", "8020d262556cd61f63707386a0ad4e65ac01ae89"],
  ["first-django-worker", "01d668aa79c1bfee7f29ce0ba11949322cc9454f"],
  ["approved-job-receipt", "376f3cf96906263e24b0bb36f0b5cc6794b43d9b"],
  ["first-pydantic-ai-worker", "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
  ["first-postgres-worker", "89b945a333c9c06d56014ad6f703321354d985a0"],
  ["first-typescript-worker", "fd98991ab640538149dece5954cf7dda3f75890f"],
]) {
  checkPickerGuide(name, tree, "1.62.0", ref162, ref161, guide162(name));
  checkRepoId(name, tree, ref162, "skills-v1.62.0", guide162);
}

for (const [name, tree] of [
  ["first-node-csv-worker", "55773f2aa9cf10be52e86f00436a371fddd69532"],
  ["first-fastapi-worker", "66ee206577b9885c4d2e606349e228a0598acb17"],
  ["first-django-worker", "01d668aa79c1bfee7f29ce0ba11949322cc9454f"],
  ["approved-job-receipt", "376f3cf96906263e24b0bb36f0b5cc6794b43d9b"],
  ["first-pydantic-ai-worker", "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
  ["first-postgres-worker", "89b945a333c9c06d56014ad6f703321354d985a0"],
  ["first-typescript-worker", "fd98991ab640538149dece5954cf7dda3f75890f"],
]) {
  checkPickerGuide(name, tree, "1.63.0", ref163, ref162, guide163(name));
  checkRepoId(name, tree, ref163, "skills-v1.63.0", guide163);
}

for (const [name, tree] of [
  ["first-node-csv-worker", "55773f2aa9cf10be52e86f00436a371fddd69532"],
  ["first-fastapi-worker", "66ee206577b9885c4d2e606349e228a0598acb17"],
  ["first-django-worker", "01d668aa79c1bfee7f29ce0ba11949322cc9454f"],
  ["approved-job-receipt", "376f3cf96906263e24b0bb36f0b5cc6794b43d9b"],
  ["first-pydantic-ai-worker", "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
  ["first-postgres-worker", "89b945a333c9c06d56014ad6f703321354d985a0"],
  ["first-typescript-worker", "fd98991ab640538149dece5954cf7dda3f75890f"],
  ["first-python-worker", "8d8bdac8718a8577812b67684c782256c03cf6fe"],
]) {
  checkPickerGuide(name, tree, "1.64.0", ref164, ref163, guide164(name));
  checkRepoId(name, tree, ref164, "skills-v1.64.0", guide164);
}

for (const [name, tree] of [
  ["first-node-csv-worker", "875ece5ea1589be0d37622e000eb920ba21169c4"],
  ["first-fastapi-worker", "66ee206577b9885c4d2e606349e228a0598acb17"],
  ["first-django-worker", "01d668aa79c1bfee7f29ce0ba11949322cc9454f"],
  ["approved-job-receipt", "376f3cf96906263e24b0bb36f0b5cc6794b43d9b"],
  ["first-pydantic-ai-worker", "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
  ["first-postgres-worker", "89b945a333c9c06d56014ad6f703321354d985a0"],
  ["first-typescript-worker", "fd98991ab640538149dece5954cf7dda3f75890f"],
  ["first-python-worker", "8d8bdac8718a8577812b67684c782256c03cf6fe"],
]) {
  checkPickerGuide(name, tree, "1.65.0", ref165, ref164, guide165(name));
  checkRepoId(name, tree, ref165, "skills-v1.65.0", guide165);
}

for (const [name, tree] of [
  ["first-node-csv-worker", "875ece5ea1589be0d37622e000eb920ba21169c4"],
  ["first-fastapi-worker", "66ee206577b9885c4d2e606349e228a0598acb17"],
  ["first-django-worker", "01d668aa79c1bfee7f29ce0ba11949322cc9454f"],
  ["approved-job-receipt", "376f3cf96906263e24b0bb36f0b5cc6794b43d9b"],
  ["first-pydantic-ai-worker", "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
  ["first-postgres-worker", "1e153f0b80c3434f42d90eb67ca9652172540441"],
  ["first-typescript-worker", "fd98991ab640538149dece5954cf7dda3f75890f"],
  ["first-python-worker", "8d8bdac8718a8577812b67684c782256c03cf6fe"],
]) {
  checkPickerGuide(name, tree, "1.66.0", ref166, ref165, guide166(name));
  checkRepoId(name, tree, ref166, "skills-v1.66.0", guide166);
}

const typescriptTree167 = "97ad0c6a65856b50f04d8d79343333a54827483d";
for (const [name, tree] of [
  ["first-node-csv-worker", "875ece5ea1589be0d37622e000eb920ba21169c4"],
  ["first-fastapi-worker", "66ee206577b9885c4d2e606349e228a0598acb17"],
  ["first-django-worker", "01d668aa79c1bfee7f29ce0ba11949322cc9454f"],
  ["approved-job-receipt", "376f3cf96906263e24b0bb36f0b5cc6794b43d9b"],
  ["first-pydantic-ai-worker", "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
  ["first-postgres-worker", "1e153f0b80c3434f42d90eb67ca9652172540441"],
  [typescript, typescriptTree167],
  ["first-python-worker", "8d8bdac8718a8577812b67684c782256c03cf6fe"],
]) {
  checkPickerGuide(name, tree, "1.67.0", ref167, ref166, guide167(name));
  checkRepoId(name, tree, ref167, "skills-v1.67.0", guide167);
}

for (const [name, tree] of [
  ["first-node-csv-worker", "875ece5ea1589be0d37622e000eb920ba21169c4"],
  ["first-fastapi-worker", "66ee206577b9885c4d2e606349e228a0598acb17"],
  ["first-django-worker", "01d668aa79c1bfee7f29ce0ba11949322cc9454f"],
  ["approved-job-receipt", "376f3cf96906263e24b0bb36f0b5cc6794b43d9b"],
  ["first-pydantic-ai-worker", "c4aa441fe6d289bb00f5d7f2a0f35eaf5fc51121"],
  ["first-postgres-worker", "1e153f0b80c3434f42d90eb67ca9652172540441"],
  ["first-typescript-worker", "2d9c55f73771a534ade62c06b7475783dcd2a93c"],
  ["first-python-worker", "8d8bdac8718a8577812b67684c782256c03cf6fe"],
]) {
  checkPickerGuide(name, tree, "1.68.0", ref168, ref167, guide168(name));
  checkRepoId(name, tree, ref168, "skills-v1.68.0", guide168);
}

test("a 1.67.0 TypeScript install still verifies when the checkout guide changes", t => {
  const { project } = check(t);
  const script = join(project, "examples", "verify-skills.mjs");
  const fixture = join(project, "examples", "fixtures", "first-typescript-worker-1.67.0.txt");
  const current = join(project, "skills", typescript, "SKILL.md");
  const file = join(project, ".agents", "skills", typescript, "SKILL.md");
  cpSync(verify, script);
  cpSync(guide167(typescript), fixture);
  cpSync(guide166(typescript), current);
  const tag = "skills-v1.67.0";
  writeFileSync(file, githubInstall(typescript, fixture, "refs/tags/" + tag, typescriptTree167, false));
  const run = () => spawnSync(process.execPath,
    [script, "--offline", "--gh-installed", project, typescript + "@" + tag, "codex"], { encoding: "utf8" });
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  // Even a matching checkout must not mask an edited archive.
  cpSync(fixture, current);
  editSameSize(fixture);
  assert.match(run().stderr, /Source changed since the pinned GitHub CLI install/);
});

test("the Python picker starts with 1.64.0 and retains the plain source check", t => {
  const name = "first-python-worker";
  const guide = readFileSync(new URL("../docs/plugins.md", import.meta.url), "utf8");
  assert.ok(guide.includes("rev=" + ref168 + "\nskill=" + name));
  assert.ok(guide.includes(name + "@skills-v1.68.0"));
  assert.ok(guide.includes(name + "@skills-v1.67.0"));
  assert.ok(guide.includes(name + "@skills-v1.66.0"));
  assert.ok(guide.includes(name + "@skills-v1.65.0"));
  assert.ok(guide.includes(name + "@skills-v1.64.0"));
  assert.ok(guide.includes("--python-source"));
  const { run } = check(t, "codex");
  for (const selection of [name, name + "@" + ref163, name + "@skills-v1.63.0"])
    assert.notEqual(run(selection).status, 0);
});

test("document the current and first TypeScript picker releases", () => {
  const guide = readFileSync(new URL("../docs/plugins.md", import.meta.url), "utf8");
  assert.ok(guide.includes("rev=" + ref168 + "\nskill=" + typescript));
  assert.ok(guide.includes(typescript + "@skills-v1.68.0"));
  assert.ok(guide.includes(typescript + "@skills-v1.67.0"));
  assert.ok(guide.includes(typescript + "@skills-v1.66.0"));
  assert.ok(guide.includes(typescript + "@skills-v1.65.0"));
  assert.ok(guide.includes(typescript + "@skills-v1.64.0"));
  assert.ok(guide.includes(typescript + "@skills-v1.63.0"));
  assert.ok(guide.includes(typescript + "@skills-v1.62.0"));
  assert.ok(guide.includes(typescript + "@skills-v1.61.0"));
});

function checkRepoId(name, tree, commit, tag, guide) {
  test("GitHub CLI 2.108.0 checks the repository ID and all bytes for " + name + " " + tag, t => {
    const { project, run } = check(t, "codex", "claude-code");
    const codex = join(project, ".agents", "skills", name, "SKILL.md");
    const claude = join(project, ".claude", "skills", name, "SKILL.md");
    const digest = text => createHash("sha256").update(text).digest("hex");
    for (const pin of [true, false]) {
      const ref = pin ? commit : "refs/tags/" + tag;
      const version = pin ? commit : tag;
      const legacy = githubInstall(name, guide(name), ref, tree, pin);
      const current = legacy.replace("    github-tree-sha:", '    github-repo-id: "1502382555"\n    github-tree-sha:');
      const verify = () => run(name + "@" + version);
      if (name === receipt && tree === receiptTree) installReceipt(project, legacy);
      else if (name === receipt && tree === receiptTree157) installReceipt(project, legacy, receiptAcceptance157);
      else writeFileSync(claude, legacy);
      writeFileSync(codex, current);
      const result = verify();
      assert.equal(result.status, 0, result.stderr);
      for (const text of [current, legacy]) assert.ok(result.stdout.includes("sha256:" + digest(text)));
      if (name === "first-node-csv-worker") {
        const shared = run(name + "@" + version, ["github-copilot"]);
        assert.equal(shared.status, 0, shared.stderr);
        const row = { name, path: join(".agents", "skills", name), enabled: true, source: "project" };
        assert.equal(copilotList(project, [row], version).status, 0);
        assert.notEqual(copilotList(project, [row], pin ? tag : commit).status, 0);
      }
      writeFileSync(codex, current.replace("1502382555", "1502382556"));
      assert.match(verify().stderr, /differs from the reviewed file/);
      writeFileSync(codex, current);
      editSameSize(codex);
      assert.match(verify().stderr, /differs from the reviewed file/);
    }
  });
}

function checkPickerGuide(name, tree, version, ref, previous, source) {
  test("verify the " + version + " picker pin and tag independently for " + name, t => {
    const { project, run } = check(t, "codex", "claude-code");
    const file = join(project, ".agents", "skills", name, "SKILL.md");
    const claude = join(project, ".claude", "skills", name, "SKILL.md");
    const release = "skills-v" + version;
    const pinned = githubInstall(name, source, ref, tree, true);
    const tagged = githubInstall(name, source, "refs/tags/" + release, tree, false);
    const pin = () => run(name + "@" + ref);
    const tag = () => run(name + "@" + release);
    assert.notEqual(pin().status, 0, "A raw source copy has no installation metadata");
    if (name === receipt && tree === receiptTree) installReceipt(project, pinned);
    else if (name === receipt && tree === receiptTree157) installReceipt(project, pinned, receiptAcceptance157);
    else {
      writeFileSync(file, pinned);
      writeFileSync(claude, pinned);
    }
    const result = pin();
    assert.equal(result.status, 0, result.stderr);
    assert.notEqual(tag().status, 0);
    if (name === "first-node-csv-worker") {
      const item = { name, path: join(".agents", "skills", name), enabled: true, source: "project" };
      assert.equal(copilotList(project, [item], ref).status, 0);
      assert.notEqual(copilotList(project, [item], release).status, 0);
      writeFileSync(file, tagged);
      assert.equal(copilotList(project, [item], release).status, 0);
      assert.notEqual(copilotList(project, [item], ref).status, 0);
      writeFileSync(file, pinned);
    }
    assert.notEqual(run(name + "@" + previous).status, 0);
    writeFileSync(file, tagged);
    writeFileSync(claude, tagged);
    assert.equal(tag().status, 0);
    assert.notEqual(pin().status, 0);
    if (name === receipt) editSameSize(join(project, ".claude", "skills", name, "references", "acceptance.md"));
    else editSameSize(claude);
    assert.match(tag().stderr, /differ/);
  });
}

test("verify the 1.35.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref135, guide134, guide133, "deec9f138fa46c5eabcb3ae8d9a71c9e599f441f15c6b6f38ad8e6dc828c00b4");
});

test("verify the 1.36.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref136, guide136, guide134, "a72442215e5f3a5f200e107007e01417c7ddab0b5e8ee31d084a9994909600ec");
});

test("verify the 1.37.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref137, guide137, guide134, "a72442215e5f3a5f200e107007e01417c7ddab0b5e8ee31d084a9994909600ec");
});

test("verify the 1.38.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref138, guide138, guide134, "a72442215e5f3a5f200e107007e01417c7ddab0b5e8ee31d084a9994909600ec");
});

test("verify the 1.39.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref139, guide139, guide134, "a72442215e5f3a5f200e107007e01417c7ddab0b5e8ee31d084a9994909600ec");
});

test("verify the 1.40.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref140, guide140, guide134, "8d9cbe26f4fe50aed37ec34449b03b4d61cb2a03648221453d923715cf232044");
});

test("verify the 1.41.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref141, guide141, guide140, "71a3dd7e5d4046d3b9476f035d97dab590057d251f5dd1e1a3d8c0b518ed10c2");
});

function beforeNewWork(node) {
  const start = node.indexOf("3. **New?**");
  assert.ok(start > 0, "Missing the boundary between recovery and new work");
  return node.slice(0, start);
}

test("the temporary app trial separates review from permission to run imports", () => {
  const node = readFileSync(new URL("../skills/first-node-csv-worker/SKILL.md", import.meta.url), "utf8");
  assert.doesNotMatch(beforeNewWork(node), /--try-function/);
  const trial = node.split("## Try an app function before choosing a queue")[1].split("## Choose a queue")[0];
  const entry = "'./app/(reports)/[id]/report.mts#buildReport'";
  const command = "first-worker@0.69.0 --try-function " + entry;
  assert.ok(node.includes("first-worker@0.69.0 --init --from " + entry));
  const [intro, review, run, extra] = trial.split(command);
  assert.match(intro, /explicit approval to install and run/);
  assert.doesNotMatch(intro + review, /--run-trusted/);
  assert.match(review, /^\n[\s\S]*Only the entry is hashed[\s\S]*every import[\s\S]*separate approval/);
  assert.match(run, /^ --run-trusted --timing --timeout-ms 120000\n[\s\S]*calculationMs[\s\S]*No durable receipt/);
  assert.equal(extra, undefined);
  assert.doesNotMatch(trial, /--yes|--init/);
});

test("the Node guide imports the generated invoice route from the app", () => {
  const guide = readFileSync(new URL("../skills/first-node-csv-worker/SKILL.md", import.meta.url), "utf8");
  assert.ok(guide.includes('import { handleInvoiceRequest } from "./invoice-worker/route.mjs"'));
  assert.ok(Buffer.byteLength(guide) + 334 <= 32768);
});

test("the guides keep generated app paths out of OpenClaw file references", () => {
  // Keep these app paths out of standalone inline code that discovery checks on disk.
  for (const name of ["first-node-csv-worker", "first-typescript-worker", "first-postgres-worker"]) {
    const guide = readFileSync(new URL("../skills/" + name + "/SKILL.md", import.meta.url), "utf8");
    assert.doesNotMatch(guide, /`(?:\.\/invoice-worker|src)\/[\w./-]+\.(?:mjs|mts|tsx?)`/, name);
  }
});

test("the local import trial is separate from single-file staging", () => {
  const guide = readFileSync(new URL("../skills/first-node-csv-worker/SKILL.md", import.meta.url), "utf8");
  const comparison = guide.split("### Compare a staged copy offline")[1].split("--stage-job")[0];
  const named = guide.split("**Stage `first-job-v2/`.**")[1].split("--stage-job")[0];
  assert.match(comparison, /Skip staging if it imports helpers like `sum\.mts`/);
  assert.match(named, /Self-contained entries only/);
});

test("check restored exports and lost March replies before picking up work", () => {
  const current = name => readFileSync(new URL("../skills/" + name + "/SKILL.md", import.meta.url), "utf8");
  const node = current("first-node-csv-worker");
  const fastapi = current("first-fastapi-worker");
  for (const guide of [node, fastapi]) assert.ok(Buffer.byteLength(guide) <= 32768);
  const csv = node.split("### Check the monthly CSV")[1];
  assert.ok(beforeNewWork(node).includes("#check-the-monthly-csv"));
  assert.match(node, /#check-the-monthly-csv\)\. Skip setup\. Never resubmit\.[\s\S]*@primitivesystemsdev\/first-worker@0\.91\.0 --init/);
  assert.match(csv, /Stop app and workers.*original disk.*ID and month.*consistent backup[\s\S]*first-worker@0\.91\.0 --check-csv november 2026-11/);
  assert.match(csv, /Require exit 0.*pending.*succeeded.*status, ID and month.*status november.*or stop/);
  assert.match(csv, /#save-a-csv-from-an-older-starter[\s\S]*Pending and idle.*work-checked november 2026-11.*Repeat both checks/);
  assert.match(csv, /Succeeded\?[\s\S]*node save-csv\.mjs --check november 2026-11 november\.csv/);
  assert.doesNotMatch(csv, /node worker\.mjs (?:work|work-next|request)\s|--init\b/);
  assert.match(fastapi, /demo\.py receipt march[\s\S]*separate approval[\s\S]*demo\.py finish march/);
  const march = fastapi.split("**March demo CSV.**")[1].split("Owner 1 is fictional.")[0];
  assert.match(march, /succeeded.*--save-csv FILE.*only if listed.*--check-csv FILE.*if listed/);
  assert.ok(march.includes(String.raw`payment_cents,matched,minimum_invoices\r\n125,yes,2\r\n`));
});

test("verify the 1.42.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref142, guide142, guide141, "bc066a9d461d13803965602b00ad000607c2f5c0c79771f9e8c5463207b85a45");
});

test("verify the 1.43.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref143, guide143, guide141, "bc066a9d461d13803965602b00ad000607c2f5c0c79771f9e8c5463207b85a45");
});

test("verify the 1.44.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref144, guide144, guide141, "bc066a9d461d13803965602b00ad000607c2f5c0c79771f9e8c5463207b85a45");
});

test("verify the 1.45.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref145, guide145, guide144, "a691a6a959ae92873b1b2bb956d72642f183d641708d6419b4e18b87c7fc9d2b");
});

test("verify the 1.46.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref146, guide146, guide145, "d38a13c3b204a4561e4800066060ba65b77fd49912d9fbdf44583de2d119139c");
});

test("verify the 1.47.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref147, guide147, guide146, "1ce9c6dbaafc4cc3d4570b6226582cb7e1a207b53c465d7705c7ecc57b14cf06");
});

test("verify the 1.48.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref148, guide148, guide146, "1ce9c6dbaafc4cc3d4570b6226582cb7e1a207b53c465d7705c7ecc57b14cf06");
});

test("verify the 1.49.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref149, guide149, guide146, "1ce9c6dbaafc4cc3d4570b6226582cb7e1a207b53c465d7705c7ecc57b14cf06");
});

test("verify the 1.50.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref150, guide150, guide149, "9b391327d64816a4854d73159c058000e1dadc52e592e79458126e6726d8b5ac");
});

test("verify the 1.51.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref151, guide151, guide150, "d73894ad38cee33b3295a10426fcd10fc2b4668dbfa186c59ce61931d2391458");
});

test("verify the 1.52.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref152, guide152, guide151, "a7ce4fb90d9f2d744fc217a3be48a4060144e1aa2a62860217a69c013adedb6c");
});

test("verify the 1.53.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref153, guide153, guide151, "a7ce4fb90d9f2d744fc217a3be48a4060144e1aa2a62860217a69c013adedb6c");
});

test("verify the 1.54.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref154, guide154, guide151, "a7ce4fb90d9f2d744fc217a3be48a4060144e1aa2a62860217a69c013adedb6c");
});

test("verify the 1.55.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref155, guide155, guide151, "a7ce4fb90d9f2d744fc217a3be48a4060144e1aa2a62860217a69c013adedb6c");
});

test("verify the 1.56.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref156, guide156, guide151, "a7ce4fb90d9f2d744fc217a3be48a4060144e1aa2a62860217a69c013adedb6c");
});

test("verify the 1.57.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref157, guide157, guide151, "a7ce4fb90d9f2d744fc217a3be48a4060144e1aa2a62860217a69c013adedb6c");
});

test("verify the 1.58.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref158, guide158, guide151, "a7ce4fb90d9f2d744fc217a3be48a4060144e1aa2a62860217a69c013adedb6c");
});

test("verify the 1.59.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref159, guide159, guide151, "a7ce4fb90d9f2d744fc217a3be48a4060144e1aa2a62860217a69c013adedb6c");
});

test("verify the 1.60.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref160, guide160, guide151, "a7ce4fb90d9f2d744fc217a3be48a4060144e1aa2a62860217a69c013adedb6c");
});

test("verify the 1.61.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref161, guide161, guide151, "a7ce4fb90d9f2d744fc217a3be48a4060144e1aa2a62860217a69c013adedb6c");
});

test("verify the 1.62.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref162, guide162, guide161, "62771e3a1624c5bd710e07a81055f28b1f3287bc58405726b86d0ea6e53e2095");
});

test("verify the 1.63.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref163, guide163, guide161, "62771e3a1624c5bd710e07a81055f28b1f3287bc58405726b86d0ea6e53e2095");
});

test("verify the 1.64.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref164, guide164, guide161, "62771e3a1624c5bd710e07a81055f28b1f3287bc58405726b86d0ea6e53e2095");
});

test("verify the 1.65.0 Node sync and Copilot pin without changing the default", t => {
  const docs = readFileSync(new URL("../docs/plugins.md", import.meta.url), "utf8");
  for (const mode of ["--synced-worker", "--copilot-worker"]) {
    assert.ok(docs.includes(mode + " " + ref165));
  }
  checkWorkerPin(t, ref165, guide165, guide164, "cbcd23129f04aa85f622fb16c87a32717850d869a603c0c13c173d5acae181b3");
});

test("verify the 1.66.0 Node sync and Copilot pin without changing the default", t => {
  const docs = readFileSync(new URL("../docs/plugins.md", import.meta.url), "utf8");
  for (const mode of ["--synced-worker", "--copilot-worker"]) {
    assert.ok(docs.includes(mode + " " + ref166));
  }
  checkWorkerPin(t, ref166, guide166, guide164, "cbcd23129f04aa85f622fb16c87a32717850d869a603c0c13c173d5acae181b3", ref165);
});

test("verify the 1.67.0 Node sync and Copilot pin without changing the default", t => {
  checkWorkerPin(t, ref167, guide167, guide164, "cbcd23129f04aa85f622fb16c87a32717850d869a603c0c13c173d5acae181b3", ref166);
});

test("verify the 1.68.0 Node sync and Copilot pin without changing the default", t => {
  const docs = readFileSync(new URL("../docs/plugins.md", import.meta.url), "utf8");
  for (const mode of ["--synced-worker", "--copilot-worker"]) {
    assert.ok(docs.includes(mode + " " + ref168));
  }
  checkWorkerPin(t, ref168, guide168, guide164, "cbcd23129f04aa85f622fb16c87a32717850d869a603c0c13c173d5acae181b3", ref167);
});

test("the two PostgreSQL recovery paths precede setup in the standalone guides", () => {
  const current = name => readFileSync(new URL("../skills/" + name + "/SKILL.md", import.meta.url), "utf8");
  const node = current("first-node-csv-worker");
  const fastapi = current("first-fastapi-worker");
  const recovery = beforeNewWork(node);
  assert.ok(recovery.includes("monthly CLI demo only → `node demo.mjs confirm`"));
  assert.ok(recovery.includes("POST /reports/requests/confirm"));
  assert.ok(recovery.includes("`/api` prefix"));
  assert.ok(node.includes("--plan-next-report"));
  // The earlier PostgreSQL guide required a root app and an unused /reports.
  assert.ok(node.includes("/blob/" + ref150 + "/skills/first-postgres-worker/SKILL.md"));
  assert.ok(fastapi.split("## Run the sample")[0].includes("/api/reports/march"));
  assert.ok(fastapi.split("## Run the sample")[0].includes("/api/v1/reports/march"));
  assert.ok(fastapi.includes("/releases/tag/fastapi-postgres-worker-e0ca0c25"));
  assert.doesNotMatch(fastapi, /POST \/reports\/requests\/confirm/);
});

test("check a custom PostgreSQL request before generating another worker", () => {
  const guide = readFileSync(new URL("../skills/first-postgres-worker/SKILL.md", import.meta.url), "utf8");
  assert.ok(Buffer.byteLength(guide) <= 32768);
  const recovery = guide.split("## Check the fit")[0];
  assert.match(recovery, /#check-a-worker-after-an-interrupted-deploy[\s\S]*approved copy[\s\S]*confirm\(pool,/);
  assert.match(recovery, /confirm\(pool, \{ owner, id, input \}\)[\s\S]*checkBills\(id\)/);
  assert.ok(recovery.includes("node postgres-worker/server/demo.mjs confirm due-1 alice < sample.json"));
  assert.doesNotMatch(recovery, /--init|npx |node .*service\.mjs|node .*demo\.mjs (?:submit|work)/);
  const setup = guide.split("## Run your own TypeScript query\n")[1].split("\n## ")[0];
  assert.match(setup, /Verify ZIP SHA-256 \x60[a-f0-9]{64}\x60/);
  const trial = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.76.0 --init --postgres --bills";
  assert.ok(setup.includes("\n" + trial + "\n"));
  assert.ok(setup.indexOf(trial) < setup.indexOf("--report "));
  assert.match(setup.slice(setup.indexOf(trial), setup.indexOf("--report ")), /server\/query\.mts.*Prepare a disposable database.*due-1.*"overdue":2/s);
  assert.ok(setup.includes("test ! -e postgres-worker && test ! -L postgres-worker"));
  assert.ok(setup.includes("first-worker@0.57.0 --init --postgres --report './bills.mts#buildReport'"));
  assert.match(setup, /server\/report\.mjs[\s\S]*server\/job\.json[\s\S]*Stop on mismatch/);
  assert.doesNotMatch(setup, /--nextjs|--tanstack/);
});

test("Django pickup targets the saved March request and reads back the result", () => {
  const name = "first-django-worker";
  const guide = readFileSync(new URL("../skills/" + name + "/SKILL.md", import.meta.url), "utf8");
  const recovery = guide.split("## Finish one saved request")[1].split("## If the view still waits")[0];
  assert.ok(guide.includes("/releases/download/django-invoice-c623d1c8/django-invoice.zip"));
  const actions = recovery.split("```sh\n").slice(1).map(block => block.split("\n```")[0]);
  assert.equal(actions.length, 2);
  assert.doesNotMatch(actions[0], /--approve-demo|--work| init /);
  assert.match(actions[1], /--work-demo >\/dev\/null &&[\s\S]*saved=\$\(python -B -m django_invoice "\$queue"\)/);
  assert.match(actions[1], /march-close SUCCESSFUL\n\{"minimumInvoices": 2\}/);
  assert.doesNotMatch(actions.join("\n"), /--approve-demo|--work(?:\s|$)/);
});
