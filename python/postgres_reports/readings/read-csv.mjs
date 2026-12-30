const MAX_ROWS = 200_000;
const ROWS_PER_PART = 1_000;
const MAX_PART_BYTES = 65_536;
const MAX_RECEIPT_BYTES = 1_024;
const ID = /^[a-zA-Z0-9_-]{1,64}$/;
const SHA256 = /^[0-9a-f]{64}$/;

// Codes are invalid, busy, interrupted and rejected. Only interrupted keeps verified parts.
class ExportError extends Error {
  constructor(code) {
    super(`Export ${code}`);
    this.name = 'ExportError';
    this.code = code;
  }
}

function check(ok) {
  if (!ok) throw new ExportError('rejected');
}

// Wrap only network operations, so no other failure is reported as interrupted.
async function transport(operation) {
  try {
    return await operation();
  } catch {
    throw new ExportError('interrupted');
  }
}

async function fetchBytes(get, path, type, limit) {
  const response = await transport(() => get(path));
  const actualType = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (response.status !== 200 || response.redirected || actualType !== type) {
    response.body?.cancel().catch(() => {});
    throw new ExportError('rejected');
  }

  const stream = response.body.getReader();
  const buffer = new Uint8Array(limit);
  let size = 0;
  for (;;) {
    const { done, value } = await transport(() => stream.read());
    if (done) return { bytes: buffer.slice(0, size), headers: response.headers };
    if (size + value.length > limit) {
      stream.cancel().catch(() => {});
      throw new ExportError('rejected');
    }
    buffer.set(value, size);
    size += value.length;
  }
}

function validateReceipt(receipt, id) {
  const { state, rows, parts, bytes, sha256 } = receipt;
  check(Object.keys(receipt).length === 6 && receipt.id === id && state === 'ready');
  check(Number.isInteger(rows) && rows >= 0 && rows <= MAX_ROWS);
  check(parts === Math.max(1, Math.ceil(rows / ROWS_PER_PART)));
  check(Number.isInteger(bytes) && bytes > 0 && bytes <= parts * MAX_PART_BYTES);
  check(typeof sha256 === 'string' && SHA256.test(sha256));
  return receipt;
}

function sameReceipt(a, b) {
  return ['rows', 'parts', 'bytes', 'sha256'].every((key) => a[key] === b[key]);
}

async function digest(bytes) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(hash, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Count CSV records, allowing newlines inside quoted fields.
function countRecords(bytes) {
  let quoted = false;
  let count = 0;
  for (const byte of bytes) {
    if (byte === 0x22) quoted = !quoted;
    else if (byte === 0x0a && !quoted) count += 1;
  }
  if (quoted) return -1;
  return bytes.at(-1) === 0x0a ? count : count + 1;
}

// Optionally bind all attempts to the ready receipt the user selected.
export function createReader(id, get, selected) {
  if (typeof id !== 'string' || !ID.test(id) || typeof get !== 'function') {
    throw new ExportError('invalid');
  }

  const expected = selected === undefined ? null : validateReceipt({ ...selected }, id);
  const base = `/exports/${id}`;
  let busy = false;
  let receipt = null;
  let parts = [];

  async function fetchReceipt() {
    const { bytes } = await fetchBytes(get, base, 'application/json', MAX_RECEIPT_BYTES);
    const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    return validateReceipt(value, id);
  }

  async function load() {
    const current = await fetchReceipt();
    receipt ??= expected ?? current;
    check(sameReceipt(receipt, current));

    while (parts.length < receipt.parts) {
      const path = `${base}/parts/${parts.length}`;
      const { bytes, headers } = await fetchBytes(get, path, 'text/csv', MAX_PART_BYTES);
      check(bytes.length > 0 && (await digest(bytes)) === headers.get('x-part-sha256'));
      parts.push(bytes);
    }

    const blob = new Blob(parts, { type: 'text/csv' });
    const file = new Uint8Array(await blob.arrayBuffer());
    check(file.length === receipt.bytes && (await digest(file)) === receipt.sha256);
    // One header plus the data rows also rules out headers repeated in later parts.
    check(countRecords(file) === receipt.rows + 1);
    check(sameReceipt(receipt, await fetchReceipt()));
    return blob;
  }

  function reset() {
    receipt = null;
    parts = [];
  }

  return {
    get progress() {
      return parts.length;
    },

    async read() {
      if (busy) throw new ExportError('busy');
      busy = true;
      try {
        const blob = await load();
        reset();
        return blob;
      } catch (error) {
        if (error instanceof ExportError && error.code === 'interrupted') throw error;
        reset();
        // Native errors can quote response data, so replace them.
        throw new ExportError('rejected');
      } finally {
        busy = false;
      }
    },
  };
}
