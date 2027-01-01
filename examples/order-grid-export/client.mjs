function path(id) {
  if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(id)) {
    throw new Error('Use the saved export ID.');
  }
  return '/api/order-exports/' + encodeURIComponent(id);
}

// The caller supplies a same-origin Fetch wrapper with session and CSRF checks.
export async function putExport(id, query, send) {
  const url = path(id);
  const reply = await send(url, {
    method: 'PUT', redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(query),
  });
  if (reply.status !== 202 || reply.headers.get('Location') !== url) {
    throw new Error(`Export unconfirmed (HTTP ${reply.status}). Check the original request.`);
  }
  return url;
}

// Works after a reload, without a grid or access to the current page.
export async function checkExport(id, send) {
  const url = path(id);
  const reply = await send(url, { method: 'GET', redirect: 'error', cache: 'no-store' });
  if (reply.status === 202 && reply.headers.get('Location') === url) return { status: 'pending' };
  if (reply.status !== 200 || reply.headers.get('Content-Type') !== 'text/csv; charset=utf-8') {
    throw new Error(`Export unavailable (HTTP ${reply.status}). Check the account, ID and queue.`);
  }
  return { status: 'succeeded', csv: await reply.text() };
}
