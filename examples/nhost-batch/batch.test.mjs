import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { registerHooks } from 'node:module'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { clients } from './fake-sdk.mjs'
import { estimate } from './estimate.ts'
import sample from './sample.json' with { type: 'json' }

const hooks = registerHooks({
  resolve(name, context, next) {
    if (name === '@primitivesystemsdev/sdk') {
      return { shortCircuit: true, url: new URL('./fake-sdk.mjs', import.meta.url).href }
    }
    return next(name, context)
  },
})
const { batchFor } = await import('./batch.mjs')
const { prepareReport } = await import('../next-hosted-report/report.mjs')
hooks.deregister()

const id = 'batch-1'
const owner = 'test-alice'
const origin = 'https://example.test'
const name = 'batch-estimate'
const input = { ...sample, batchSize: 40, trials: 100, deadlineMs: 2000 }
const result = estimate(input)

async function fixture(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => { db.close(); clients.clear() })
  db.exec('CREATE TABLE report_trials(owner_id TEXT, request_id TEXT, original BLOB, answer TEXT, receipt TEXT, PRIMARY KEY(owner_id,request_id))')
  const query = (sql, values) => ({
    rows: db.prepare(sql).all(Object.fromEntries(values.map((v, i) => ['$' + (i + 1), v]))),
  })

  const versionId = 'ver_' + '1'.repeat(32)
  const workspaceId = 'ws_' + '2'.repeat(32)
  const projectId = 'prj_' + '3'.repeat(32)
  const planId = 'plan_' + '4'.repeat(32)
  const digest = '5'.repeat(64)
  const target = { environment: 'development', baseUrl: 'https://primitivesystems.dev', projectId }
  const deployment = { schemaVersion: 1, operation: 'deploy', name, planId, digest }
  const files = [name + '.ts', name + '.json', 'calculation.ts'].map(file => ({
    file: 'jobs/' + file, digest: hash('sha256', 'simulated ' + file),
  }))
  const originalBytes = Buffer.from(JSON.stringify(input))
  const terms = await prepareReport(query, {
    id, owner, originalBytes, savedResult: result, workspaceId, projectId,
    comparison: { name, entrySha256: files[0].digest, manifestSha256: files[1].digest,
      sourceSha256: files[2].digest, inputSha256: hash('sha256', originalBytes),
      resultSha256: hash('sha256', JSON.stringify(result)) },
    preview: { ...deployment, target, files, entry: files[0].file, mode: 'offline', backend: 'local-process',
      status: 'preview', timeoutSeconds: 30, maxAttempts: 1, reservedSeconds: 90,
      priceRevision: 'usage-usd-1', maxCreditMicroUsd: 9000, maxIncrementalMicroUsd: 0 },
    deployed: { ...deployment, mode: 'hosted', status: 'active', versionId, backend: 'aws',
      scope: { ...target, backend: 'aws' } },
  })
  const settings = { NHOST_BATCH_OWNER: owner, NHOST_BATCH_ID: id, NHOST_BATCH_ORIGIN: origin,
    NHOST_BATCH_SHA256: terms.reviewSha256, NHOST_BATCH_APPROVE: 'yes',
    JOBS_READ_KEY: 'simulated-read', JOBS_RUN_KEY: 'simulated-submit' }
  const state = { user: { id: owner }, submissions: [], reads: 0 }
  const saved = () => JSON.parse(db.prepare('SELECT receipt FROM report_trials').get().receipt)
  const runId = 'run_' + '6'.repeat(32)
  const accepted = { id: runId, job: name, versionId, statusUrl: '/v1/runs/' + runId,
    createdAt: '2026-01-01T00:00:00Z', status: 'queued' }
  const me = { workspaceId, projectId, environment: 'development', backend: 'aws', expiresAt: null }

  clients.set(settings.JOBS_RUN_KEY, () => ({
    me: () => ({ ...me, scopes: ['read', 'run'] }),
    estimate: () => ({ reservedSeconds: 90, maxCreditMicroUsd: 9000 }),
    usage: () => ({ currency: 'USD', availableSeconds: 90, remainingProjectSeconds: 90 }),
    jobs: { list() {
      if (state.revokeBeforeSubmit) state.user = null
      return { items: [{ name, activeVersionId: versionId, versions: [
        { id: versionId, name, active: true, digest, timeoutSeconds: 30, maxAttempts: 1 },
      ] }] }
    } },
    runs: { snapshot() { throw Error('Never read with submit key') }, create(job, request) {
      state.submissions.push([saved().status, job, request])
      if (state.noReceipt) throw Error('Lost receipt')
      return accepted
    } },
  }))
  clients.set(settings.JOBS_READ_KEY, () => ({
    me: () => ({ ...me, scopes: ['read'] }),
    runs: { snapshot(requested) {
      assert.equal(requested, runId)
      state.reads++
      if (state.pending) return { run: { ...accepted, lineage: null, finishedAt: null } }
      const proof = { attempts: [{ id: 'attempt-1', status: 'succeeded', launched: true, exitCode: 0 }], artifacts: [], costMicroUsd: 6000,
        usage: { reservedSeconds: 90, settlementCount: 1, settledAt: '2026-01-01T00:00:10Z' } }
      return {
        run: { ...accepted, ...proof, status: 'succeeded', lineage: null, error: null,
          finishedAt: '2026-01-01T00:00:09Z', output: state.different ? {} : result },
        verify() {
          if (state.revokeAfterRead) state.user = null
          return { ...proof, backend: 'aws', platformVerified: !state.unverified }
        },
      }
    } },
  }))
  const page = (overrides = {}) => batchFor(async () => state.user, query, { ...settings, ...overrides })
  const args = [id, terms.reviewSha256, origin]
  return { db, state, saved, page, args }
}

