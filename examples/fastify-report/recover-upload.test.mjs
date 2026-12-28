import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { recoverUpload, reportLink } from './recover-upload.mjs'

const csv = 'file,before,after\r\ncafé.css,0,2200\r\n'
const report = { deltaBytes: 2200, largestIncreases: [{ file: 'café.css', deltaBytes: 2200 }] }
const choose = (content, name = 'sizes.csv') => new File([content], name, { type: 'text/csv' })

const attachment = body => Response.json(body, {
  headers: { 'Content-Disposition': 'attachment; filename="bundle-report.json"' }
})

// Models the route responses for one signed-in owner.
function fakeApp () {
  const app = {
    calls: [],
    saved: null,
    finished: false,
    async upload (file) {
      app.saved = '/bundle-reports/' + hash('sha256', Buffer.from(await file.arrayBuffer()))
      throw new Error('reply lost')
    },
    async send (link, options) {
      app.calls.push({ link, method: options.method, mode: options.mode, redirect: options.redirect })
      if (link !== app.saved) return Response.json({ error: 'status_unavailable' }, { status: 503 })
      if (!app.finished) return Response.json({ status: 'pending' }, { status: 202 })
      return attachment(report)
    }
  }
  return app
}

test('finds the report after the upload reply is lost', async () => {
  const app = fakeApp()
  await assert.rejects(app.upload(choose(csv)), /reply lost/)
  const link = '/bundle-reports/' + hash('sha256', Buffer.from(csv, 'utf8'))
  const get = { link, method: 'GET', mode: 'same-origin', redirect: 'error' }

  assert.deepEqual(await recoverUpload(choose(csv), app.send), { state: 'pending', link })
  assert.deepEqual(app.calls, [get])

  app.finished = true
  assert.deepEqual(await recoverUpload(choose(csv, 'renamed.csv'), app.send), { state: 'ready', link, report })
  assert.deepEqual(app.calls, [get, get])
})

test('does not match changed bytes', async () => {
  const changes = {
    value: csv.replace('2200', '2201'),
    newline: csv.replaceAll('\r\n', '\n'),
    'byte order mark': '\uFEFF' + csv,
    'unicode form': csv.normalize('NFD')
  }
  for (const [name, content] of Object.entries(changes)) {
    const app = fakeApp()
    await assert.rejects(app.upload(choose(csv)), /reply lost/)
    assert.deepEqual(await recoverUpload(choose(content), app.send), { state: 'unconfirmed', status: 503 }, name)
    assert.equal(app.calls.length, 1, name)
  }
})

test('stops after one read when the state is unclear', async () => {
  const replies = {
    'missing upload': [503, () => Response.json({ error: 'status_unavailable' }, { status: 503 })],
    'unreadable result': [503, () => Response.json({ error: 'result_unavailable' }, { status: 503 })],
    'signed out': [401, () => new Response(null, { status: 401 })],
    'HTML page': [200, () => new Response('<p>Sign in</p>', { headers: { 'Content-Type': 'text/html' } })],
    'pending with an error': [202, () => Response.json({ status: 'pending', error: 'unknown' }, { status: 202 })],
    'wrong content type': [202, () => new Response('{"status":"pending"}', { status: 202 })],
    'wrong attachment': [200, () => Response.json(report, { headers: { 'Content-Disposition': 'attachment; filename="other.json"' } })],
    'no attachment': [200, () => Response.json(report)],
    'bad row': [200, () => attachment({ deltaBytes: 0, largestIncreases: [null] })],
    'wrong direction': [200, () => attachment({ deltaBytes: -10, largestIncreases: [{ file: 'a', deltaBytes: -10 }] })],
    'impossible total': [200, () => attachment({ deltaBytes: 1, largestIncreases: [] })],
    'duplicate file': [200, () => attachment({ deltaBytes: 0, largestIncreases: Array(2).fill(report.largestIncreases[0]) })],
    'unknown JSON': [200, () => Response.json({ status: 'succeeded' })],
    'lost GET': [undefined, () => { throw new TypeError('network error') }]
  }
  for (const [name, [status, reply]] of Object.entries(replies)) {
    let calls = 0
    const result = await recoverUpload(choose(csv), async () => {
      calls++
      return reply()
    })
    assert.deepEqual(result, { state: 'unconfirmed', status }, name)
    assert.equal(calls, 1, name)
  }
})

test('a report with no increases can be ready', async () => {
  const file = choose('file,before,after\nmain.js,100,75\n')
  const report = { deltaBytes: -25, largestIncreases: [] }
  assert.deepEqual(await recoverUpload(file, async () => attachment(report)), {
    state: 'ready', link: await reportLink(file), report
  })
})

test('a top five can omit smaller increases', async () => {
  const rows = Array.from({ length: 6 }, (_, i) => [`file${i}`, 0, 6 - i])
  const file = choose('file,before,after\n' + rows.join('\n'))
  const largestIncreases = rows.slice(0, 5).map(([file, , deltaBytes]) => ({ file, deltaBytes }))
  const get = changes => recoverUpload(file, async () => attachment({ deltaBytes: 21, largestIncreases: changes }))
  assert.equal((await get(largestIncreases)).state, 'ready')
  assert.equal((await get(largestIncreases.reverse())).state, 'unconfirmed')
})

test('keeps the 64 KiB file limit', async () => {
  const largest = new Uint8Array(65_536)
  assert.equal(await reportLink(choose(largest)), '/bundle-reports/' + hash('sha256', largest))
  let calls = 0
  await assert.rejects(recoverUpload(choose(new Uint8Array(65_537)), async () => { calls++ }), /64 KiB/)
  assert.equal(calls, 0)
})
