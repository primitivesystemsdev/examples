import { useRef, useState } from 'react'

const messages = {
  idle: 'Check the original request before saving.',
  checking: 'Checking November…',
  empty: 'No export found here. If you tried before, check the original folder.',
  missing: 'A save may already exist. Do not save again. Check November in the original folder.',
  saving: 'Saving November…',
  uncertain: 'No confirmed reply. Check November again in the original folder. Do not save again.',
  pending: 'Saved. You can close this tab and finish November in the worker.',
  succeeded: 'Ready. The worker saved 100,000 rows. You can copy the CSV now.',
  unknown: 'Could not confirm November. Keep the original folder and check again.',
}

// One fixed demo request. This flag can block Save, never confirm a receipt.
const attemptKey = 'vite-export:november-2026'
let attempted = false

function rememberAttempt() {
  attempted = true
  try { window.sessionStorage.setItem(attemptKey, '1') } catch { /* Keep the page guard. */ }
}

function mayHaveSaved() {
  if (attempted) return true
  try {
    attempted = window.sessionStorage.getItem(attemptKey) === '1'
  } catch { /* Storage may be blocked. */ }
  return attempted
}

export default function App() {
  const [status, setStatus] = useState('idle')
  const [first, setFirst] = useState(false)
  const busy = useRef(false)

  async function check(save) {
    if (busy.current) return
    if (save) {
      if (status !== 'empty' || !first) return
      if (mayHaveSaved()) return setStatus('missing')
      rememberAttempt()
    }
    busy.current = true
    setFirst(false)
    setStatus(save ? 'saving' : 'checking')
    try {
      const response = await fetch('/api/november', {
        method: save ? 'POST' : 'GET',
        headers: save ? { 'x-save-export': 'november' } : {},
        mode: 'same-origin', cache: 'no-store', redirect: 'error',
        signal: AbortSignal.timeout(15_000),
      })
      if (save) {
        // Deliberately lose the reply. Only a later GET confirms the save.
        await response.body?.cancel()
        setStatus('uncertain')
        return
      }
      if (!response.headers.get('content-type')?.startsWith('application/json')) throw Error()
      const receipt = await response.json()
      if (response.status === 202 && receipt.status === 'pending') {
        rememberAttempt()
        setStatus('pending')
      } else if (response.status === 200 && receipt.status === 'empty') {
        setStatus(mayHaveSaved() ? 'missing' : 'empty')
      } else if (response.status === 200 && receipt.status === 'succeeded' && receipt.rows === 100_000) {
        rememberAttempt()
        setStatus('succeeded')
      } else setStatus('unknown')
    } catch {
      setStatus(save ? 'uncertain' : 'unknown')
    } finally {
      busy.current = false
    }
  }

  return (
    <main style={{ maxWidth: '36rem', margin: '4rem auto', padding: '0 1rem' }}>
      <h1>November 2026 export</h1>
      <p>100,000 sample rows · Local CSV</p>
      <p role="status">{messages[status]}</p>
      <button type="button" disabled={status === 'checking' || status === 'saving'}
        onClick={() => check(false)}>Check November</button>
      {status === 'empty' && (
        <>
          <p><label>
            <input type="checkbox" checked={first} onChange={event => setFirst(event.target.checked)} />
            {' '}This is my first attempt to save November.
          </label></p>
          <p><button type="button" disabled={!first}
            onClick={() => check(true)}>Save once and ignore the reply</button></p>
        </>
      )}
      {status === 'pending' && (
        <p>If no worker is running, run <code>node finish-november.mjs</code> once
          in the original parent folder. Then check again.</p>
      )}
      {status === 'succeeded' && (
        <p>Follow the guide to copy the CSV outside the web app.</p>
      )}
    </main>
  )
}
