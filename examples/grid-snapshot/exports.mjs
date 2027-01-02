// Server only. Supply a trusted session owner, never one from the JSON.
import { lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { approve } from './report.mjs';
import { requestJobChecked, readJobChecked } from './first-job/client.mjs';

function record(owner, id) {
  if (!['blue', 'red'].includes(owner) || typeof id !== 'string' ||
      !/^[a-z0-9][a-z0-9-]{0,39}$/.test(id)) throw new Error('Export unavailable.');
  const key = owner + '-' + id;
  return { key, path: new URL('./' + key + '.json', import.meta.url) };
}

// One fresh ID, one submission. A crash between writes can leave an approval
// without a receipt. Stop and investigate that gap, even on a repeated click.
export async function save(owner, id, snapshot) {
  const { key, path } = record(owner, id);
  const bytes = approve(owner, snapshot);
  writeFileSync(path, bytes, { flag: 'wx', mode: 0o600, flush: true });
  const reply = await requestJobChecked(key, bytes);
  if (!reply.ok) throw new Error('Save unconfirmed. Check the original request.');
  return { id, status: reply.receipt.status };
}

// Read-only. Recheck access after the worker reply before returning the CSV.
export async function check(currentOwner, id) {
  const owner = await currentOwner();
  const { key, path } = record(owner, id);
  const file = lstatSync(path, { throwIfNoEntry: false });
  if (!file?.isFile() || file.size > 262144) throw new Error('Export unavailable.');
  const reply = await readJobChecked(key, readFileSync(path));
  if (!reply.ok || await currentOwner() !== owner) {
    throw new Error('Cannot verify this export. Stop and check the original records.');
  }
  if (reply.receipt.status === 'pending') return { status: 'pending' };
  if (typeof reply.value !== 'string') throw new Error('Unexpected result.');
  return { status: 'succeeded', csv: reply.value };
}
