import { createReader } from './read-csv.mjs';

const controls = new WeakMap();

// Call with the signed-in owner's ready GET receipt. Dispose before changing
// session, request or view. A receipt alone cannot identify the current owner.
export function mountDownload(host, receipt, fetchImpl = globalThis.fetch) {
  controls.get(host)?.();
  if (receipt?.state !== 'ready') return () => {};

  const { id, parts } = receipt;
  const doc = host.ownerDocument;
  const view = doc.defaultView;
  const controller = new AbortController();
  const { signal } = controller;
  let reader = createReader(id, path => fetchImpl(path, {
    method: 'GET', mode: 'same-origin', credentials: 'same-origin',
    cache: 'no-store', redirect: 'manual', signal,
  }), receipt);

  const button = doc.createElement('button');
  button.type = 'button';
  button.textContent = 'Download CSV';
  const link = doc.createElement('a');
  link.download = 'readings.csv';
  link.textContent = 'Save CSV';
  link.hidden = true;
  const status = doc.createElement('p');
  status.setAttribute('role', 'status');
  host.append(button, link, status);

  let url;
  let timer;

  function release() {
    if (!url) return;
    view.clearTimeout(timer);
    link.hidden = true;
    link.onclick = null;
    link.removeAttribute('href');
    view.URL.revokeObjectURL(url);
    url = undefined;
  }

  function expire() {
    const moveFocus = doc.activeElement === link;
    release();
    button.hidden = false;
    button.disabled = false;
    button.textContent = 'Download CSV';
    if (moveFocus) button.focus();
    status.textContent = 'Save link expired. Download again to check access.';
  }

  button.onclick = async () => {
    if (signal.aborted || button.disabled) return;
    button.disabled = true;
    status.textContent = 'Checking the saved CSV…';
    try {
      const file = await reader.read();
      if (signal.aborted) return;
      url = view.URL.createObjectURL(file);
      link.href = url;
      const moveFocus = doc.activeElement === button;
      link.hidden = false;
      button.hidden = true;
      if (moveFocus) link.focus();
      status.textContent = 'Verified. Choose Save CSV within one minute.';
      // Timers can be throttled while the tab is in the background.
      const deadline = Date.now() + 60_000;
      link.onclick = event => {
        if (Date.now() >= deadline) {
          event.preventDefault();
          expire();
        }
      };
      timer = view.setTimeout(expire, 60_000);
    } catch (error) {
      if (signal.aborted) return;
      release();
      if (error?.code === 'interrupted') {
        status.textContent = `Interrupted. Verified ${reader.progress} of ${parts} parts.`;
        button.textContent = 'Resume download';
        button.disabled = false;
      } else {
        status.textContent = 'Download unavailable. Check access and reopen the report.';
      }
    }
  };

  function dispose() {
    if (signal.aborted) return;
    controls.delete(host);
    controller.abort();
    reader = null;
    release();
    button.onclick = null;
    button.remove();
    link.remove();
    status.remove();
  }

  controls.set(host, dispose);
  return dispose;
}
