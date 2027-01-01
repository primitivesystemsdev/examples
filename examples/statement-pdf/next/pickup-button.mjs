// Call in the browser on a signed-in account page with a saved revision.
//   const dispose = mountPickup(host, { account, revision, basePath: "/portal" });
// Call dispose() before logout, changing account or revision, or removing the view.
// Access is checked on GET. A file already delivered to the browser is local.
import { getStatement } from "./status.mjs";

const mounted = new WeakMap();

export function mountPickup(host, { account, revision, basePath, fetchImpl }) {
  mounted.get(host)?.();
  const doc = host.ownerDocument;
  const view = doc.defaultView;
  let life = new AbortController();
  const check = doc.createElement("button");
  check.type = "button";
  check.textContent = "Check statement";
  const status = doc.createElement("p");
  status.setAttribute("role", "status");
  const save = doc.createElement("a");
  save.textContent = "Save PDF";
  save.hidden = true;
  host.append(check, status, save);

  let timer;
  function clearLink() {
    if (save.hidden) return;
    view.clearTimeout(timer);
    view.URL.revokeObjectURL(save.href);
    save.hidden = true;
    save.onclick = null;
    save.removeAttribute("href");
    save.removeAttribute("download");
  }

  function expire() {
    const restoreFocus = doc.activeElement === save;
    clearLink();
    status.textContent = "Save link expired. Check this statement again.";
    if (restoreFocus) check.focus();
  }

  // Back/Forward can restore this same mounted control. Drop the file and
  // interrupt the old check without requesting a replacement.
  function onHistory(event) {
    if (!event.persisted) return;
    life.abort();
    life = new AbortController();
    clearLink();
    check.removeAttribute("aria-disabled");
    if (status.textContent) status.textContent = "Check this statement again.";
  }
  view.addEventListener("pagehide", onHistory);
  view.addEventListener("pageshow", onHistory);

  check.onclick = async event => {
    // Keep keyboard focus on the button while the GET is in flight.
    const current = life.signal;
    if (current.aborted || check.hasAttribute("aria-disabled") || event.detail > 1) return;
    check.setAttribute("aria-disabled", "true");
    clearLink();
    status.textContent = "Checking this statement…";
    try {
      const signal = AbortSignal.any([current, AbortSignal.timeout(30_000)]);
      const result = await getStatement({ account, revision, basePath, fetchImpl, signal });
      if (current.aborted) return;
      status.textContent = result.message;
      if (result.state !== "ready") return;

      save.download = result.filename;
      save.href = view.URL.createObjectURL(result.blob);
      save.hidden = false;
      const deadline = Date.now() + 60_000;
      save.onclick = click => {
        const expired = Date.now() >= deadline;
        if (expired || click.detail > 1) click.preventDefault();
        if (expired) expire();
      };
      timer = view.setTimeout(expire, 60_000);
      status.textContent += " Choose Save PDF within one minute.";
    } catch {
      if (current.aborted) return;
      clearLink();
      status.textContent = "Could not offer a download. Check this same statement again.";
    } finally {
      if (!current.aborted) check.removeAttribute("aria-disabled");
    }
  };

  function dispose() {
    if (life.signal.aborted) return;
    mounted.delete(host);
    view.removeEventListener("pagehide", onHistory);
    view.removeEventListener("pageshow", onHistory);
    life.abort();
    clearLink();
    check.onclick = null;
    for (const element of [check, status, save]) element.remove();
  }
  mounted.set(host, dispose);
  return dispose;
}
