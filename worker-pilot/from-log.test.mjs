import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseTrace, replay } from './replay.mjs';

const CLI = fileURLToPath(new URL('./from-log.mjs', import.meta.url));
const T0 = 1_700_000_000_000;
const DAY = 86_400_000;
const MAX_BYTES = 2 * 1024 * 1024;
const SHAPE = 'expected only arrivedAtMs, startedAtMs and finishedAtMs as unsigned integers';

const run = (input, args = []) =>
  spawnSync(process.execPath, [CLI, ...args], { input, encoding: 'utf8' });

// Times are offsets from T0.
const line = (arrived, started, finished) => `${JSON.stringify({
  arrivedAtMs: T0 + arrived, startedAtMs: T0 + started, finishedAtMs: T0 + finished,
})}\n`;

function accepts(input, csv, summary) {
  const { status, stdout, stderr } = run(input);
  assert.equal(stderr, `${summary}\n`);
  assert.equal(stdout, csv);
  assert.equal(status, 0);
  return stdout;
}

// Exact stderr also proves that no input is echoed.
function refuses(input, message, args) {
  const { status, stdout, stderr } = run(input, args);
  assert.equal(stderr, `from-log: ${message}\n`);
  assert.equal(stdout, '');
  assert.equal(status, 1);
}

test('completion-ordered rows with a waited job match a two-slot replay', () => {
  const log = line(100, 100, 400) + line(200, 400, 500) + line(0, 0, 900);
  const csv = accepts(log, '0,900\n100,300\n200,100\n',
    'Observed 3 attempts, maxWaitMs 200, lastFinishMs 900');

  const rows = parseTrace(csv);
  assert.deepEqual(rows, [[0, 900], [100, 300], [200, 100]]);
  const two = replay(rows, { slots: 2, deadlineMs: 1000 });
  assert.equal(two.maxWaitMs, 200);
  assert.equal(two.lastFinishMs, 900);
  assert.equal(replay(rows, { slots: 1, deadlineMs: 1000 }).maxWaitMs, 1000);
});

test('arrival ties keep input order', () => {
  accepts(line(5, 5, 35) + line(5, 5, 15) + line(0, 0, 7) + line(5, 5, 25),
    '0,7\n5,30\n5,10\n5,20\n', 'Observed 4 attempts, maxWaitMs 0, lastFinishMs 35');
});

test('any key order, inner spaces, CRLF and a missing final newline are accepted', () => {
  accepts('{ "finishedAtMs": 9, "arrivedAtMs": 0, "startedAtMs": 4 }\r\n'
    + '{"arrivedAtMs":2,"startedAtMs":9,"finishedAtMs":10}',
  '0,5\n2,1\n', 'Observed 2 attempts, maxWaitMs 7, lastFinishMs 10');
});

const raw = (a, s, f) => `{"arrivedAtMs":${a},"startedAtMs":${s},"finishedAtMs":${f}}\n`;
const good = raw(1, 2, 3);

for (const [name, input, message] of [
  ['empty input', '', 'input is empty'],
  ['a blank row', `${good}\n${good}`, `row 2: ${SHAPE}`],
  ['a trailing blank row', `${good}\n`, `row 2: ${SHAPE}`],
  ['trailing private text', `${good}${good}private-token`, `row 3: ${SHAPE}`],
  ['a truncated last row', good + good.slice(0, -3), `row 2: ${SHAPE}`],
  ['two objects on one row', good.trim() + good, `row 1: ${SHAPE}`],
  ['an array', '[1,2,3]\n', `row 1: ${SHAPE}`],
  ['an extra field', '{"arrivedAtMs":1,"startedAtMs":2,"finishedAtMs":3,"user":"private"}\n', `row 1: ${SHAPE}`],
  ['a missing field', '{"arrivedAtMs":1,"startedAtMs":2}\n', `row 1: ${SHAPE}`],
  ['a duplicate field', '{"arrivedAtMs":1,"startedAtMs":2,"startedAtMs":3}\n', `row 1: ${SHAPE}`],
  ['a fourth duplicate field', '{"arrivedAtMs":1,"startedAtMs":2,"finishedAtMs":3,"finishedAtMs":4}\n', `row 1: ${SHAPE}`],
  ['a quoted number', raw('"1"', 2, 3), `row 1: ${SHAPE}`],
  ['null', raw('null', 2, 3), `row 1: ${SHAPE}`],
  ['a fraction', raw(1, 2, '3.5'), `row 1: ${SHAPE}`],
  ['an exponent', raw(1, 2, '3e3'), `row 1: ${SHAPE}`],
  ['a negative time', raw(-1, 2, 3), `row 1: ${SHAPE}`],
  ['an unsafe integer', raw(1, 2, '9007199254740993'), 'row 1: a time is not a safe integer'],
  ['a start before arrival', raw(2, 1, 3), 'row 1: startedAtMs is before arrivedAtMs'],
  ['zero elapsed time', raw(1, 2, 2), 'row 1: finishedAtMs must be after startedAtMs'],
  ['a finish before start', raw(1, 3, 2), 'row 1: finishedAtMs must be after startedAtMs'],
  ['a BOM', `\uFEFF${good}`, 'Timing log must not start with a BOM.'],
  ['invalid UTF-8', Buffer.concat([Buffer.from(good), Buffer.from([0xff])]), 'Timing log must be valid UTF-8.'],
]) {
  test(`refuses ${name}`, () => refuses(input, message));
}

test('refuses arguments without echoing them', () => {
  refuses(good, 'takes no arguments, pipe NDJSON to stdin', ['private.log']);
});

test('run time is limited to one day', () => {
  accepts(line(0, 0, DAY), `0,${DAY}\n`, `Observed 1 attempts, maxWaitMs 0, lastFinishMs ${DAY}`);
  refuses(line(0, 0, DAY + 1), `row 1: run time exceeds ${DAY} ms`);
});

test('the arrival window is limited to one day and errors name the input row', () => {
  accepts(line(DAY, DAY, DAY + 1) + line(0, 0, 1), `0,1\n${DAY},1\n`,
    `Observed 2 attempts, maxWaitMs 0, lastFinishMs ${DAY + 1}`);
  refuses(line(DAY + 1, DAY + 1, DAY + 2) + line(0, 0, 1),
    `row 1: arrival is over ${DAY} ms after the earliest`);
});

test('row count is limited to 10000', () => {
  const full = line(0, 0, 1).repeat(10_000);
  const csv = accepts(full, '0,1\n'.repeat(10_000),
    'Observed 10000 attempts, maxWaitMs 0, lastFinishMs 1');
  assert.equal(parseTrace(csv).length, 10_000);
  refuses(full + good, 'row 10001: more than 10000 rows');
});

test('input is limited to 2 MiB', () => {
  accepts(good.padStart(MAX_BYTES), '0,1\n', 'Observed 1 attempts, maxWaitMs 1, lastFinishMs 2');
  refuses(good.padStart(MAX_BYTES + 1), 'Timing log exceeds 2 MiB.');
});
