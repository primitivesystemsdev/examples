import assert from 'node:assert/strict';
import { test } from 'node:test';
import { logTrace } from './log-trace.mjs';
import { createWindow } from './observe.mjs';
import { parseTrace, replay } from './replay.mjs';

const MS = 1_000_000n;
const DAY = 86_400_000n * MS;

// Starts away from zero so the tests also prove arrivals are relative.
function fakeClock() {
  let ns = 5_000n * MS;
  const now = () => ns;
  now.advance = (step) => { ns += step; };
  return now;
}

test('excludes waits and keeps arrival order when starts and finishes are out of order', async () => {
  const clock = fakeClock();
  const w = createWindow(clock);
  const gateA = Promise.withResolvers();
  const gateB = Promise.withResolvers();

  const a = w.arrive();
  clock.advance(10_900_000n);
  const b = w.arrive(); // 10.9 ms, rounds down to 10
  clock.advance(90n * MS);
  const runB = b.run(() => gateB.promise);
  clock.advance(50n * MS);
  const runA = a.run(() => gateA.promise);
  clock.advance(20n * MS + 1n);
  gateA.resolve('a');
  assert.equal(await runA, 'a'); // 20 ms + 1 ns, rounds up to 21
  clock.advance(30n * MS);
  gateB.resolve('b');
  assert.equal(await runB, 'b'); // 100 ms + 1 ns, rounds up to 101

  const text = w.csv();
  assert.equal(text, '0,21\n10,101\n');
  const rows = parseTrace(text);
  assert.deepEqual(rows, [[0, 21], [10, 101]]);
  const result = replay(rows, { slots: 1, deadlineMs: 100 });
  assert.equal(result.maxWaitMs, 11);
  assert.equal(result.lastFinishMs, 122);
  assert.equal(result.late, 1);
});

test('passes through values and thrown errors, and records only timings', async () => {
  const clock = fakeClock();
  const w = createWindow(clock);
  const [first, second, third] = [w.arrive(), w.arrive(), w.arrive()];
  const value = { customer: 'private' };
  const error = new Error('private');

  assert.equal(await first.run(async () => { clock.advance(2n * MS); return value; }), value);
  await assert.rejects(
    second.run(() => { clock.advance(3n * MS); throw error; }),
    (thrown) => thrown === error,
  );
  await assert.rejects(
    third.run(async () => { clock.advance(4n * MS); throw error; }),
    (thrown) => thrown === error,
  );
  assert.equal(w.csv(), '0,2\n0,3\n0,4\n');
});

test('runs each arrival once', async () => {
  const w = createWindow(fakeClock());
  const job = w.arrive();
  const gate = Promise.withResolvers();
  let calls = 0;
  const task = () => { calls++; return gate.promise; };

  await assert.rejects(job.run(), TypeError); // Does not use up the arrival.
  const running = job.run(task);
  await assert.rejects(job.run(task), /already been run/);
  gate.resolve();
  await running;
  await assert.rejects(job.run(task), /already been run/);
  assert.equal(calls, 1);
  assert.equal(w.csv(), '0,1\n');
});

test('refuses empty and unfinished windows', async () => {
  const w = createWindow(fakeClock());
  assert.throws(() => w.csv(), /no arrivals/);

  const job = w.arrive();
  assert.throws(() => w.csv(), /unfinished/);
  const gate = Promise.withResolvers();
  const running = job.run(() => gate.promise);
  assert.throws(() => w.csv(), /unfinished/);
  gate.resolve();
  await running;
  assert.equal(w.csv(), '0,1\n');

  w.arrive();
  assert.throws(() => w.csv(), /unfinished/);
});

test('rounds back-to-back short runs up to at least 1 ms', async () => {
  const clock = fakeClock();
  const w = createWindow(clock);
  for (const elapsed of [0n, 1n, MS, MS + 1n]) {
    await w.arrive().run(() => clock.advance(elapsed));
  }
  assert.equal(w.csv(), '0,1\n0,1\n0,1\n1,2\n');
});

test('works with the default clock', async () => {
  const w = createWindow();
  await w.arrive().run(() => {});
  await w.arrive().run(() => {});
  const rows = parseTrace(w.csv());
  assert.equal(rows.length, 2);
  assert.equal(rows[0][0], 0);
});

test('accepts the largest arrival and run, then refuses a later arrival', async () => {
  const clock = fakeClock();
  const w = createWindow(clock);
  await w.arrive().run(() => clock.advance(DAY));
  await w.arrive().run(() => {});
  assert.deepEqual(parseTrace(w.csv()), [[0, 86_400_000], [86_400_000, 1]]);

  clock.advance(MS);
  assert.equal(await w.arrive().run(() => 'done'), 'done');
  assert.throws(() => w.csv(), /an arrival is more than/);
});

test('refuses a run over the limit without changing its result', async () => {
  const clock = fakeClock();
  const w = createWindow(clock);
  assert.equal(await w.arrive().run(() => { clock.advance(DAY + 1n); return 'done'; }), 'done');
  assert.throws(() => w.csv(), /a run took more than/);
});

test('accepts 10,000 arrivals and refuses one more without blocking its work', async () => {
  const w = createWindow(fakeClock());
  for (let i = 0; i < 10_000; i++) await w.arrive().run(() => {});
  assert.equal(parseTrace(w.csv()).length, 10_000);

  assert.equal(await w.arrive().run(() => 'done'), 'done');
  assert.throws(() => w.csv(), /more than 10000 arrivals/);
});

