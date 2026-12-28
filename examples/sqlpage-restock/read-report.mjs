// Read one synthetic report from the running SQLPage demo. Never fetch the link or submit a job.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { parseJobInput } from '../check-job-input.mjs'
import { validateSnapshot } from './restock.mts'

export function readReport(args, run = execFileSync) {
  const [cwd, link, stock, size, file] = args
  const report = /^http:\/\/(?:localhost|127\.0\.0\.1):8080\/\?report=([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/.exec(link)?.[1]
  const count = /^(0|[1-9][0-9]{0,15})$/
  if (args.length !== 5 || !cwd || !report || !file || !count.test(stock) || !count.test(size) ||
      !Number.isSafeInteger(Number(stock)) || !Number.isSafeInteger(Number(size)) || size === '0') {
    throw new Error('Usage: node read-report.mjs SQLPAGE_DIR REPORT_URL ON_HAND CASE_SIZE NEW_FILE')
  }

  let bytes
  try {
    bytes = run('docker', [
      'compose', 'exec', '-T', 'db', 'psql', '-XqAt', '-U', 'sales', '-d', 'sales',
      '-v', 'ON_ERROR_STOP=1', '-v', `report_id=${report}`
    ], {
      cwd, input: readFileSync(new URL('snapshot.sql', import.meta.url)),
      stdio: 'pipe', maxBuffer: 16_384, timeout: 15_000
    })
  } catch {
    throw new Error('Read failed. Check the SQLPage example directory and running Compose database.')
  }
  if (!bytes.length) throw new Error('No completed report matched. Reopen the link and check the report.')

  let snapshot
  try {
    const { report_id, status, top_sku, top_units } = parseJobInput(bytes)
    if (report_id !== report) throw new Error()
    snapshot = { report_id, status, top_sku, top_units, on_hand: Number(stock), case_size: Number(size) }
    validateSnapshot(snapshot)
  } catch {
    throw new Error('Expected one valid completed report matching the link.')
  }

  try {
    writeFileSync(file, JSON.stringify(snapshot, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
  } catch {
    throw new Error('Could not write a new file. Keep earlier snapshots and use a fresh name.')
  }
}

if (import.meta.main) {
  try {
    readReport(process.argv.slice(2))
    console.log('Snapshot written. Check the SKU, demand, stock and case size before saving a plan.')
  } catch (error) {
    console.error('Nothing submitted.', error.message)
    process.exitCode = 1
  }
}