test('equal task lengths give the exact completion boundary with two and four slots', () => {
  assert.deepEqual(estimate({ ...input, batchSize: 5, samplesMs: [100], deadlineMs: 200 }), {
    batchSize: 5, trials: 100, deadlineMs: 200,
    twoSlots: { p95Ms: 300, late: 100 }, fourSlots: { p95Ms: 200, late: 0 },
  })
  assert.deepEqual(estimate(input), result)
  assert.throws(() => estimate({ ...input, samplesMs: Array(1) })) // Array.every skips missing elements.
  for (const invalid of [{ trials: 0 }, { samplesMs: [] }, { batchSize: 10001 }, { token: 'private' }]) {
    assert.throws(() => estimate({ ...input, ...invalid }))
  }
})

test('two approval clicks, lost browser replies and a read-only return to the original request', async t => {
  const { state, saved, page, args } = await fixture(t)
  const view = await page().review()
  assert.equal(view.maxCreditMicroUsd, 9000)
  assert.ok(!JSON.stringify(view).includes(saved().plan.key))
  assert.deepEqual(await page().check(id), { status: 'prepared' })
  await Promise.all([page().approve(...args), page().approve(...args)])
  assert.deepEqual(state.submissions, [['unknown', name, { input, idempotencyKey: saved().plan.key }]])
  assert.equal(await page().review(), null)
  const reader = () => page({ JOBS_RUN_KEY: undefined, NHOST_BATCH_APPROVE: undefined, NHOST_BATCH_SHA256: undefined })
  state.pending = true
  assert.deepEqual(await reader().check(id), { status: 'pending' })
  state.pending = false
  assert.deepEqual(await reader().check(id), { status: 'matched', result })
  assert.equal(state.submissions.length, 1)
})

test('wrong account, wrong request, lost permission, wrong terms and wrong origin all block submission', async t => {
  const { state, saved, page, args } = await fixture(t)
  state.user = { id: 'other' }
  assert.equal(await page().review(), null)
  assert.deepEqual(await page().check(id), { status: 'missing' })
  await page().approve(...args)
  state.user = { id: owner }
  await page().approve('other', args[1], origin)
  await page().approve(id, 'wrong', origin)
  await page().approve(id, args[1], 'https://wrong.test')
  await page({ NHOST_BATCH_APPROVE: undefined }).approve(...args)
  state.revokeBeforeSubmit = true
  await page().approve(...args)
  assert.equal(saved().status, 'prepared')
  assert.deepEqual(state.submissions, [])
})

test('a changed plan blocks review and submission', async t => {
  const { db, saved, page, args, state } = await fixture(t)
  const row = saved()
  row.plan.scope.name = 'other-job'
  db.prepare('UPDATE report_trials SET receipt=?').run(JSON.stringify(row))
  assert.equal(await page().review(), null)
  await page().approve(...args)
  assert.deepEqual(state.submissions, [])
})

test('a missing SDK receipt stays unknown, even if the operator tries again', async t => {
  const { state, page, args } = await fixture(t)
  state.noReceipt = true
  await page().approve(...args)
  await page().approve(...args)
  assert.deepEqual(await page().check(id), { status: 'unknown' })
  assert.equal(state.reads, 0)
  assert.equal(state.submissions.length, 1)
})

test('different or unverified answers and a session lost during the check disclose no result', async t => {
  const { state, page, args } = await fixture(t)
  await page().approve(...args)
  state.different = true
  assert.deepEqual(await page().check(id), { status: 'different' })
  state.different = false
  state.unverified = true
  assert.deepEqual(await page().check(id), { status: 'unverified' })
  state.unverified = false
  state.revokeAfterRead = true
  assert.deepEqual(await page().check(id), { status: 'missing' })
})

test('unconfigured or expired approval does not prevent a read-only check', async t => {
  const { page, state, args } = await fixture(t)
  for (const override of [
    { NHOST_BATCH_ORIGIN: '' }, { NHOST_BATCH_ORIGIN: 'http://example.test' },
    { JOBS_RUN_KEY: undefined }, { JOBS_RUN_KEY: 'simulated-read' },
    { NHOST_BATCH_SHA256: '0'.repeat(64) },
  ]) {
    const restricted = page(override)
    assert.equal(await restricted.review(), null)
    await restricted.approve(...args)
    assert.deepEqual(await restricted.check(id), { status: 'prepared' })
  }
  assert.equal(state.submissions.length, 0)
})
