// Converts logged attempt timings into the "arrivalMs,runMs" CSV that --size reads.
//
// stdin   NDJSON, one completed attempt per line, in any order. Each line has exactly
//         arrivedAtMs, startedAtMs and finishedAtMs as integer milliseconds on one clock.
// stdout  CSV in arrival order. arrivalMs counts from the earliest arrival.
//         runMs is finishedAtMs - startedAtMs, so queue time is left out.
// stderr  One observed summary. Its names match --size output, so compare it with the
//         modeled result for the slot count that was live when the log was written.
//
// Blind spots
// - Unfinished, dropped or unlogged attempts are invisible, so real load may be higher.
// - Work already queued or running before the first row is unknown.
// - Arrival ties keep input order, which may be completion order rather than queue order.
// - Clock steps or skew between hosts distort times and are caught only if order breaks.
// - Attempts that round to 0 ms are refused, not adjusted.
// - Run times reflect past contention. More workers may make each run slower.

import { readTimingLog } from './size.mjs';

function fail(message) {
  process.exitCode = 1;
  console.error(`from-log: ${message}`);
}

try {
  if (process.argv.length > 2) throw new Error('takes no arguments, pipe NDJSON to stdin');
  const { rows, observed } = await readTimingLog(process.stdin);
  const csv = rows.map(([arrival, run]) => arrival + ',' + run + '\n').join('');
  const summary = 'Observed ' + rows.length + ' attempts, maxWaitMs ' + observed.maxWaitMs +
    ', lastFinishMs ' + observed.lastFinishMs;
  process.stdout.once('error', () => fail('could not write stdout'));
  process.stdout.write(csv, (error) => {
    if (!error) console.error(summary);
  });
} catch (error) {
  fail(error.message);
}
