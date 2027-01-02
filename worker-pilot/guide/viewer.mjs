import { parseTrace, replay } from "../replay.mjs";
import { demoTrace } from "../scenarios.mjs";
import { scheduleCsv } from "../schedule-csv.mjs";
import { logTrace } from "../log-trace.mjs";

const SLOT_LIMIT = 64;
const DEADLINE_LIMIT_MS = 86_400_000;
const VISIBLE_JOBS = 10;
const REVOKE_DELAY_MS = 40_000;
const threeExports = [[0, 18_000], [6000, 18_000], [12_000, 18_000]];

const byId = (id) => document.getElementById(id);
const [slotsInput, secondsInput, timingsInput] = ['slots', 'seconds', 'timings'].map(byId);
const [minusButton, plusButton, fitButton] = ['minus', 'plus', 'fit'].map(byId);

const pending = 'Your timings changed. Click Replay timings to update the chart.';
let activeRows = null; // null until a trace is applied successfully
let usingCustom = false;
let observedLog = null; // worst wait and total from an applied timing log
let cachedFit = null; // first fit for activeRows at one deadline
let suggestedSlots = null;

const formatSeconds = (ms) => `${ms / 1000} s`;
const plural = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`;
const showMessage = (id, text) => Object.assign(byId(id), { textContent: text, hidden: text === '' });

function make(tag, className, textContent, ...children) {
  const node = Object.assign(document.createElement(tag), { className, textContent });
  node.append(...children);
  return node;
}

// Both readers return NaN for invalid text.
function readSlots() {
  return /^([1-9]|[1-5]\d|6[0-4])$/.test(slotsInput.value) ? Number(slotsInput.value) : NaN;
}

function readDeadlineMs() {
  const [, whole, fraction = ''] = /^(0|[1-9]\d{0,4})(?:\.(\d{1,3}))?$/.exec(secondsInput.value) ?? [];
  const ms = Number(whole) * 1000 + Number(fraction.padEnd(3, '0'));
  return ms >= 1 && ms <= DEADLINE_LIMIT_MS ? ms : NaN;
}

function searchFit(deadlineMs) {
  const tooLong = activeRows.findIndex(([, runMs]) => runMs > deadlineMs);
  const last = tooLong === -1 ? Math.min(SLOT_LIMIT, activeRows.length) : 0;
  for (let slots = 1; slots <= last; slots++) {
    if (replay(activeRows, { slots, deadlineMs }).late === 0) return { deadlineMs, tooLong, first: slots };
  }
  return { deadlineMs, tooLong, first: null };
}

function showFit(note, suggestion) {
  suggestedSlots = suggestion;
  fitButton.hidden = suggestion === null;
  fitButton.textContent = suggestion === null ? '' : `Try ${plural(suggestion, 'slot')}`;
  byId('fit-note').textContent = note;
}

function renderFit(slots, deadlineMs) {
  if (cachedFit?.deadlineMs !== deadlineMs) cachedFit = searchFit(deadlineMs);
  const { tooLong, first } = cachedFit;
  let note = '';
  if (tooLong !== -1) note = `Job ${tooLong + 1} runs for ${formatSeconds(activeRows[tooLong][1])}, which is over the deadline even with no wait. Adding slots cannot fix that.`;
  else if (first === null) note = `No slot count from 1 to ${SLOT_LIMIT} meets every deadline.`;
  else if (first === slots) note = first === 1 ? 'One slot is enough.' : 'Fewer slots would miss a deadline.';
  else if (first < slots) note = `${plural(first, 'slot')} already ${first === 1 ? 'meets' : 'meet'} every deadline.`;
  else note = `Every job meets the deadline with ${plural(first, 'slot')}.`;
  showFit(note, first === slots ? null : first);
}

function makeRow(index, job, deadlineMs, axisMs) {
  const [arrivalMs, runMs] = activeRows[index];
  const late = job.totalMs > deadlineMs;
  const heading = make('th', '', `${index + 1} `, make('small', '', `+${formatSeconds(arrivalMs)}`));
  heading.scope = 'row';
  const parts = [['wait', 'width', job.waitMs], ['run', 'width', runMs], ['target', 'left', deadlineMs]];
  const track = make('div', 'track', '', ...parts.map(([name, property, ms]) => {
    const span = make('span', name, '');
    span.style[property] = `${(ms / axisMs) * 100}%`;
    return span;
  }));
  track.setAttribute('role', 'img');
  track.setAttribute('aria-label', `Wait ${formatSeconds(job.waitMs)}, run ${formatSeconds(runMs)}, target ${formatSeconds(deadlineMs)}`);
  const total = make('td', '', formatSeconds(job.totalMs));
  if (late) total.append(' ', make('small', '', `${formatSeconds(job.totalMs - deadlineMs)} late`));
  return make('tr', late ? 'late' : '', '', heading, make('td', '', '', track), total);
}

// Stays beside the input. The plan, agent prompt and CSV never receive it.
function describeLog(slots, maxWaitMs, maxTotalMs) {
  if (!observedLog) return '';
  return `The worst wait was ${formatSeconds(observedLog.maxWaitMs)} in your log and ${formatSeconds(maxWaitMs)} in the replay with ${plural(slots, 'slot')}. The longest total time was ${formatSeconds(observedLog.maxTotalMs)} in your log and ${formatSeconds(maxTotalMs)} in the replay.`;
}

function renderResults(slots, deadlineMs) {
  const { count, late, maxWaitMs, maxTotalMs, schedule } = replay(activeRows, { slots, deadlineMs });
  showMessage('log-summary', describeLog(slots, maxWaitMs, maxTotalMs));
  const worst = schedule.findIndex((job) => job.totalMs === maxTotalMs);
  const ties = schedule.filter((job) => job.totalMs === maxTotalMs).length - 1;
  const onTime = count === 1 ? '1 of 1 on time' : `All ${count} on time`;
  byId('verdict').textContent = late ? `${late} of ${count} late` : onTime;
  const tied = ties ? `, tied with ${plural(ties, 'other job')}` : '';
  const outcome = late ? `missed the deadline by ${formatSeconds(maxTotalMs - deadlineMs)}` : 'met the deadline';
  byId('explain').textContent = `Job ${worst + 1} took ${formatSeconds(maxTotalMs)}${tied}. It waited ${formatSeconds(schedule[worst].waitMs)}, ran for ${formatSeconds(activeRows[worst][1])} and ${outcome}.`;
  const shown = Array.from({ length: Math.min(count, VISIBLE_JOBS) }, (_, index) => index);
  const addWorst = worst >= VISIBLE_JOBS;
  if (addWorst) shown[VISIBLE_JOBS - 1] = worst;
  const extra = addWorst ? `, plus job ${worst + 1}, which had the longest total time` : '';
  const excerpt = `Showing the first ${addWorst ? VISIBLE_JOBS - 1 : VISIBLE_JOBS} of ${count} jobs${extra}.`;
  byId('excerpt').textContent = count > VISIBLE_JOBS ? excerpt : '';
  const axisMs = Math.max(deadlineMs, maxTotalMs) * 1.03;
  byId('schedule').replaceChildren(...shown.map((index) => makeRow(index, schedule[index], deadlineMs, axisMs)));
  renderFit(slots, deadlineMs);
  // Aggregates only. The plan never receives rows, timings or job positions.
  return { count, late, slots, deadlineMs, first: cachedFit.first, jobTooLong: cachedFit.tooLong !== -1 };
}

// Each setting appears once, so a developer can redact it in one place.
function describePlan({ count, late, slots, deadlineMs, first, jobTooLong }) {
  let finding = `Smallest slot count with no late jobs: ${first}`;
  const burst = first === 1
    ? 'Run a synthetic burst with one slot.'
    : 'Before testing more than one slot, show how the queue ensures only one worker claims each job at a time. If it can’t, keep one worker with one slot and show which deadlines it misses. Otherwise test a synthetic burst at the smallest slot count above.';
  let lastStep = `${burst} Measure each job from request to saved result, including its wait. Check CPU, memory and database connections too.`;
  if (jobTooLong) {
    finding = 'At least one job runs longer than the deadline, even with no wait. More slots cannot fix that.';
    lastStep = 'Profile the work with made-up input. Then compare making it faster, splitting it up and extending the deadline. Don’t add slots to fix this.';
  } else if (first === null) {
    finding = `Every job fits the deadline on its own, but no slot count from 1 to ${SLOT_LIMIT} gets them all done on time.`;
    lastStep = 'Replay a synthetic burst locally. Then compare spreading out arrivals, shortening the work and extending the deadline before adding more slots.';
  }
  return [
    'Help me plan a first background worker for a long-running web request.',
    '',
    'Results from a local first-in, first-out replay. Each slot runs one job at a time.',
    `- Jobs: ${count}`,
    `- Late jobs: ${late}`,
    `- Slots: ${slots}`,
    `- Deadline: ${formatSeconds(deadlineMs)}`,
    `- ${finding}`,
    '',
    'Ask before you read my repo. Find how it handles slow requests and jobs today. Keep a queue that already meets the deadline. Show the smallest change that saves the request before returning 202 and lets the owner check progress.',
    'If the browser misses the response, how can it find the same job without starting another? Explain what happens if the same ID arrives with different input.',
    'Wait for my approval before editing. Use a disposable local store and made-up jobs. Start one worker. Stop it mid-job, restart it and check for one saved result.',
    lastStep,
    '',
    'Don’t change infrastructure, deploy, install packages or open private data or credentials.'
  ].join('\n');
}

// The developer chooses a test. Timings alone say nothing about shared storage.
function showTrial() {
  const trial = byId('trial');
  if (byId('trial-options').hidden) trial.value = '';
  byId('disk-trial').hidden = trial.value !== 'disk';
  byId('postgres-trial').hidden = trial.value !== 'postgres';
  byId('no-host-trial').hidden = trial.value !== 'no-host';
  byId('hosted-csv').open = false;
  byId('trial-help').hidden = trial.value !== 'disk' && trial.value !== 'postgres';
}

function refresh() {
  const slots = readSlots();
  const deadlineMs = readDeadlineMs();
  const problems = [];
  if (!slots) problems.push(`Enter a whole number of slots from 1 to ${SLOT_LIMIT}.`);
  if (!deadlineMs) problems.push('Enter a deadline from 0.001 to 86400 seconds, with up to 3 decimal places.');
  showMessage('error', problems.join(' '));
  slotsInput.setAttribute('aria-invalid', String(!slots));
  secondsInput.setAttribute('aria-invalid', String(!deadlineMs));
  minusButton.disabled = !(slots > 1);
  plusButton.disabled = !(slots < SLOT_LIMIT);
  const ready = activeRows !== null && problems.length === 0;
  let aggregates = null;
  if (ready) aggregates = renderResults(slots, deadlineMs);
  else {
    showFit('', null);
    showMessage('log-summary', '');
  }
  byId('results').hidden = !ready;
  showMessage('save-error', '');
  byId('save-csv').textContent = ready
    ? `Save ${usingCustom ? 'your' : 'the example'} schedule (${plural(activeRows.length, 'job')})`
    : 'Save worker-schedule.csv';
  // The agent command replays the six reports.
  const sample = ready && !usingCustom && activeRows !== threeExports;
  byId('agent').hidden = !sample;
  // Once each job can start immediately, more slots cannot improve the example.
  byId('agent-prompt').textContent = sample
    ? `Call compare_worker_counts with source "example", deadlineMs ${deadlineMs} and maxWorkers ${Math.max(slots, activeRows.length)}. Leave out jobs. How many reports miss the deadline with ${plural(slots, 'worker')}? What’s the smallest count that finishes all six on time, if one exists?`
    : '';
  const custom = ready && usingCustom;
  byId('plan').hidden = !custom;
  byId('plan-text').textContent = custom ? describePlan(aggregates) : '';
  byId('trial-options').hidden = !ready;
  showTrial();
}

function setTrace(rows, custom, message = '', observed = null) {
  byId('trial').value = '';
  activeRows = rows;
  usingCustom = custom;
  const fromExports = rows === threeExports;
  observedLog = observed;
  cachedFit = null;
  const example = fromExports ? 'Three exports' : 'Six example reports';
  byId('data-name').textContent = custom ? 'Your timings' : example;
  timingsInput.setAttribute('aria-invalid', String(custom && !rows && message !== pending));
  byId('intro').hidden = custom || fromExports;
  showMessage('trace-error', message);
  refresh();
}

function useSample() {
  slotsInput.value = '2';
  secondsInput.value = '60';
  setTrace(parseTrace(demoTrace), false);
}

// Leaves any draft in the timings box, as useSample does.
function useThreeExports() {
  slotsInput.value = '2';
  secondsInput.value = '24';
  setTrace(threeExports, false);
}

function useCustom() {
  const text = timingsInput.value;
  const isLog = /^[ \t]*\{/.test(text);
  let rows = null;
  let observed = null;
  let message = '';
  try {
    if (isLog) {
      ({ rows, observed } = logTrace(text));
    } else rows = parseTrace(text);
  } catch (error) {
    if (isLog) {
      // Fixed text, because a JSON error can quote the log.
      message = 'Couldn’t read this timing log. Use only the three integer timestamps per line. Start at or after arrival and finish at least 1 ms after starting. Check the row and size limits.';
    } else {
      // Parser messages name the line and rule but never repeat the input.
      const match = /^line (\d+): (.+)$/.exec(error.message);
      const reason = match ? `On line ${match[1]}, ${match[2]}` : `The ${error.message}`;
      message = `${reason}. Give each job one line with its arrival and run time in milliseconds, such as 0,45000.`;
    }
  }
  setTrace(rows, true, message, observed);
  if (rows && !byId('results').hidden) byId('verdict').focus();
}

function chooseSlots(slots) {
  if (!(slots >= 1 && slots <= SLOT_LIMIT)) return;
  slotsInput.value = String(slots);
  refresh();
}

// Builds the file from the current state on each click, so no old copy can be saved.
function saveSchedule() {
  const slots = readSlots();
  const deadlineMs = readDeadlineMs();
  if (!activeRows || !slots || !deadlineMs) return;
  const { schedule } = replay(activeRows, { slots, deadlineMs });
  const csv = scheduleCsv(activeRows, schedule, deadlineMs);
  showMessage('save-error', '');
  try {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    // Give the browser time to start reading the object URL.
    setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
    Object.assign(document.createElement('a'), { href: url, download: 'worker-schedule.csv' }).click();
  } catch {
    showMessage('save-error', 'Couldn’t create the CSV here. Keep the original timings and try the terminal command.');
  }
}

const canSave = 'download' in document.createElement('a')
  && typeof Blob === 'function' && typeof URL !== 'undefined'
  && typeof URL.createObjectURL === 'function' && typeof URL.revokeObjectURL === 'function';
byId('save').hidden = !canSave;
byId('save-unavailable').hidden = canSave;
if (canSave) byId('save-csv').addEventListener('click', saveSchedule);

byId('trial').addEventListener('input', showTrial);
slotsInput.addEventListener('input', refresh);
secondsInput.addEventListener('input', refresh);
minusButton.addEventListener('click', () => chooseSlots(readSlots() - 1));
plusButton.addEventListener('click', () => chooseSlots(readSlots() + 1));
fitButton.addEventListener('click', () => {
  chooseSlots(suggestedSlots);
  byId('verdict').focus();
});
byId('use-sample').addEventListener('click', useSample);
byId('use-exports').addEventListener('click', () => {
  useThreeExports();
  byId('verdict').focus();
});
byId('use-custom').addEventListener('click', useCustom);
timingsInput.addEventListener('input', () => usingCustom && setTrace(null, true, pending));

// Compared once at load. The fragment is never parsed, stored or shown.
if (location.hash === '#three-exports') useThreeExports();
else useSample();
byId('interactive').hidden = false;
