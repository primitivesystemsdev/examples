// Synthetic, immutable inventory. Page reads and the worker use one query.
const version = 'inventory-7';
const fields = ['id', 'site', 'units', 'note'];
const total = 12000;

function requireValid(condition) {
  if (!condition) throw new Error('Unsupported table state or selection.');
}

function literal(search) {
  return search?.regex === false && Array.isArray(search.fixed) && !search.fixed.length;
}

function query(owner, params) {
  requireValid(['blue', 'red'].includes(owner));
  const { draw, start, length, columns, search, order } = params;
  requireValid(Number.isSafeInteger(draw) && draw > 0 &&
    Number.isSafeInteger(start) && start >= 0 && start < total && length === 10);
  requireValid(Array.isArray(columns) && columns.length === fields.length &&
    columns.every((column, i) => column.data === fields[i] && column.name === fields[i] &&
      column.searchable === (i === 1) && column.orderable === (i === 2) &&
      literal(column.search) && column.search.value === ''));
  requireValid(literal(search) && typeof search.value === 'string' && search.value.length <= 64);
  requireValid(Array.isArray(order) && order.length === 1 && order[0].column === 2 &&
    order[0].name === 'units' && ['asc', 'desc'].includes(order[0].dir));
  return { owner, version, site: search.value.toLowerCase(), direction: order[0].dir };
}

function inventory(owner, n) {
  return {
    id: owner + '-' + n,
    site: n % 2 ? 'West' : 'East',
    units: 1 + n % 9,
    note: n === 1 ? ' =1+2' : n === 19 ? 'Bin "A",\r\nshelf 2' : 'Stock ' + n,
  };
}

function matching({ owner, site, direction }, numbers) {
  const sign = direction === 'asc' ? 1 : -1;
  return numbers.map(n => inventory(owner, n))
    .filter(row => row.site.toLowerCase().includes(site))
    // The unique numeric suffix breaks ties across pages in both directions.
    .sort((a, b) => sign * (a.units - b.units) ||
      Number(a.id.split('-')[1]) - Number(b.id.split('-')[1]));
}

export function page(owner, params) {
  const filter = query(owner, params);
  const rows = matching(filter, Array.from({ length: total }, (_, i) => i + 1));
  return {
    draw: params.draw, version, recordsTotal: total, recordsFiltered: rows.length,
    data: rows.slice(params.start, params.start + params.length),
  };
}

function selected({ owner, ids }) {
  requireValid(Array.isArray(ids) && ids.length > 0 && ids.length <= 2000 &&
    new Set(ids).size === ids.length);
  return ids.map(id => {
    const n = typeof id === 'string' ? Number(id.split('-')[1]) : NaN;
    requireValid(Number.isSafeInteger(n) && n >= 1 && n <= total && id === owner + '-' + n);
    return n;
  });
}

// Discard pagination only after validating the same query as the page handler.
export function approve(owner, snapshot) {
  requireValid(snapshot.version === version && snapshot.selection.mode === 'additive');
  const input = { ...query(owner, snapshot.params), ids: snapshot.selection.rows };
  selected(input);
  return Buffer.from(JSON.stringify(input));
}

function cell(value) {
  return '"' + String(value).replaceAll('"', '""') + '"';
}

export function buildCsv(input) {
  requireValid(input.version === version && ['blue', 'red'].includes(input.owner) &&
    typeof input.site === 'string' && input.site.length <= 64 &&
    ['asc', 'desc'].includes(input.direction));
  const rows = matching(input, selected(input));
  const lines = ['id,site,units,note'];
  for (const row of rows) {
    // Only note is free text. Treat every note as text, even after whitespace.
    lines.push([row.id, row.site, row.units, "'" + row.note].map(cell).join(','));
  }
  return lines.join('\r\n') + '\r\n';
}
