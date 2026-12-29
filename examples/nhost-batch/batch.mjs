import { hash } from 'node:crypto'
import { reportActions } from '../next-hosted-report/report.mjs'

// One pre-reviewed run for one Nhost account. The operator keeps a private
// copy of the digest from prepareReport, separate from the app database.
export function batchFor(getVerifiedUser, query, settings) {
  const { NHOST_BATCH_OWNER: owner, NHOST_BATCH_ID: id, NHOST_BATCH_SHA256: digest } = settings

  async function allowed(request) {
    if (!owner || !id || request !== id || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id)) return false
    try {
      return (await getVerifiedUser())?.id === owner
    } catch {
      return false
    }
  }

  function validOrigin(value) {
    if (!URL.canParse(value)) return false
    const { origin, protocol, hostname } = new URL(value)
    return origin === value && (protocol === 'https:' || (protocol === 'http:' && hostname === 'localhost'))
  }

  const enabled = settings.NHOST_BATCH_APPROVE === 'yes' && validOrigin(settings.NHOST_BATCH_ORIGIN) &&
    !!settings.JOBS_RUN_KEY && !!settings.JOBS_READ_KEY && settings.JOBS_RUN_KEY !== settings.JOBS_READ_KEY &&
    typeof digest === 'string' && /^[a-f0-9]{64}$/.test(digest)

  const actions = reportActions(query, async (request, action) => {
    if (!await allowed(request)) return null
    if (action === 'check') return { owner, apiKey: settings.JOBS_READ_KEY }
    return enabled && action === 'approve' ? { owner, apiKey: settings.JOBS_RUN_KEY } : null
  })

  async function review() {
    if (!enabled || !await allowed(id)) return null
    try {
      const { rows } = await query(
        'SELECT receipt FROM report_trials WHERE owner_id=$1 AND request_id=$2', [owner, id])
      if (rows.length !== 1) return null
      const { status, reviewSha256, plan } = JSON.parse(rows[0].receipt)
      if (status !== 'prepared' || reviewSha256 !== digest || plan.owner !== owner || plan.id !== id ||
          hash('sha256', JSON.stringify(plan)) !== digest || !await allowed(id)) return null
      if (plan.scope.name !== 'batch-estimate' || plan.scope.environment !== 'development') return null
      const { name, projectId, workspaceId, versionId, digest: bundle,
        timeoutSeconds, reservedSeconds, maxCreditMicroUsd } = plan.scope
      return { id, owner, reviewSha256, name, projectId, workspaceId, versionId, bundle,
        timeoutSeconds, reservedSeconds, maxCreditMicroUsd,
        input: plan.inputSha256, answer: plan.resultSha256 }
    } catch {
      return null
    }
  }

  async function approve(request, confirmation, origin) {
    if (!enabled || request !== id || origin !== settings.NHOST_BATCH_ORIGIN || confirmation !== digest) {
      return { status: 'blocked' }
    }
    return actions.approve(id, digest)
  }

  return { review, approve, check: request => actions.check(request) }
}
