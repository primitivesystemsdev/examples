import { closeSync, constants, fstatSync, openSync, readFileSync, writeFileSync } from 'node:fs';

// Only the four build times belong in the job. Keep the runner's diagnostics here.
function durations(): number[] {
  const fd = openSync('run.json', constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const info = fstatSync(fd);
    if (!info.isFile() || info.size > 1_048_576) throw new Error();
    const { script_status, exit_code, stdout } = JSON.parse(readFileSync(fd, 'utf8'));
    if (script_status !== 'exit 0' || exit_code !== 0 || stdout.truncated !== false ||
        typeof stdout.text !== 'string' || Buffer.byteLength(stdout.text) !== stdout.bytes) {
      throw new Error();
    }
    const { items, truncated } = JSON.parse(stdout.text);
    if (truncated !== false || !Array.isArray(items) || items.length !== 4 ||
        !items.every(value => Number.isSafeInteger(value) && value >= 0)) {
      throw new Error();
    }
    return items;
  } finally {
    closeSync(fd);
  }
}

let values: number[];
try {
  values = durations();
} catch {
  console.error('Check run.json, stdout and both pages. Expected four build times.');
  process.exit(1);
}

try {
  writeFileSync('sample.json', JSON.stringify(values), { flag: 'wx', mode: 0o600 });
  console.log(values.length, 'builds, longest', Math.max(...values), 'ms');
} catch {
  console.error('Cannot create sample.json. Keep any existing file and inspect the directory.');
  process.exitCode = 1;
}
