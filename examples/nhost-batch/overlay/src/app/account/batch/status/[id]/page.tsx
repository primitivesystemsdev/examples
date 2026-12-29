import { notFound } from 'next/navigation'
import { batch } from '../../server'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export default async function Status({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const reply = await batch().check(id)
  if (reply.status === 'missing') notFound()
  const message = new Map([
    ['pending', 'Still processing. Check again later.'],
    ['prepared', 'No submission recorded. An approval could still be in progress. Contact the operator.'],
    ['unknown', 'A run may have started. Ask the operator to reconcile this request in Runs.'],
    ['different', 'The hosted answer differs from your local result. Contact the operator.'],
    ['failed', 'The run failed. Contact the operator.'],
    ['matched', 'The hosted forecast matches the saved answer.'],
  ]).get(reply.status) ?? 'No verified answer. Check access and the original records.'

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-xl font-semibold">Import forecast · {id}</h1>
      <p role="status">{message}</p>
      {reply.status === 'matched' && 'result' in reply &&
        <pre className="overflow-auto">{JSON.stringify(reply.result, null, 2)}</pre>}
      <p>Keep this address. Checking never starts work. Do not submit again.</p>
      <a className="underline" href={'/account/batch/status/' + encodeURIComponent(id)}>Check again</a>
    </main>
  )
}