test('a backward clock spoils the window but not the task', async () => {
  const clock = fakeClock();
  const w = createWindow(clock);
  const error = new Error('task failed');
  await assert.rejects(
    w.arrive().run(() => { clock.advance(-1n); throw error; }),
    (thrown) => thrown === error,
  );
  assert.throws(() => w.csv(), /clock went backward/);

  clock.advance(DAY);
  assert.equal(await w.arrive().run(() => 'done'), 'done');
  assert.throws(() => w.csv(), /clock went backward/);
});

test('a broken clock spoils the window but not the task', async () => {
  for (const now of [() => { throw new Error('clock failed'); }, () => 1]) {
    const w = createWindow(now);
    assert.equal(await w.arrive().run(() => 'done'), 'done');
    assert.throws(() => w.csv(), /did not return a bigint/);
  }
});

test('timing log keeps tied arrivals in order and records queue delay', async () => {
  const clock = fakeClock();
  const w = createWindow(clock);
  const gateA = Promise.withResolvers();
  const gateB = Promise.withResolvers();

  const a = w.arrive();
  const b = w.arrive();
  clock.advance(10_900_000n);
  const c = w.arrive(); // 10.9 ms, rounds down to 10
  clock.advance(9_100_000n);
  const runB = b.run(() => gateB.promise); // 20 ms
  clock.advance(5n * MS);
  const runA = a.run(() => gateA.promise); // 25 ms
  clock.advance(5n * MS);
  gateB.resolve();
  await runB; // 30 ms
  clock.advance(10_500_000n);
  await c.run(() => clock.advance(2n * MS)); // 40.5 to 42.5 ms
  clock.advance(7_500_000n);
  gateA.resolve();
  await runA; // 50 ms

  const text = w.timingLog();
  assert.equal(text, [
    '{"arrivedAtMs":0,"startedAtMs":25,"finishedAtMs":50}\n',
    '{"arrivedAtMs":0,"startedAtMs":20,"finishedAtMs":30}\n',
    '{"arrivedAtMs":10,"startedAtMs":40,"finishedAtMs":42}\n',
  ].join(''));
  const { rows, observed } = logTrace(text);
  assert.deepEqual(rows, [[0, 25], [0, 10], [10, 2]]);
  assert.deepEqual(rows, parseTrace(w.csv()));
  assert.deepEqual(observed, { maxWaitMs: 30, maxTotalMs: 50, lastFinishMs: 50 });
});

test('timing log run times match csv after rounding', async () => {
  const clock = fakeClock();
  const w = createWindow(clock);
  for (const elapsed of [0n, 1n, MS, MS + 1n]) {
    await w.arrive().run(() => clock.advance(elapsed));
  }
  clock.advance(899_998n);
  const queued = w.arrive(); // 2.9 ms
  clock.advance(100_000n);
  await queued.run(() => clock.advance(MS)); // A 0.1 ms wait crosses a millisecond and reads as 1.

  const { rows, observed } = logTrace(w.timingLog());
  assert.deepEqual(rows, [[0, 1], [0, 1], [0, 1], [1, 2], [2, 1]]);
  assert.deepEqual(rows, parseTrace(w.csv()));
  assert.deepEqual(observed, { maxWaitMs: 1, maxTotalMs: 2, lastFinishMs: 4 });
});

test('timing log counts failed jobs once and adds no clock reads', async () => {
  const clock = fakeClock();
  let reads = 0;
  const w = createWindow(() => { reads++; return clock(); });
  const [first, second] = [w.arrive(), w.arrive()];
  const error = new Error('private');
  const isError = (thrown) => thrown === error;

  await assert.rejects(first.run(() => { clock.advance(2n * MS); throw error; }), isError);
  await assert.rejects(second.run(async () => { clock.advance(3n * MS); throw error; }), isError);
  await assert.rejects(first.run(() => {}), /already been run/);

  const text = w.timingLog();
  assert.equal(text, [
    '{"arrivedAtMs":0,"startedAtMs":0,"finishedAtMs":2}\n',
    '{"arrivedAtMs":0,"startedAtMs":2,"finishedAtMs":5}\n',
  ].join(''));
  assert.deepEqual(logTrace(text).rows, [[0, 2], [0, 3]]);
  assert.equal(reads, 6); // Arrival, start and finish for each job.
});

test('timing log refuses empty, unfinished, badly timed and oversized windows', async () => {
  const empty = createWindow(fakeClock());
  assert.throws(() => empty.timingLog(), /no arrivals/);
  empty.arrive();
  assert.throws(() => empty.timingLog(), /unfinished/);

  const broken = createWindow(() => 1);
  await broken.arrive().run(() => {});
  assert.throws(() => broken.timingLog(), /did not return a bigint/);

  for (const [step, reason] of [[-1n, /clock went backward/], [DAY + 1n, /a run took more than/]]) {
    const clock = fakeClock();
    const w = createWindow(clock);
    await w.arrive().run(() => clock.advance(step));
    assert.throws(() => w.timingLog(), reason);
  }

  const full = createWindow(fakeClock());
  for (let i = 0; i < 10_000; i++) await full.arrive().run(() => {});
  assert.equal(logTrace(full.timingLog()).rows.length, 10_000);
  await full.arrive().run(() => {});
  assert.throws(() => full.timingLog(), /more than 10000 arrivals/);
});

test('timing log refuses an unsafe finish time without affecting csv', async () => {
  const max = Number.MAX_SAFE_INTEGER;
  const clock = fakeClock();
  const w = createWindow(clock);
  const last = w.arrive();
  clock.advance(BigInt(max - 1) * MS);
  await last.run(() => {});
  assert.equal(logTrace(w.timingLog()).observed.lastFinishMs, max);

  const late = createWindow(clock);
  const job = late.arrive();
  clock.advance(BigInt(max) * MS);
  await job.run(() => {});
  assert.throws(() => late.timingLog(), /not a safe integer/);
  assert.equal(late.csv(), '0,1\n');
});
