import { capture, tableOptions } from './table.mjs';

const el = id => document.getElementById(id);
const text = (id, value) => { el(id).textContent = value; };
const number = value => value.toLocaleString('en-US');
const views = {
  empty: ['No export saved', 'Try five picks to select items across four pages. Then save the West rows.'],
  saving: ['Saving the current selection…', 'If you lose the reply, check the result before doing anything else.'],
  pending: ['Waiting for the worker', 'If no worker is active, run this once in the original folder, then check the result.'],
  succeeded: ['Your CSV is ready', 'The download uses the selection and filter saved with the request.'],
  unknown: ['Check the original request', 'Keep the same directory and queue. Stop before saving or running anything again.'],
};

let dt;
let state = 'unknown';
let loading = true;
let sampling = false;
let submitted = false;
let hasSample = false;

function controls() {
  const idle = state === 'empty' && !loading && !sampling && !submitted;
  const picks = dt?.select.cumulative()?.rows.length ?? 0;
  const info = dt?.page.info();
  const locked = sampling || state !== 'empty' || submitted;
  el('save').disabled = !idle || picks < 1 || picks > 2000;
  el('sample').disabled = !idle || picks > 0;
  el('sample').hidden = state !== 'empty' || picks > 0 && !sampling;
  el('save').hidden = state !== 'empty';
  el('refresh').hidden = state === 'empty' || state === 'saving';
  el('download').hidden = state !== 'succeeded';
  el('pickup').hidden = state !== 'pending';
  el('site').disabled = !idle;
  el('prev').disabled = !idle || !info?.page;
  el('nextPage').disabled = !idle || !info || info.page + 1 >= info.pages;
  el('inventory').inert = locked || loading;
  el('stock').hidden = state !== 'empty' && state !== 'saving';
  text('tag', state === 'empty' ? 'CSV export' : 'CSV export / table-1');
  let [title, hint] = views[state];
  if (state === 'empty' && picks) {
    title = number(picks) + (picks === 1 ? ' item selected' : ' items selected');
    hint = hasSample
      ? 'Four West items will be exported. The East pick stays out, even though it’s selected.'
      : 'Only picks matching the current site will be exported. You can save one request in this folder.';
    if (picks > 2000) hint = 'Select at most 2,000 items for this example.';
  }
  if (sampling) title = 'Selecting across pages…';
  text('status', title);
  text('next', hint);
}

async function receipt(body) {
  el('refresh').disabled = true;
  try {
    const response = await fetch('/export', body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : { cache: 'no-store' });
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (!['empty', 'pending', 'succeeded'].includes(data.status)) throw new Error();
    if (submitted && data.status === 'empty') throw new Error();
    state = data.status;
    if (state !== 'empty') submitted = true;
  } catch {
    state = 'unknown';
  }
  controls();
  el('refresh').disabled = false;
}

function save() {
  if (el('save').disabled) return;
  let snapshot;
  try {
    snapshot = capture(dt);
  } catch (error) {
    text('next', error.message);
    return;
  }
  submitted = true;
  state = 'saving';
  controls();
  receipt(snapshot);
}

function afterDraw(draw) {
  return new Promise((resolve, reject) => {
    const ready = () => { dt.off('dt-error', failed); resolve(); };
    const failed = () => { dt.off('draw', ready); reject(new Error()); };
    dt.one('draw', ready).one('dt-error', failed);
    draw();
  });
}

// These are real server pages. The first pick is deliberately outside the final filter.
async function fivePicks() {
  if (el('sample').disabled) return;
  sampling = true;
  controls();
  try {
    for (const [site, page, indexes] of [
      ['East', 0, [0]], ['West', 466, [7, 6]], ['West', 66, [5]], ['West', 0, [0]],
    ]) {
      el('site').value = site;
      if (dt.search() !== site) {
        await afterDraw(() => dt.order([2, 'desc']).search(site).draw());
      }
      if (dt.page() !== page) await afterDraw(() => dt.page(page).draw('page'));
      for (const index of indexes) dt.row(index).select();
    }
    hasSample = true;
  } catch {
    state = 'unknown';
    el('problem').hidden = false;
  } finally {
    sampling = false;
    controls();
  }
}

function showPage() {
  const info = dt.page.info();
  text('count', number(info.recordsDisplay) + ' items');
  text('page', 'Page ' + number(info.page + 1) + ' of ' + number(info.pages));
  loading = false;
  controls();
}

window.addEventListener('DOMContentLoaded', () => {
  DataTable.ext.errMode = 'none';
  const config = tableOptions({ url: '/inventory' }, DataTable.render.text());
  dt = new DataTable('#inventory', {
    ...config,
    autoWidth: false,
    layout: { topStart: null, topEnd: null, bottomStart: null, bottomEnd: null },
    createdRow(row) {
      row.tabIndex = 0;
      row.addEventListener('keydown', event => {
        if (![' ', 'Enter'].includes(event.key) || event.repeat) return;
        event.preventDefault();
        const item = dt.row(row);
        if (item.selected()) item.deselect();
        else item.select();
      });
    },
  });
  dt.on('preXhr', () => { loading = true; controls(); });
  dt.on('select deselect', () => { hasSample = false; controls(); });
  dt.on('draw', showPage);
  dt.on('dt-error', () => { loading = true; el('problem').hidden = false; controls(); });
  el('site').onchange = () => { hasSample = false; dt.search(el('site').value).draw(); };
  el('prev').onclick = () => dt.page('previous').draw('page');
  el('nextPage').onclick = () => dt.page('next').draw('page');
  el('sample').onclick = fivePicks;
  el('save').onclick = save;
  el('refresh').onclick = () => receipt();
  receipt();
});
