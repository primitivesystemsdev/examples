import { headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { batch } from '../server'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export default async function Review() {
  const terms = await batch().review()
  if (!terms) notFound()
  const { id, reviewSha256 } = terms
  const url = '/account/batch/status/' + encodeURIComponent(id)

  async function submit(data: FormData) {
    'use server'
    const origin = (await headers()).get('origin')
    if (data.get('confirm') === reviewSha256) {
      await batch().approve(id, reviewSha256, origin)
    }
    redirect(url)
  }

  return (
    <main className="mx-auto max-w-2xl space-y-4 break-words p-6">
      <h1 className="text-xl font-semibold">Compare one import forecast</h1>
      <p>If anyone may have started it, <a className="underline" href={url}>check this request</a> instead.</p>
      <p>Send the saved synthetic input to {terms.name} on Primitive in development.
        One attempt can run for up to {terms.timeoutSeconds} seconds.
        The estimate reserves {terms.reservedSeconds} seconds including startup,
        up to ${(terms.maxCreditMicroUsd / 1_000_000).toFixed(6)} USD in credit.
        Price and version can change before submission. A different answer still incurs a charge.</p>
      <p>Compare the account, hashes and terms with your original private review.</p>
      <pre className="whitespace-pre-wrap break-all">{JSON.stringify(terms, null, 2)}</pre>
      <form action={submit} className="space-y-4">
        <label className="block">
          <input type="checkbox" name="confirm" value={reviewSha256} required /> I approve this input and charge.
        </label>
        <button className="rounded border px-3 py-2" type="submit">Start one paid run</button>
      </form>
    </main>
  )
}
