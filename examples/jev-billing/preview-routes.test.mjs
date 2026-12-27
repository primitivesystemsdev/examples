import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('preview-routes.mjs', import.meta.url));

test('the route comparison can preview the handoff without changing a saved ticket', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'jev-saved-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const original = join(cwd, 'decision.json');
  writeFileSync(original, 'keep the original ticket');
  const data = {
    mode: 'demo', recipe: 'route', cases: [
      { status: 'ready', route: 'billing' },
      { status: 'review', route: null, suggestedRoute: 'billing' },
      { status: 'ready', route: 'technical' },
    ],
  };
  const preview = (input, ...args) => execFileSync(process.execPath, [script, ...args], {
    cwd, input: JSON.stringify(input), env: { TMPDIR: cwd, TEMP: cwd, TMP: cwd },
    encoding: 'utf8', timeout: 10000, stdio: 'pipe',
  });
  const output = preview(data).split('\n').filter(line => /^(Ready|No billing)/.test(line));
  assert.equal(output.length, 3);
  assert.match(output[0], /^Ready for billing/);
  for (const line of output.slice(1)) assert.match(line, /^No billing check/);

  assert.throws(() => preview(data, '--save'), /Preview only/);
  assert.throws(() => preview({ mode: 'demo', recipe: 'route', result: data.cases[0] }), /three cases/);
  assert.throws(() => preview({ ...data, cases: [{}, ...data.cases.slice(1)] }), /status and route/);
  assert.deepEqual(readdirSync(cwd), ['decision.json']);
  assert.equal(readFileSync(original, 'utf8'), 'keep the original ticket');
});
