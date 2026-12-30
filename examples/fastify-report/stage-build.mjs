// From the original approved-build directory, pipe the read-only build-1
// confirmation here. No module loading, worker pickup, staging or upload.
import { hash } from 'node:crypto'
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const mode = process.argv[2]
const digest = bytes => hash('sha256', bytes)
const read = path => {
  if (!lstatSync(path).isFile()) throw new Error()
  return readFileSync(path)
}

let stop = 'Pipe the successful build-1 confirmation into stage-build.mjs prepare|check.'
try {
  if (process.argv.length !== 3 || !['prepare', 'check'].includes(mode) || process.stdin.isTTY) throw new Error()
  // The worker may still be opening SQLite when this process starts.
  const chunks = []
  let size = 0
  for await (const chunk of process.stdin) {
    size += chunk.length
    if (size > 512) throw new Error()
    chunks.push(chunk)
  }
  const receipt = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  if (receipt.id !== 'build-1' || receipt.status !== 'succeeded' ||
      receipt.bytes !== 117 || !/^[a-f0-9]{64}$/.test(receipt.sha256)) throw new Error()

  // Only the published synthetic manifest and calculation may enter this exercise.
  stop = 'Use the original approved-build example, including its exact sizes.json and report.mts.'
  const sizes = read('sizes.json')
  const source = read('report.mts')
  const binding = JSON.parse(read('first-job/job.json'))
  if (digest(sizes) !== 'b0166915cf48c056c4d94b514949c5abcce9649d66c0a7d1f6cba2be9f0d9c57' ||
      digest(source) !== '8d6ee1400ea2a7d8ee946023456207f135502fda44dbb49ece7caca8f2c5da2b' ||
      binding.spec !== './report.mts#compareBuilds' || binding.sha256 !== digest(source)) throw new Error()

  const rows = Object.entries(JSON.parse(sizes)).map(([label, [before, after]]) => ({ label, before, after }))
  const sample = JSON.stringify(rows, null, 2) + '\n'
  const calculation = source.toString('utf8') + `
export function compareAssets (assets: { label: string, before: number, after: number }[]) {
  const pairs: [string, [number, number]][] = assets.map(({ label, before, after }) => [label, [before, after]])
  return compareBuilds(Object.fromEntries(pairs))
}
`

  if (mode === 'prepare') {
    stop = 'Need a new build-list/ folder. Keep any existing files and check the original request.'
    mkdirSync('build-list', { mode: 0o700 })
    const options = { flag: 'wx', mode: 0o600 }
    writeFileSync('build-list/report.mts', calculation, options)
    writeFileSync('build-list/sample.json', sample, options)
    console.log('Review build-list/report.mts and sample.json. No new request saved.')
  } else {
    stop = 'Stop. Check the original request, synthetic list and staged files. Do not submit again.'
    if (!lstatSync('build-list').isDirectory() || !lstatSync('build-list/review').isDirectory()) throw new Error()
    const proof = JSON.parse(read('build-list/review/comparison.json'))
    if (proof.name !== 'measure' || proof.inputEnvelope !== 'items' ||
        proof.sourceSha256 !== digest(calculation) || proof.inputSha256 !== digest(sample) ||
        proof.resultSha256 !== receipt.sha256) throw new Error()
    console.log('The list stage records the same full result digest as build-1.')
  }
} catch {
  console.error(stop)
  process.exitCode = 1
}
