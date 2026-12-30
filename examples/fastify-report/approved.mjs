// Run these from the app root. The worker is always a separate process.
//   node approved.mjs save
//   node first-job/worker.mjs work-checked build-1 < sizes.json
//   node approved.mjs check
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import Fastify from 'fastify'
import firstWorker from '@primitivesystemsdev/first-worker/fastify'
import { createJobHandler } from './first-job/route.mjs'

const mode = process.argv[2]
assert(process.argv.length === 3 && ['save', 'check'].includes(mode), 'Usage: node approved.mjs save|check')

// Synthetic data. A real app loads the approval and exact bytes from its own store.
const approval = {
  approved: true,
  owner: 'viewer-a',
  key: 'build-1',
  input: readFileSync(new URL('./sizes.json', import.meta.url))
}
const owner = { viewer: 'viewer-a', actions: ['save', 'read'] }
const other = { viewer: 'viewer-b', actions: ['save', 'read'] }

// The handler calls this again before it returns a result, so read the session afresh.
// Over live HTTP, also authenticate the session and check CSRF for saves.
async function lookup (request, action) {
  const session = await request.readSession()
  const allowed = approval.approved && session?.viewer === approval.owner &&
    session.actions.includes(action)
  return allowed ? { key: approval.key, input: approval.input } : null
}

// The worker result also contains filenames. Return only the checked total.
function selectResult ({ deltaBytes }) {
  if (!Number.isSafeInteger(deltaBytes)) throw new TypeError('Invalid deltaBytes')
  return { deltaBytes }
}

function buildApp (readSession, select) {
  const app = Fastify()
  app.decorateRequest('readSession', null)
  // Sessions come from local code, never from request headers, query or body.
  app.addHook('onRequest', async request => { request.readSession = readSession })
  app.register(firstWorker, { prefix: '/builds', createJobHandler, lookup, selectResult: select })
  return app
}

// Each call uses a fresh app without opening a port.
async function send (method, readSession, select = selectResult) {
  const app = buildApp(readSession, select)
  try {
    const response = await app.inject({ method, url: '/builds/report' })
    assert.equal(response.headers['cache-control'], 'private, no-store')
    return [response.statusCode, response.json()]
  } finally {
    await app.close()
  }
}

const denied = [404, { status: 'not_found' }]
assert.deepEqual(await send(mode === 'save' ? 'POST' : 'GET', () => other), denied)
const checks = ['other_viewer_denied']

// Ignore the POST reply as if the caller lost it. GET finds the saved request.
if (mode === 'save') await send('POST', () => owner)
const [code, body] = await send('GET', () => owner)

if (code === 202) {
  assert.deepEqual(body, { status: 'pending' })
  console.log(JSON.stringify({ mode, status: 'pending', checks }))
} else {
  assert.equal(code, 200, `Report status is ${body.status}`)
  const { deltaBytes } = selectResult(body.result)
  assert.deepEqual(body, { status: 'succeeded', result: { deltaBytes } })

  // Revoke access after the result is read. The final lookup must deny the reply.
  let session = owner
  const revoked = await send('GET', () => session, value => {
    const result = selectResult(value)
    session = null
    return result
  })
  assert.equal(session, null)
  assert.deepEqual(revoked, denied)
  checks.push('revoked_during_read_denied')
  console.log(JSON.stringify({ mode, status: 'succeeded', deltaBytes, checks }))
}
