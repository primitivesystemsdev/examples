// One scenario, no inventory changes. SQLPage's top_units is a PostgreSQL bigint.
type Snapshot = {
  report_id: string
  status: string
  top_sku: string
  top_units: string
  on_hand: number
  case_size: number
}

export function validateSnapshot(input: Snapshot) {
  const { report_id, status, top_sku, top_units, on_hand, case_size } = input
  if (status !== 'done' || typeof report_id !== 'string' ||
      !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(report_id) ||
      typeof top_sku !== 'string' || !/^[A-Za-z0-9._-]{1,64}$/.test(top_sku) ||
      typeof top_units !== 'string' || !/^[1-9][0-9]{0,18}$/.test(top_units) ||
      BigInt(top_units) > 9_223_372_036_854_775_807n ||
      !Number.isSafeInteger(on_hand) || on_hand < 0 ||
      !Number.isSafeInteger(case_size) || case_size < 1) {
    throw new Error('Check the completed report, stock count and case size.')
  }
}

export function planRestock(input: Snapshot) {
  validateSnapshot(input)
  const { report_id, top_sku, top_units, on_hand, case_size } = input
  const shortage = BigInt(top_units) - BigInt(on_hand)
  const size = BigInt(case_size)
  const cases = shortage > 0n ? (shortage + size - 1n) / size : 0n
  return { report_id, sku: top_sku, cases: String(cases), spare_units: String(cases * size - shortage) }
}
