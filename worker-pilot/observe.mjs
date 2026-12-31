// Times one busy window in one process, in memory, as "arrivalMs,runMs" lines for --size.
// timingLog() also keeps start times, as NDJSON for --size with --timing-log.
// Keep the window in one process and count each attempt separately.
// Arrival order matters: call arrive() when each request arrives, before it waits for a worker.

// These match the limits parseTrace enforces in replay.mjs.
const MAX_ROWS = 10_000;
const MAX_MS = 86_400_000;
const NS_PER_MS = 1_000_000n;

export function createWindow(now = process.hrtime.bigint) {
  // [arrivalMs, runMs, startMs] in arrival order. runMs is null until the task settles.
  const rows = [];
  let firstNs = null;
  let lastNs = null;
  let problem = null; // The first timing failure. It is permanent and makes both outputs refuse.

  const fail = (reason) => { problem ??= reason; };

  // Keep running the work if the clock fails. Flag its measurements as unusable.
  function read() {
    let ns;
    try {
      ns = now();
    } catch {
      // ns stays undefined and is refused below.
    }
    if (typeof ns !== 'bigint') {
      fail('the clock did not return a bigint');
      return 0n; // Never reported, because both outputs now refuse.
    }
    if (lastNs !== null && ns < lastNs) fail('the clock went backward');
    lastNs = ns;
    return ns;
  }

  function arrive() {
    const arrivedNs = read();
    firstNs ??= arrivedNs;
    const row = [Number((arrivedNs - firstNs) / NS_PER_MS), null]; // Rounds down.
    if (row[0] > MAX_MS) fail(`an arrival is more than ${MAX_MS} ms after the first`);
    if (rows.length < MAX_ROWS) rows.push(row);
    else fail(`more than ${MAX_ROWS} arrivals`);

    let used = false;
    return {
      // Call this when a worker starts the task. Only the time spent in fn is counted as run time.
      async run(fn) {
        if (typeof fn !== 'function') throw new TypeError('run() needs a function');
        if (used) throw new Error('this arrival has already been run');
        used = true;
        const startedNs = read();
        try {
          return await fn();
        } finally {
          const elapsedNs = read() - startedNs;
          const runMs = Math.max(1, Number((elapsedNs + NS_PER_MS - 1n) / NS_PER_MS)); // Rounds up.
          if (runMs > MAX_MS) fail(`a run took more than ${MAX_MS} ms`);
          row[1] = runMs;
          row[2] = Number((startedNs - firstNs) / NS_PER_MS); // Rounds down.
        }
      },
    };
  }

  // Refuse partial data. Every arrival must have run and settled.
  function settledRows() {
    if (problem) throw new Error(`timings refused: ${problem}`);
    if (rows.length === 0) throw new Error('timings refused: no arrivals');
    if (rows.some(([, runMs]) => runMs === null)) {
      throw new Error('timings refused: an arrival is unfinished');
    }
    return rows;
  }

  function csv() {
    return settledRows().map(([arrivalMs, runMs]) => `${arrivalMs},${runMs}\n`).join('');
  }

  // Arrivals and starts round down, so a wait can be off by just under 1 ms either way.
  // Finish is start plus the csv() run time, so back-to-back jobs can appear to overlap by 1 ms.
  function timingLog() {
    return settledRows().map(([arrivedAtMs, runMs, startedAtMs]) => {
      const finishedAtMs = startedAtMs + runMs;
      // Finish is the largest of the three, so this covers them all.
      if (!Number.isSafeInteger(finishedAtMs)) {
        throw new Error('timings refused: a finish time is not a safe integer');
      }
      return JSON.stringify({ arrivedAtMs, startedAtMs, finishedAtMs }) + '\n';
    }).join('');
  }

  return { arrive, csv, timingLog };
}
