// Run in the private workspace. Check the same bytes we hand to the client.
import { constants } from 'node:fs'
import { open } from 'node:fs/promises'
import { parseJobInput } from './first-job/check-job-input.mjs'
import { requestJobChecked } from './first-job/client.mjs'
import { validateSnapshot } from './restock.mts'

const [id, path] = process.argv.slice(2)
if (process.argv.length !== 4 || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id)) {
  console.error('Usage: node save-plan.mjs restock-1 snapshot.json')
  process.exit(1)
}

let bytes
try {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const stat = await file.stat()
    if (!stat.isFile() || stat.size > 262144) throw new Error()
    bytes = await file.readFile()
  } finally {
    await file.close()
  }
  const snapshot = parseJobInput(bytes)
  validateSnapshot(snapshot)
  // All six fields are required. Staging would carry any extra fields into the job input.
  if (Object.keys(snapshot).length !== 6) throw new Error()
} catch {
  console.error('Nothing submitted. Use exactly report_id, status (done), top_sku, top_units as text, on_hand and case_size.')
  process.exit(1)
}

const reply = await requestJobChecked(id, bytes)
if (reply.ok) {
  console.log(JSON.stringify(reply.receipt))
} else {
  console.error(`Save outcome: ${reply.outcome}. Confirm with the original ID and file before doing anything else.`)
  process.exitCode = 1
}
