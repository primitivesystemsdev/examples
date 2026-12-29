// Watch one accepted invoice from an open page.
//
//   const stop = watchInvoice(id, (state) => render(state));
//
// Pass an ID the server has already confirmed for this account.
// state is "checking", "pending", "ready", "unknown" or null. Clear the display on null.
// On "ready", GET /invoices/<id> with the same account. That GET checks access again.
// "unknown" is final until you call watchInvoice again or the browser restores the page.
//
// Call stop() on sign-out, account change, navigation inside the app and unmount.
// This page can't see an account change in another tab. Tell every tab, for example
// with BroadcastChannel, and call stop() in each. Two accounts can use the same ID.

let stopActive;

export function watchInvoice(id, show) {
  stopActive?.();
  if (typeof id !== "string" || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(id)) {
    throw new TypeError("Expected a confirmed invoice ID.");
  }
  if (typeof show !== "function") throw new TypeError("Expected a status callback.");
  let source;

  function close() {
    source?.close();
    source = null;
  }

  function check() {
    close();
    if (stopActive !== stop) return;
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
      show(data === "ready" ? "ready" : "unknown");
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
    if (persisted && stopActive === stop) check();
  }

  function stop() {
    // An old stop() must not touch a newer watcher.
    if (stopActive !== stop) return;
    stopActive = null;
    removeEventListener("pagehide", hide);
    removeEventListener("pageshow", restore);
    hide();
  }

  stopActive = stop;
  addEventListener("pagehide", hide);
  addEventListener("pageshow", restore);
  check();
  return stop;
}
