import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { check } from './check.mts';

const invoice = JSON.parse(readFileSync(new URL('invoice.json', import.meta.url), 'utf8'));

test('only a second distinct settlement puts this invoice over the amount due', () => {
  assert.deepEqual(check({ ...invoice, events: invoice.events.slice(0, 3) }), {
    settled: 1, paidCents: 1250, review: false,
  });
  assert.deepEqual(check(invoice), { settled: 2, paidCents: 2500, review: true });
  const changed = { ...invoice.events[0], cents: 1 };
  assert.throws(() => check({ ...invoice, events: [...invoice.events, changed] }), /Review/);
});

test('a missing charge ID or an unsafe amount needs review', () => {
  const first = invoice.events[0];
  assert.throws(() => check({ ...invoice, dueCents: 1.5 }), /invoice/);
  assert.throws(() => check({ ...invoice, events: [{ ...first, charge: ' ' }] }), /charge ID/);
  const extra = { ...first, charge: 'extra', cents: Number.MAX_SAFE_INTEGER };
  assert.throws(() => check({ ...invoice, events: [first, extra] }), /total/);
});

test('a billing suggestion under review cannot dispatch, even with --save', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'jev-review-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const result = { status: 'review', route: null, suggestedRoute: 'billing' };
  writeFileSync(join(cwd, 'decision.json'), JSON.stringify({ mode: 'demo', recipe: 'route', result }));
  const script = fileURLToPath(new URL('handoff.mjs', import.meta.url));
  const output = execFileSync(process.execPath, [script, '--save'], { cwd, encoding: 'utf8' });
  assert.match(output, /No billing check/);
  assert.deepEqual(readdirSync(cwd), ['decision.json']);
});
