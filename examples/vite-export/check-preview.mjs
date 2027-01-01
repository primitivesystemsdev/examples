import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'

const root = resolve(import.meta.dirname, '../..')
const app = 'my app'

function setup(t) {
  const parent = mkdtempSync(join(tmpdir(), 'vite-export-check-'))
  t.after(() => rmSync(parent, { recursive: true, force: true }))
  mkdirSync(join(parent, app))
  return parent
}

function copyHelpers(parent) {
  return spawnSync('sh', [join(import.meta.dirname, 'copy-server.sh'), app], {
    cwd: parent, env: { PATH: '/usr/bin:/bin' }, encoding: 'utf8', timeout: 10_000,
  })
}

test('fresh copy keeps the sources and resolves every local import', async t => {
  const parent = setup(t)
  const result = copyHelpers(parent)
  assert.equal(result.status, 0, result.stderr)

  for (const [copy, source] of [
    [`${app}/preview.mjs`, 'examples/vite-export/preview.mjs'],
    ['november-server/src/app/report+api.mjs', 'expo/src/app/report+api.js'],
    ['november-server/server/november.mjs', 'expo/server/november.mjs'],
    ['november-server/server/expected.mjs', 'expo/server/expected.mjs'],
    ['november-server/finish-november.mjs', 'expo/finish-november.mjs'],
  ]) assert.deepEqual(readFileSync(join(parent, copy)), readFileSync(join(root, source)), copy)
  assert.deepEqual(readdirSync(join(parent, app)), ['preview.mjs'])

  // Follow the preview's own route import without loading Vite.
  const preview = join(parent, app, 'preview.mjs')
  const specifier = readFileSync(preview, 'utf8').match(/from '(\.\.\/[^']+)'/)?.[1]
  assert.ok(specifier, 'Expected a route import')
  const route = await import(new URL(specifier, pathToFileURL(preview)).href)
  assert.equal(typeof route.POST, 'function')
  const response = await route.GET(new Request('http://example.test/'))
  assert.equal(response.status, 404)
  assert.deepEqual(await response.json(), { status: 'disabled' })

  // With no queue, the worker command must load and then stop safely.
  const finish = spawnSync(process.execPath, ['finish-november.mjs'], {
    cwd: parent, env: {}, encoding: 'utf8', timeout: 10_000,
  })
  assert.equal(finish.status, 1)
  assert.match(finish.stderr, /^Check the saved request/)
})

test('a collision stops the copy before it writes', t => {
  for (const name of [`${app}/preview.mjs`, 'november-server', 'report+api.mjs', 'finish-november.mjs', 'first-export']) {
    for (const broken of [false, true]) {
      const parent = setup(t)
      const path = join(parent, name)
      if (broken) symlinkSync('missing', path)
      else writeFileSync(path, 'keep')
      const before = readdirSync(parent, { recursive: true }).sort()

      const result = copyHelpers(parent)
      assert.equal(result.status, 1, name)
      assert.ok(result.stderr.includes(`Check ${name} before setup.`), result.stderr)
      assert.deepEqual(readdirSync(parent, { recursive: true }).sort(), before)
      assert.equal(broken ? readlinkSync(path) : readFileSync(path, 'utf8'), broken ? 'missing' : 'keep')
    }
  }
})
