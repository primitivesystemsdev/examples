// The workers linked from node-cron #654 predate confirm. Read a stopped,
// trusted 0.8.1 or 0.9.0 queue without loading the worker or the report.
import assert from 'node:assert/strict';
import { hash } from 'node:crypto';
import { closeSync, lstatSync, openSync, readFileSync, readSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

function regular(name, limit = Infinity) {
  const file = resolve(name);
  const stat = lstatSync(file);
  assert(stat.isFile() && stat.size <= limit && realpathSync(file) === file);
  return file;
}

function check(id, spec, inputFile) {
  assert(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id));
  const [entry, name, ...extra] = spec.split('#');
  assert(!extra.length && /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name ?? ''));
  assert(entry.startsWith('./') && /\.(?:mjs|m?ts)$/.test(entry));
  for (const part of entry.slice(2).split('/')) {
    assert(/^[A-Za-z0-9_-][A-Za-z0-9_. -]*$/.test(part));
  }
  const sha256 = hash('sha256', readFileSync(regular(entry)));
  const job = JSON.parse(readFileSync(regular('first-job/job.json'), 'utf8'));
  assert.deepEqual(job, { spec, sha256 });
  const input = readFileSync(regular(inputFile, 262144));

  const path = regular('first-job/requests.sqlite');
  for (const other of ['first-job/state', path + '-journal', path + '-wal', path + '-shm']) {
    assert(!lstatSync(other, { throwIfNoEntry: false }));
  }
  // The original worker uses rollback journals. Refuse WAL databases even
  // without sidecars, since opening one read-only can create shared files.
  const fd = openSync(path, 'r');
  try {
    const versions = Buffer.alloc(2);
    assert(readSync(fd, versions, 0, 2, 18) === 2 && versions[0] === 1 && versions[1] === 1);
  } finally {
    closeSync(fd);
  }

  const db = new DatabaseSync(path, { readOnly: true });
  try {
    const row = db.prepare(`SELECT CAST(result AS BLOB) AS result, sha256 FROM requests
      WHERE id = ? AND binding = ? AND CAST(input AS BLOB) = ?`).get(id, JSON.stringify(job), input);
    assert(row);
    if (row.result === null) {
      assert(row.sha256 === null);
      return { receipt: { id, status: 'pending' } };
    }
    assert(row.result.length <= 262144 && hash('sha256', row.result) === row.sha256);
    const result = Buffer.from(row.result).toString('utf8');
    JSON.parse(result);
    return { receipt: { id, status: 'succeeded' }, result };
  } finally {
    db.close();
  }
}

try {
  const args = process.argv.slice(2);
  const showResult = args[0] === '--result';
  if (showResult) args.shift();
  assert(args.length === 3);
  const { receipt, result } = check(...args);
  if (!showResult) console.log(JSON.stringify(receipt));
  else if (receipt.status === 'succeeded') console.log(result);
  else {
    console.error('Request pending. No saved result yet.');
    process.exitCode = 1;
  }
} catch {
  console.error('Request unconfirmed. Check the original folder, ID, function and input before continuing.');
  process.exitCode = 1;
}
