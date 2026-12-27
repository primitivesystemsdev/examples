import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// A small fixture in the runner's JSON shape. No MCP server or runner needed.
const times = [120, 260, 180, 720];
function runFile(items = times, truncated = false) {
  const text = JSON.stringify({ items, truncated }) + '\n';
  return {
    script_status: 'exit 0', exit_code: 0,
    stdout: { text, bytes: Buffer.byteLength(text), truncated: false },
    diagnostics: 'test metadata'
  };
}

const cwd = mkdtempSync(join(tmpdir(), 'build report '));
const run = (args, status = 0) => {
  const child = spawnSync(process.execPath, args, { cwd, timeout: 15_000, encoding: 'utf8' });
  assert.ifError(child.error);
  assert.equal(child.status, status, child.stderr);
  assert.ok(!child.stderr.includes('test metadata'));
  return child.stdout.trim();
};

try {
  for (const file of ['snapshot.mts', 'report.mts']) {
    copyFileSync(new URL(file, import.meta.url), join(cwd, file));
  }
  const sample = join(cwd, 'sample.json');
  const save = input => writeFileSync(join(cwd, 'run.json'), JSON.stringify(input));
  const good = runFile();
  for (const bad of [
    { ...good, exit_code: 1 },
    { ...good, script_status: 'timeout' },
    { ...good, stdout: { ...good.stdout, truncated: true } },
    { ...good, stdout: { ...good.stdout, bytes: good.stdout.bytes + 1 } },
    runFile(times.slice(0, 2), true),
    runFile(times, true),
    runFile(times.slice(0, 3)),
    runFile([120, 260, 180, -1]),
  ]) {
    save(bad);
    run(['snapshot.mts'], 1);
    assert.equal(existsSync(sample), false);
  }
  save(good);
  assert.equal(run(['snapshot.mts']), '4 builds, longest 720 ms');
  save(runFile([1, 2, 3, 4]));
  run(['snapshot.mts'], 1);
  assert.equal(readFileSync(sample, 'utf8'), JSON.stringify(times));

  const cli = fileURLToPath(new URL('../first-worker.mjs', import.meta.url));
  run([cli, '--init', '--from', './report.mts#report']);
  const worker = 'first-job/worker.mjs';
  const id = 'builds-1';
  const step = (action, file = 'sample.json') => [worker, action, id, '--input-file', file];
  const state = () => JSON.parse(run(step('confirm'))).status;
  run([worker, 'check-module']);
  run(step('request')); // Ignore the receipt. A fresh caller can check it.
  assert.equal(state(), 'pending');
  writeFileSync(join(cwd, 'changed.json'), '[1,2,3,4]');
  assert.equal(JSON.parse(run(step('confirm', 'changed.json'))).status, 'conflict');
  run(step('work-checked', 'changed.json'), 1);
  assert.equal(state(), 'pending');
  run([worker, 'work-checked', id, '--timeout-ms', '120000', '--input-file', 'sample.json']);
  assert.equal(state(), 'succeeded');
  const answer = JSON.parse(run(step('result-checked')));
  assert.deepEqual(answer, { over200ms: 2 });
  assert.deepEqual(JSON.parse(run([worker, 'summary'])), { pending: 0, completed: 1 });
  console.log(answer);
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
