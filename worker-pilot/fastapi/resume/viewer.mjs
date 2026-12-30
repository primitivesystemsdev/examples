import { mountDownload } from '../../../python/postgres_reports/readings/download.mjs';
import { makeExportDemo } from '../export-demo.mjs';

const get = id => document.getElementById(id);
const app = get('app');
const controls = get('controls');
const revoke = get('revoke');
const reset = get('reset');
let dispose;

function start() {
  dispose?.();
  const first = get('first-count');
  const last = get('last-count');
  const message = get('message');
  const rows = get('rows');
  let active = true;
  app.dataset.step = 'start';
  get('live').textContent = '9 mm';
  get('last').textContent = 'Waiting';
  first.textContent = last.textContent = '0';
  rows.textContent = '0 of 1,001 rows';
  message.textContent = 'Start the download. This example drops the last part once, so you can try picking up where it stopped.';
  revoke.hidden = true;
  const demo = makeExportDemo(event => {
    if (!active) return;
    if (event === 'part-0-read') {
      first.textContent = String(Number(first.textContent) + 1);
      rows.textContent = '1,000 of 1,001 rows';
    } else if (event === 'part-1-interrupted-source-now-25') {
      get('live').textContent = '25 mm';
      app.dataset.step = 'dropped';
      message.textContent = 'The connection dropped and someone corrected all the readings to 25 mm. Resume the download, or revoke access first to see what changes.';
      revoke.hidden = false;
    } else if (event === 'part-1-read') {
      last.textContent = String(Number(last.textContent) + 1);
      rows.textContent = '1,001 of 1,001 rows';
      get('last').textContent = '9 mm';
      app.dataset.step = 'sent';
      message.textContent = Number(last.textContent) === 1
        ? 'The last row still says 9 mm. Check the last line in the CSV. The first 1,000 rows stayed on this device during the retry.'
        : 'A fresh download reads both parts again. The saved export still ends in 9 mm.';
      revoke.hidden = true;
    } else if (event === 'access-denied') {
      app.dataset.step = 'revoked';
      message.textContent = 'The access check failed. The reader discarded the first part. No file is available. Start over to try with access.';
      revoke.hidden = true;
    }
  });
  const unmount = mountDownload(controls, demo.receipt, demo.request);
  revoke.onclick = () => {
    if (!active || revoke.hidden) return;
    demo.revoke();
    revoke.hidden = true;
    app.dataset.step = 'revoked';
    message.textContent = 'Access revoked. Try resuming now. The reader checks the receipt again before requesting the last row.';
    controls.firstElementChild?.focus();
  };
  dispose = () => {
    active = false;
    revoke.onclick = null;
    unmount();
  };
}

if (globalThis.crypto?.subtle && typeof Response === 'function' && typeof AbortController === 'function'
    && typeof globalThis.URL?.createObjectURL === 'function' && typeof URL.revokeObjectURL === 'function') {
  start();
  reset.onclick = () => {
    start();
    controls.firstElementChild?.focus();
  };
  globalThis.addEventListener('pagehide', () => dispose());
  globalThis.addEventListener('pageshow', event => { if (event.persisted) start(); });
  get('fallback').hidden = true;
  app.hidden = false;
}
