// Synthetic rows only. The app sends the query, never all the rows.
export function buildCsv({ owner, fields, region, sort }) {
  // Every other order is in the west region. A second owner has only eight orders.
  const size = owner === 'blue' ? 20000 : owner === 'green' ? 8 : 0;
  if (!size || !Array.isArray(fields) || !fields.length || new Set(fields).size !== fields.length ||
      !fields.every((field) => field === 'id' || field === 'units') ||
      !['west', 'east'].includes(region) || !['asc', 'desc'].includes(sort)) {
    throw new Error('Invalid synthetic order query.');
  }
  const lines = [fields.join(',')];
  for (let i = 0; i < size; i += 1) {
    const id = sort === 'desc' ? size - i : i + 1;
    if ((id % 2 ? 'west' : 'east') !== region) continue;
    const row = { id, units: (id % 9) + 1 };
    // Only fixed headers and positive integers can appear in this CSV.
    lines.push(fields.map((field) => row[field]).join(','));
  }
  return lines.join('\r\n') + '\r\n';
}
