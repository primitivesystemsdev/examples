// Change this path if Fastify registers the upload route under a prefix.
const reports = '/bundle-reports/'

export async function reportLink (file) {
  if (file.size > 65_536) throw new Error('Choose the original CSV. The limit is 64 KiB.')
  // Hash the raw bytes. Decoding the text could drop a byte order mark.
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return reports + Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
}

// The net change can be negative even when an individual file grew.
function isReport (body) {
  const { deltaBytes, largestIncreases } = body
  if (Object.keys(body).length !== 2 || !Number.isSafeInteger(deltaBytes) ||
      Math.abs(deltaBytes) > 250 * 1_000_000_000 ||
      !Array.isArray(largestIncreases) || largestIncreases.length > 5) return false
  const files = new Set()
  let previous = 1_000_000_000
  let growth = 0
  for (const row of largestIncreases) {
    if (!row || Object.keys(row).length !== 2 ||
        typeof row.file !== 'string' || !row.file.trim() || row.file.length > 128 || files.has(row.file) ||
        !Number.isSafeInteger(row.deltaBytes) || row.deltaBytes <= 0 || row.deltaBytes > previous) return false
    files.add(row.file)
    previous = row.deltaBytes
    growth += row.deltaBytes
  }
  // At most 250 assets. Further increases can only follow a full top five.
  const remaining = 250 - files.size
  const maxExtra = files.size === 5 ? remaining * previous : 0
  return deltaBytes >= growth - remaining * 1_000_000_000 && deltaBytes <= growth + maxExtra
}

// Sends one GET. Only a confirmed report returns a link.
export async function recoverUpload (file, send = fetch) {
  const link = await reportLink(file)
  let status
  try {
    const response = await send(link, {
      method: 'GET',
      mode: 'same-origin',
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000)
    })
    status = response.status
    const json = /^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type'))
    if (!json || response.redirected || (response.url && response.url !== new URL(link, location.origin).href)) {
      return { state: 'unconfirmed', status }
    }
    if (status === 202) {
      const body = await response.json()
      if (body?.status === 'pending' && Object.keys(body).length === 1) return { state: 'pending', link }
    }
    if (status === 200 && response.headers.get('content-disposition') === 'attachment; filename="bundle-report.json"') {
      const report = await response.json()
      if (report && isReport(report)) return { state: 'ready', link, report }
    }
  } catch {
    // A failed read proves nothing about the upload.
  }
  return { state: 'unconfirmed', status }
}
