// Check one guide installed by skills@1.12.2 --project --copy against this trusted checkout.
// Read-only and offline. Failures print one fixed hint and never echo project data or paths.
import { createHash } from 'node:crypto';
import {
  closeSync, constants, fstatSync, lstatSync, openSync, opendirSync, readFileSync, readSync, realpathSync,
} from 'node:fs';
import { join, posix, resolve } from 'node:path';

const LICENSE_SHA256 = 'e50040d3e65743d8190ef804b93462ebbc8759d954a616d8d5dc54b27e5f6f7c';
const MAX_BYTES = 1024 * 1024;
const AGENT_FOLDERS = new Map([['codex', '.agents'], ['claude-code', '.claude'], ['goose', '.agents']]);
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SOURCES = new Set([
  'https://primitivesystemsdev.github.io/examples/',
  'https://primitivesystemsdev.github.io/examples/skills/',
]);
const SAFE_PATH = /^[\w-][\w.-]*(\/[\w-][\w.-]*)*$/; // No absolute paths or dot segments.
const HEX = /^[0-9a-f]{64}$/;

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const trusted = (path) => readFileSync(new URL(`../${path}`, import.meta.url));

function need(condition) {
  if (!condition) throw new Error('Check failed');
}

// Replace any error inside a step with its fixed hint.
function step(hint, run) {
  try {
    return run();
  } catch {
    throw new Error(hint);
  }
}

// Return guide name -> { digest, files }, where files maps each path to its SHA256.
function loadCatalog() {
  const guides = JSON.parse(trusted('skills/index.json')).skills;
  const entries = JSON.parse(trusted('.well-known/agent-skills/index.json')).skills;
  const archives = new Map(entries.map((entry) => [entry.name, entry]));
  const catalog = new Map();
  need(sha256(trusted('skills/LICENSE')) === LICENSE_SHA256);

  for (const { name, version, files: paths } of guides) {
    const hashes = version.split('.');
    const archive = archives.get(name);
    need(NAME.test(name) && paths.length > 0 && paths.length === hashes.length);
    need(paths.every((path) => SAFE_PATH.test(path)) && hashes.every((hash) => HEX.test(hash)));
    need(archive.type === 'archive' && archive.digest.startsWith('sha256:'));
    need(HEX.test(archive.digest.slice('sha256:'.length)));

    const files = new Map(paths.map((path, index) => [path, hashes[index]]));
    files.set('LICENSE', LICENSE_SHA256);
    need(files.size === paths.length + 1);
    catalog.set(name, { digest: archive.digest, files });
  }
  need(catalog.size === guides.length);
  need(catalog.size === entries.length && catalog.size === archives.size);
  return catalog;
}

function readProjectFile(path) {
  need(lstatSync(path).isFile());
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    need(stat.isFile() && stat.nlink === 1 && stat.size <= MAX_BYTES);
    const data = Buffer.alloc(stat.size + 1); // The spare byte detects growth while reading.
    let length = 0;
    let count;
    while ((count = readSync(fd, data, length, data.length - length, null)) > 0) length += count;
    need(length === stat.size);
    return data.subarray(0, length);
  } finally {
    closeSync(fd);
  }
}

function checkFiles(root, files) {
  const folders = new Set(['']);
  for (const path of files.keys()) {
    // Add parents first so a linked parent is rejected before its children are listed.
    for (let end = path.indexOf('/'); end !== -1; end = path.indexOf('/', end + 1)) {
      folders.add(path.slice(0, end));
    }
  }
  for (const folder of folders) {
    const location = join(root, folder);
    need(lstatSync(location).isDirectory());
    const children = new Set(
      [...folders, ...files.keys()].filter((path) => path && (posix.dirname(path) === (folder || '.'))),
    );
    const dir = opendirSync(location);
    try {
      for (let item; (item = dir.readSync()); ) need(children.delete(posix.join(folder, item.name)));
      need(children.size === 0);
    } finally {
      dir.closeSync();
    }
  }
  // skills@1.12.2 hashes sorted path, size and content. All reviewed paths are
  // ASCII and all files are LF-only text, checked byte for byte before use.
  const combined = createHash('sha256');
  for (const path of [...files.keys()].sort()) {
    const bytes = readProjectFile(join(root, path));
    need(sha256(bytes) === files.get(path) && !bytes.includes('\r\n') && !bytes.includes(0));
    combined.update(path).update('\0').update(String(bytes.length)).update('\0').update(bytes);
  }
  return combined.digest('hex');
}

