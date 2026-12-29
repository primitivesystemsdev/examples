import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { replay } from './replay.mjs';
import { runSizing } from './size.mjs';

const execFileAsync = promisify(execFile);
const script = fileURLToPath(new URL('./measure-exports.mjs', import.meta.url));

test('one measured worker log feeds observed and modeled sizing', async (t) => {
  // The child's cwd and temp root are both this directory, so any leftover is visible.
  const root = await mkdtemp(join(tmpdir(), 'timing-log-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));

  const { stdout, stderr } = await execFileAsync(process.execPath, [script, '--timing-log'], {
    cwd: root,
    env: { TMPDIR: root, TMP: root, TEMP: root },
    encoding: 'buffer',
  });
  assert.equal(stderr.toString(), '');
  assert.deepEqual(await readdir(root), [], 'measurement must remove its temporary files');

  const lines = stdout.toString().split('\n');
  assert.equal(lines.pop(), '', 'log must end with a newline');
  assert.equal(lines.length, 6);
  const log = lines.map((line) => JSON.parse(line));

  let previousFinish = 0;
  for (const entry of log) {
    assert.deepEqual(Object.keys(entry).sort(), ['arrivedAtMs', 'finishedAtMs', 'startedAtMs']);
    const { arrivedAtMs, startedAtMs, finishedAtMs } = entry;
    assert.equal(arrivedAtMs, 0);
    assert.ok(Number.isSafeInteger(startedAtMs) && Number.isSafeInteger(finishedAtMs));
    assert.ok(startedAtMs >= previousFinish, 'jobs must not overlap');
    assert.ok(finishedAtMs > startedAtMs);
    previousFinish = finishedAtMs;
  }

  // Split inside the first record to cover chunk boundaries.
  const chunks = [stdout.subarray(0, 7), stdout.subarray(7)];
  const result = await runSizing(['200', '4', '--timing-log'], chunks);

  assert.deepEqual(result.observed, {
    maxWaitMs: Math.max(...log.map((job) => job.startedAtMs - job.arrivedAtMs)),
    maxTotalMs: Math.max(...log.map((job) => job.finishedAtMs - job.arrivedAtMs)),
    lastFinishMs: Math.max(...log.map((job) => job.finishedAtMs)),
  });

  // The model uses measured run times, not the observed waits.
  const rows = log.map((job) => [job.arrivedAtMs, job.finishedAtMs - job.startedAtMs]);
  const modeled = [1, 2, 3, 4].map((slots) => {
    const { schedule, count, ...summary } = replay(rows, { slots, deadlineMs: 200 });
    return summary;
  });
  assert.equal(result.count, 6);
  assert.deepEqual(result.comparisons, modeled);
  assert.doesNotMatch(JSON.stringify(result), /"(?:id|month|sha256|r[1-6])"/);
});
