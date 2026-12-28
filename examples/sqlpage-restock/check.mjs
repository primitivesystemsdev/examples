import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { hash } from 'node:crypto'
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { readReport } from './read-report.mjs'
import { planRestock } from './restock.mts'

const { values } = parseArgs({ options: { compare: { type: 'boolean' } } })
const snapshot = JSON.parse(readFileSync(new URL('snapshot.json', import.meta.url)))
assert.throws(() => planRestock({ ...snapshot, status: 'pending' }))
assert.throws(() => planRestock({ ...snapshot, top_units: 8 }))
assert.throws(() => planRestock({ ...snapshot, case_size: 0 }))
assert.equal(planRestock({ ...snapshot, on_hand: 9 }).cases, '0')
assert.equal(planRestock({ ...snapshot, top_units: '9007199254740993', on_hand: 0 }).cases, '2251799813685249')

const cwd = mkdtempSync(join(tmpdir(), 'restock-'))
try {
  for (const name of ['restock.mts', 'save-plan.mjs']) {
    copyFileSync(new URL(name, import.meta.url), join(cwd, name))
  }
  // Stand in for Compose and psql. Feed the resulting file to the real save step below.
  const { report_id, status, top_sku, top_units } = snapshot
  const row = { report_id, status, top_sku, top_units }
  const file = join(cwd, 'snapshot.json')
  const args = [cwd, `http://localhost:8080/?report=${report_id}`, '3', '4', file]
  const reply = data => () => Buffer.from(JSON.stringify(data) + '\n')
  for (const invalid of [
    () => Buffer.alloc(0), () => Buffer.from(JSON.stringify(row).repeat(2)),
    reply({ ...row, status: 'pending' }), reply({ ...row, status: 'failed' }),
    reply({ ...row, top_sku: null }), reply({ ...row, top_units: 8 }),
    reply({ ...row, report_id: '00000000-0000-4000-8000-000000000099' })
  ]) {
    assert.throws(() => readReport(args, invalid))
    assert.equal(existsSync(file), false)
  }
  assert.throws(() => readReport([cwd, args[1], '3.5', '4', file], reply(row)), /Usage/)
  readReport(args, reply(row))
  assert.throws(() => readReport(args, reply({ ...row, top_units: '9' })), /new file/)
  assert.deepEqual(readFileSync(file), readFileSync(new URL('snapshot.json', import.meta.url)))

  const run = (args, output = 'pipe', input) => execFileSync(process.execPath, args, {
    cwd, env: {}, encoding: 'utf8', input, stdio: [input ? 'pipe' : 'ignore', output, 'pipe'], timeout: 15_000
  })
  const cli = fileURLToPath(new URL('../first-worker.mjs', import.meta.url))
  run([cli, '--init', '--from', './restock.mts#planRestock'])
  const worker = 'first-job/worker.mjs'
  const id = 'restock-1'
  const command = (action, file = 'snapshot.json') => [worker, action, id, '--input-file', file]

  // Missing planning inputs and unrelated fields must both fail before the save.
  for (const invalid of [
    row, { ...snapshot, top_units: 8 }, { ...snapshot, case_size: 0 },
    { ...snapshot, scratch_note: 'unused' }
  ]) {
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
  if (values.compare) {
    const original = readFileSync(file)
    const cliRun = (args, input = original) => run([cli, ...args], 'pipe', input)
    const stage = join(cwd, 'review')
    const settings = [id, 'measure', stage, '--timeout-seconds', '120']
    cliRun(['--stage-job', ...settings])
    const proof = JSON.parse(readFileSync(join(stage, 'comparison.json')))
    assert.equal(proof.inputSha256, hash('sha256', original))
    assert.equal(proof.resultSha256, receipt.sha256)
    cliRun(['--check-stage', ...settings])
    const replay = ['--compare-job', stage, '--timeout-seconds', '120']
    assert.throws(() => cliRun(replay, readFileSync(join(cwd, 'changed.json'))), {
      status: 1, stderr: /^Sample mismatch\. No job ran\./
    })
    const match = JSON.parse(cliRun(replay))
    assert.deepEqual(match, { mode: 'local', matchesSavedResult: true, job: 'measure' })
    console.log(match)
  }
  assert.deepEqual(JSON.parse(run([worker, 'summary'])), { pending: 0, completed: 1 })
  console.log({ result, receipt })
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
