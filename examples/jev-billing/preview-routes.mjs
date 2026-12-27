// Preview Jev's three offline cases. Never use the app's decision file, invoice or queue.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.argv.length !== 2) throw new Error('Preview only. Pass demo route --compare output on stdin.');
const { mode, recipe, cases } = JSON.parse(readFileSync(0, 'utf8'));
if (mode !== 'demo' || recipe !== 'route' || !Array.isArray(cases) || cases.length !== 3) {
  throw new Error('Expected the three cases from jev-recipes@0.10.0 demo route --compare');
}

if (!cases.every(row => row && (
  (row.status === 'ready' && ['billing', 'technical'].includes(row.route)) ||
  (row.status === 'review' && row.route === null)
))) {
  throw new Error('Expected each demo case to have a matching status and route');
}

const handoff = fileURLToPath(new URL('handoff.mjs', import.meta.url));
console.log('Preview only. No ticket will be saved.');
for (const { label, status, route, suggestedRoute, confidence } of cases) {
  const cwd = mkdtempSync(join(tmpdir(), 'jev-preview-'));
  try {
    const result = { status, route };
    writeFileSync(join(cwd, 'decision.json'), JSON.stringify({ mode, recipe, result }), { flag: 'wx', mode: 0o600 });
    const preview = execFileSync(process.execPath, [handoff], { cwd, env: {}, encoding: 'utf8', timeout: 5000 });
    console.log(JSON.stringify({ label, status, route, suggestedRoute, confidence }));
    console.log(preview.trim());
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
