// DataTables 2.3.5 and Select 3.1.3. Supply DataTable.render.text() for notes.
export function tableOptions(ajax, textRenderer) {
  return {
    ajax: { ...ajax, type: 'POST', submitAs: 'json', contentType: 'application/json' },
    serverSide: true,
    rowId: 'id',
    select: { style: 'multi' },
    pageLength: 10,
    lengthChange: false,
    orderMulti: false,
    order: [[2, 'desc']],
    columns: ['id', 'site', 'units', 'note'].map((name, i) => ({
      name, data: name, searchable: i === 1, orderable: i === 2,
      orderSequence: ['asc', 'desc'],
      ...(i === 3 ? { render: textRenderer } : {}),
    })),
  };
}

// Call synchronously on click. A search box can have a debounced change
// waiting, so export the last completed draw, never the live input element.
export function capture(dt) {
  const params = dt.ajax.params();
  const response = dt.ajax.json();
  const selection = dt.select.cumulative();
  if (!params || !response || response.error || response.draw !== params.draw || !response.version) {
    throw new Error('Wait for the current page to load.');
  }
  if (selection?.mode !== 'additive' || !selection.rows.length || selection.rows.length > 2000) {
    throw new Error('Select between 1 and 2,000 individual rows.');
  }
  // Select can mutate its internal array while the app reserves the request ID.
  return structuredClone({ version: response.version, params, selection });
}
