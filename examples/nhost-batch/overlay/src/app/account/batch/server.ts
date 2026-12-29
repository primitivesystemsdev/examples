import 'server-only'
import { Pool } from 'pg'
import { getVerifiedUser } from '@/lib/nhost/server'
import { batchFor } from '../../../../examples/nhost-batch/batch.mjs'

let pool: Pool | undefined

function query(sql: string, values: unknown[]) {
  const connectionString = process.env.NHOST_BATCH_DATABASE_URL
  if (!connectionString) throw new Error('Missing report database')
  if (!pool) {
    pool = new Pool({ connectionString, max: 2, connectionTimeoutMillis: 5000, idleTimeoutMillis: 10000 })
    pool.on('error', () => console.error('Report database disconnected'))
  }
  return pool.query(sql, values)
}

export function batch() {
  return batchFor(getVerifiedUser, query, process.env)
}
