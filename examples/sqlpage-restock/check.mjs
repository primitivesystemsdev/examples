import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { hash } from 'node:crypto'
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { planRestock } from './restock.mts'

const snapshot = JSON.parse(readFileSync(new URL('snapshot.json', import.meta.url)))
assert.throws(() => planRestock({ ...snapshot, status: 'pending' }))
assert.throws(() => planRestock({ ...snapshot, top_units: 8 }))
assert.throws(() => planRestock({ ...snapshot, case_size: 0 }))
assert.equal(planRestock({ ...snapshot, on_hand: 9 }).cases, '0')
assert.equal(planRestock({ ...snapshot, top_units: '9007199254740993', on_hand: 0 }).cases, '2251799813685249')

const cwd = mkdtempSync(join(tmpdir(), 'restock-'))
try {
  for (const name of ['restock.mts', 'save-plan.mjs', 'snapshot.json']) {
    copyFileSync(new URL(name, import.meta.url), join(cwd, name))
  }
  const run = (args, output = 'pipe') => execFileSync(process.execPath, args, {
    cwd, env: {}, encoding: 'utf8', stdio: ['ignore', output, 'pipe'], timeout: 15_000
  })
  const cli = fileURLToPath(new URL('../first-worker.mjs', import.meta.url))
  run([cli, '--init', '--from', './restock.mts#planRestock'])
  const worker = 'first-job/worker.mjs'
  const id = 'restock-1'
  const command = (action, file = 'snapshot.json') => [worker, action, id, '--input-file', file]

  // A completed SQLPage row alone lacks the two planning inputs.
  const { report_id, status, top_sku, top_units } = snapshot
  const row = { report_id, status, top_sku, top_units }
  for (const invalid of [row, { ...snapshot, top_units: 8 }, { ...snapshot, case_size: 0 }]) {
    writeFileSync(join(cwd, 'invalid.json'), JSON.stringify(invalid))
    assert.throws(() => run(['save-plan.mjs', id, 'invalid.json']), {
      status: 1, stderr: /^Nothing submitted\./
    })
    assert.equal(existsSync(join(cwd, 'first-job', 'requests.sqlite')), false)
  }

  // The caller exits without seeing either reply. Recover by reading the original request.
  run(['save-plan.mjs', id, 'snapshot.json'], 'ignore')
  assert.deepEqual(JSON.parse(run(command('confirm'))), { id, status: 'pending' })
  writeFileSync(join(cwd, 'changed.json'), JSON.stringify({ ...snapshot, on_hand: 4 }, null, 2) + '\n')
  assert.throws(() => run(['save-plan.mjs', id, 'changed.json']), {
    status: 1, stderr: /Save outcome: conflict/
  })
  assert.deepEqual(JSON.parse(run(command('confirm', 'changed.json'))), { id, status: 'conflict' })
  assert.throws(() => run(command('work-checked', 'changed.json')), { status: 1 })
  assert.deepEqual(JSON.parse(run(command('confirm'))), { id, status: 'pending' })
  run([worker, 'work-checked', id, '--timeout-ms', '120000', '--input-file', 'snapshot.json'], 'ignore')
  const receipt = JSON.parse(run(command('confirm')))
  const result = JSON.parse(run(command('result-checked')))
  assert.deepEqual(result, { report_id: snapshot.report_id, sku: 'PEN-01', cases: '2', spare_units: '3' })
  const bytes = Buffer.from(JSON.stringify(result))
  assert.deepEqual(receipt, { id, status: 'succeeded', bytes: bytes.length, sha256: hash('sha256', bytes) })
  assert.deepEqual(JSON.parse(run([worker, 'summary'])), { pending: 0, completed: 1 })
  console.log({ result, receipt })
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
