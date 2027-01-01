import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import {
  appendFileSync, linkSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync,
  symlinkSync, truncateSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const checkout = fileURLToPath(new URL('../', import.meta.url));
const cli = fileURLToPath(new URL('./check-catalog-copy.mjs', import.meta.url));
const readSkills = (path) => JSON.parse(readFileSync(join(checkout, path))).skills;
const guides = readSkills('skills/index.json');
const archives = readSkills('.well-known/agent-skills/index.json');
const nestedGuide = guides.find(({ files }) => files.some((path) => path.includes('/')));
const nestedFile = nestedGuide.files.find((path) => path.includes('/'));
const TOO_LARGE = 1024 * 1024 + 1;

const USAGE = /^Run node /;
const GUIDE = /^Use a GUIDE name /;
const PROJECT = /^PROJECT must be /;
const LOCK = /^The lock entry /;
const FOLDER = /^No copied guide folder /;
const FILES = /^Guide files are /;

// Recreate the documented copy layout from real source files without running the installer.
function install(t, guide = nestedGuide, agent = 'codex') {
  const temp = mkdtempSync(join(tmpdir(), 'catalog-copy-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const project = join(temp, 'project');
  const skills = join(project, agent === 'codex' ? '.agents' : '.claude', 'skills');
  const folder = join(skills, guide.name);
  const hash = createHash('sha256');
  for (const path of [...guide.files, 'LICENSE'].sort()) {
    const source = path === 'LICENSE' ? path : join(guide.name, path);
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    const data = readFileSync(join(checkout, 'skills', source));
    hash.update([path, data.length, ''].join('\0')).update(data);
    writeFileSync(join(folder, path), data);
  }
  const entry = {
    sourceType: 'well-known',
    installMode: 'copy',
    source: 'primitivesystemsdev.github.io',
    sourceUrl: 'https://primitivesystemsdev.github.io/examples/skills/',
    wellKnownDigest: archives.find(({ name }) => name === guide.name).digest,
    computedHash: hash.digest('hex'),
  };
  const lock = { version: 2, skills: { [guide.name]: entry, 'other-guide': { source: 'elsewhere' } } };
  const lockPath = join(project, 'skills-lock.json');
  const saveLock = () => writeFileSync(lockPath, JSON.stringify(lock));
  saveLock();
  return { temp, project, skills, folder, entry, lock, lockPath, saveLock };
}

function run(args, flags = [], input) {
  return spawnSync(process.execPath, [...flags, cli, ...args], {
    encoding: 'utf8', env: {}, timeout: 10_000, input,
  });
}

function passes(args, flags, input) {
  const result = run(args, flags, input);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, `OK ${args[1]} for ${args[2]} matches this checkout.\n`);
  assert.equal(result.status, 0);
}

function fails(args, hint, input) {
  const result = run(args, [], input);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, hint);
  assert.equal(result.stderr.trimEnd().split('\n').length, 1);
  assert.doesNotMatch(result.stderr, /UNTRUSTED|catalog-copy-/);
}

for (const guide of guides) {
  for (const agent of ['codex', 'claude-code']) {
    test(`accepts ${guide.name} for ${agent}`, (t) => {
      const { project } = install(t, guide, agent);
      passes([project, guide.name, agent]);
    });
  }
}

// Model the piped table. Location is the canonical skill directory.
const header = 'Name                 | Description | Description tokens | Content tokens | Location\n';
const row = (name, path) => [name.padEnd(24), 'Sample     ', '24'.padEnd(18), '400'.padEnd(14), path + '  ']
  .join(' | ') + '\n';

for (const guide of guides) {
  test('checks the directory Goose reports for ' + guide.name, (t) => {
    const { project, folder } = install(t, guide);
    const report = header + row('other', '/UNTRUSTED') + row(guide.name, realpathSync.native(folder));
    passes([project, guide.name, 'goose'], ['--permission', '--allow-fs-read=*'], report);
  });
}

test('requires an unambiguous Goose listing of the verified project copy', (t) => {
  const { project, folder } = install(t);
  const guide = nestedGuide.name;
  const correct = row(guide, realpathSync.native(folder));
  const wrong = row(guide, '/UNTRUSTED');
  const args = [project, guide, 'goose'];
  for (const input of ['', header, header + wrong, header + correct + wrong, correct,
    header + correct.replace('400', '...'), (header + correct).padEnd(TOO_LARGE, 'x')]) {
    fails(args, /^Pipe goose skills list /, input);
  }
  appendFileSync(join(folder, nestedFile), 'UNTRUSTED');
  fails(args, FILES, header + correct);
});

test('needs only filesystem read permission', (t) => {
  const { project } = install(t);
  passes([project, nestedGuide.name, 'codex'], ['--permission', '--allow-fs-read=*']);
});

test('accepts the project catalog and the picker for the same reviewed guide', (t) => {
  const copy = install(t);
  copy.entry.sourceUrl = 'https://primitivesystemsdev.github.io/examples/';
  copy.saveLock();
  passes([copy.project, nestedGuide.name, 'codex']);
});

test('separates a stale lock hash from changed files', (t) => {
  const copy = install(t);
  copy.entry.computedHash = '0'.repeat(64);
  copy.saveLock();
  fails([copy.project, nestedGuide.name, 'codex'], /^The files match but the lock hash differs/);
});

test('ignores unrelated installed guides', (t) => {
  const { project, skills } = install(t);
  symlinkSync('missing-target', join(skills, 'other-guide'));
  passes([project, nestedGuide.name, 'codex']);
});

const lockMutations = {
  'stale digest': ({ entry }) => { entry.wellKnownDigest = `sha256:${'0'.repeat(64)}`; },
  'other source type': ({ entry }) => { entry.sourceType = 'UNTRUSTED'; },
  'symlink install mode': ({ entry }) => { entry.installMode = 'symlink'; },
  'other source': ({ entry }) => { entry.source = 'UNTRUSTED'; },
  'other source URL': ({ entry }) => { entry.sourceUrl = 'https://UNTRUSTED.invalid/'; },
  'missing hash': ({ entry }) => { delete entry.computedHash; },
  'missing digest': ({ entry }) => { delete entry.wellKnownDigest; },
  'missing guide': ({ lock }) => { delete lock.skills[nestedGuide.name]; },
};
for (const [name, mutate] of Object.entries(lockMutations)) {
  test(`rejects lock with ${name}`, (t) => {
    const copy = install(t);
    mutate(copy);
    copy.saveLock();
    fails([copy.project, nestedGuide.name, 'codex'], LOCK);
  });
}

// Keep identical bytes outside the project so only the link itself can cause rejection.
function replaceWithLink({ temp }, path, link = symlinkSync) {
  const moved = join(temp, 'moved');
  renameSync(path, moved);
  link(moved, path);
}

const projectMutations = {
  'old lock version': ({ lock, saveLock }) => { lock.version = 1; saveLock(); },
  'invalid lock JSON': ({ lockPath }) => writeFileSync(lockPath, 'UNTRUSTED'),
  'missing lock': ({ lockPath }) => rmSync(lockPath),
  'oversize lock': ({ lockPath }) => truncateSync(lockPath, TOO_LARGE),
  'linked lock': (copy) => replaceWithLink(copy, copy.lockPath),
  'linked project': (copy) => replaceWithLink(copy, copy.project),
};
for (const [name, mutate] of Object.entries(projectMutations)) {
  test(`rejects ${name}`, (t) => {
    const copy = install(t);
    mutate(copy);
    fails([copy.project, nestedGuide.name, 'codex'], PROJECT);
  });
}

const fileMutations = {
  'different filename case': ({ folder }) => renameSync(join(folder, 'LICENSE'), join(folder, 'License')),
  'changed SKILL.md': ({ folder }) => appendFileSync(join(folder, 'SKILL.md'), 'UNTRUSTED'),
  'changed nested file': ({ folder }) => appendFileSync(join(folder, nestedFile), 'UNTRUSTED'),
  'changed license': ({ folder }) => appendFileSync(join(folder, 'LICENSE'), 'UNTRUSTED'),
  'missing nested file': ({ folder }) => rmSync(join(folder, nestedFile)),
  'missing license': ({ folder }) => rmSync(join(folder, 'LICENSE')),
  'extra file': ({ folder }) => writeFileSync(join(folder, 'UNTRUSTED'), ''),
  'extra nested file': ({ folder }) => writeFileSync(join(folder, dirname(nestedFile), 'UNTRUSTED'), ''),
  'extra empty folder': ({ folder }) => mkdirSync(join(folder, 'UNTRUSTED')),
  'oversize file': ({ folder }) => truncateSync(join(folder, 'SKILL.md'), TOO_LARGE),
  'folder in place of a file': ({ folder }) => {
    rmSync(join(folder, 'SKILL.md'));
    mkdirSync(join(folder, 'SKILL.md'));
  },
  'symlinked file': (copy) => replaceWithLink(copy, join(copy.folder, 'SKILL.md')),
  'hard-linked file': (copy) => replaceWithLink(copy, join(copy.folder, 'SKILL.md'), linkSync),
  'symlinked nested folder': (copy) => replaceWithLink(copy, join(copy.folder, dirname(nestedFile))),
};
for (const [name, mutate] of Object.entries(fileMutations)) {
  test(`rejects ${name}`, (t) => {
    const copy = install(t);
    mutate(copy);
    fails([copy.project, nestedGuide.name, 'codex'], FILES);
  });
}

test('rejects linked guide and parent folders', (t) => {
  for (const key of ['folder', 'skills']) {
    const copy = install(t);
    replaceWithLink(copy, copy[key]);
    fails([copy.project, nestedGuide.name, 'codex'], FOLDER);
  }
});

test('rejects a copy installed for the other agent', (t) => {
  const { project } = install(t);
  fails([project, nestedGuide.name, 'claude-code'], FOLDER);
});

test('rejects invalid arguments without echoing them', (t) => {
  const { project } = install(t);
  const { name } = nestedGuide;
  for (const args of [[], [project, name], ['', name, 'codex'], [project, name, 'UNTRUSTED'],
    [project, name, 'codex', 'UNTRUSTED']]) fails(args, USAGE);
  for (const guide of ['', 'UNTRUSTED\u001b[31m', `../skills/${name}`, '__proto__']) {
    fails([project, guide, 'codex'], GUIDE);
  }
});