// Goose 1.64.0 prints one row per selected skill. Never open a path from its report.
async function checkGooseList(guide, installed) {
  try {
    need(!process.stdin.isTTY);
    const chunks = [];
    let size = 0;
    for await (const chunk of process.stdin) {
      size += chunk.length;
      need(size <= MAX_BYTES);
      chunks.push(chunk);
    }
    const rows = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)).split(/\r?\n/);
    const header = rows.shift().split(' | ').map(cell => cell.trimEnd());
    need(header.length === 5 && header.join('|') === 'Name|Description|Description tokens|Content tokens|Location');
    const matches = rows.filter(row => row.split(' | ', 1)[0].trimEnd() === guide);
    need(matches.length === 1);
    const cells = matches[0].split(' | ').map(cell => cell.trimEnd());
    need(cells.length === 5 && cells.slice(2, 4).every(count => /^[1-9]\d*$/.test(count)));
    need(cells[4] === realpathSync.native(installed));
  } catch {
    throw new Error('Pipe goose skills list from this project. Check that Goose lists exactly one match at the verified folder.');
  }
}

async function check(args) {
  const [project, guide, agent] = args;
  step('Run node examples/check-catalog-copy.mjs PROJECT GUIDE codex|claude-code|goose', () => {
    need(args.length === 3 && project && AGENT_FOLDERS.has(agent));
  });
  const catalog = step('This checkout is incomplete or inconsistent. Use a fresh trusted checkout.', loadCatalog);
  const expected = catalog.get(guide);
  step('Use a GUIDE name listed in skills/index.json.', () => need(expected));

  const { root, lock } = step(
    'PROJECT must be a real folder with a regular version 2 skills-lock.json of at most 1 MiB.',
    () => {
      const root = resolve(project);
      need(lstatSync(root).isDirectory());
      const lock = JSON.parse(readProjectFile(join(root, 'skills-lock.json')));
      need(lock.version === 2);
      return { root, lock };
    },
  );

  const recorded = step('The lock entry does not match this checkout. Check the install source and compare against the matching checkout.', () => {
    const entry = lock.skills[guide];
    need(entry.sourceType === 'well-known');
    need(entry.installMode === 'copy');
    need(entry.source === 'primitivesystemsdev.github.io');
    need(SOURCES.has(entry.sourceUrl));
    need(entry.wellKnownDigest === expected.digest);
    need(typeof entry.computedHash === 'string' && HEX.test(entry.computedHash));
    return entry.computedHash;
  });

  const installed = step('No copied guide folder was found for this agent. Check the agent name and look for a regular project copy.', () => {
    let folder = root;
    for (const part of [AGENT_FOLDERS.get(agent), 'skills', guide]) {
      folder = join(folder, part);
      need(lstatSync(folder).isDirectory());
    }
    return folder;
  });

  const calculated = step('Guide files are missing, changed, extra, linked or too large. Keep the folder intact for review.', () => {
    return checkFiles(installed, expected.files);
  });
  step('The files match but the lock hash differs. Review skills-lock.json before continuing.',
    () => need(recorded === calculated));
  if (agent === 'goose') await checkGooseList(guide, installed);
  return `OK ${guide} for ${agent} matches this checkout.`;
}

try {
  console.log(await check(process.argv.slice(2)));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
