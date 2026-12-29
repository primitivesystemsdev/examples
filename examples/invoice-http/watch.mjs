// Watch an accepted invoice. Pass a stable status element as the third argument for independent rows.
//
//   const stop = watchInvoice(id, (state) => render(state));
//
// Pass an ID the server has already confirmed for this account.
// state is "checking", "pending", "ready", "unknown" or null. Clear the display on null.
// On "ready", GET /invoices/<id> with the same account. That GET checks access again.
// "unknown" is final until you call watchInvoice again or the browser restores the page.
//
// On "ready" the second callback argument is an AbortSignal for the result GET.
// Check it after awaits. Stop the row on unmount. For account changes, pass a
// guardSession().signal as the fourth argument and follow EVENTS.md.

const single = {};
const active = new WeakMap();

export function watchInvoice(id, show, row = single, session) {
  // A late confirmation from an old account must not replace a newer row.
  if (session?.aborted) return () => {};
  if (!row || typeof row !== "object") throw new TypeError("Expected a status element or row object.");
  active.get(row)?.();
  if (typeof id !== "string" || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(id)) {
    throw new TypeError("Expected a confirmed invoice ID.");
  }
  if (typeof show !== "function") throw new TypeError("Expected a status callback.");
  let source, result;

  function close() {
    source?.close();
    source = null;
    result?.abort();
    result = null;
  }

  function check() {
    close();
    if (active.get(row) !== stop) return;
    let current;
    try {
      // An HTML base tag can point at another origin.
      const url = new URL(`/invoices/${id}/events`, location.origin);
      current = new EventSource(url.href);
    } catch {
      show("unknown");
      return;
    }
    source = current;
    current.onmessage = ({ data }) => {
      if (source !== current) return;
      if (data === "pending") return show("pending");
      close();
      if (data !== "ready") return show("unknown");
      result = new AbortController();
      show("ready", result.signal);
    };
    current.onerror = () => {
      // Every reply ends, so an error while reconnecting is normal. CLOSED is final.
      if (source !== current || current.readyState !== EventSource.CLOSED) return;
      close();
      show("unknown");
    };
    show("checking");
  }

  function hide() {
    close();
    show(null);
  }

  // The first pageshow can follow mounting. Only a page restored from memory needs a new check.
  function restore({ persisted }) {
    if (persisted && active.get(row) === stop) check();
  }

  function stop() {
    // An old stop() must not touch a newer watcher.
    if (active.get(row) !== stop) return;
    active.delete(row);
    session?.removeEventListener("abort", stop);
    removeEventListener("pagehide", hide);
    removeEventListener("pageshow", restore);
    hide();
  }

  active.set(row, stop);
  if (session) {
    session.addEventListener("abort", stop);
  } else {
    addEventListener("pagehide", hide);
    addEventListener("pageshow", restore);
  }
  check();
  return stop;
}

function openChannel() {
  try {
    return new BroadcastChannel("invoice-session-changed");
  } catch {
    return null;
  }
}

// Open before checking the account. A hidden page can miss changes, so a
// guarded watch never restarts until the app confirms the account again.
export function guardSession() {
  const controller = new AbortController();
  const { signal } = controller;
  const channel = openChannel();
  function stop() {
    if (signal.aborted) return;
    channel?.close();
    controller.abort();
  }
  if (!channel || document.hidden) {
    stop();
  } else {
    channel.onmessage = stop;
    addEventListener("pagehide", stop, { signal });
    document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); }, { signal });
  }
  return { signal, stop };
}

// Notify peers after the server changes the session. No account or invoice data.
export function tellTabs() {
  const channel = openChannel();
  if (!channel) return false;
  try {
    channel.postMessage(null);
    return true;
  } finally {
    channel.close();
  }
}
