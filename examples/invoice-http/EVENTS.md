# Show when a background job is ready

Your API returned 202. The customer can close the tab. A worker finishes the report in a separate process. When they return, one authenticated GET on the original report URL is enough.

**Is the first reply missing?** [Check the original request](README.md#confirm-a-lost-post-reply) before watching it. A pending status alone can’t tell you which amounts the server saved. Don’t submit again to see what happened.

| What does the customer need? | Where to start |
| --- | --- |
| Come back later | Keep the [original GET](README.md#try-it-with-curl). |
| Leave a tab open and see when the report is ready | Try the short responses below with the browser’s built-in EventSource. |
| See a series of updates over one open connection | [Stream a forecast with FastAPI](../../python/forecast_events/README.md). |

You don’t need a WebSocket to show a single change from pending to ready. If the page already polls the GET and that works for you, keep it.

## Try the whole handoff

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x, macOS or Linux, and a short private temporary path. Review the [HTTP test](events.test.mjs) and [page test](watch.test.mjs). In the root of the examples checkout, run this without an install.

```sh
node --test examples/invoice-http/events.test.mjs examples/invoice-http/watch.test.mjs
```

The HTTP test creates a new SQLite queue and a private UNIX socket. It submits 50, 75 and 125 cents, reads two pending replies, drops the session and checks that access stops. After restoring access it runs the selected job and reads `ready`. The original GET then returns three entries totaling 250 cents. The page test uses a real BroadcastChannel and simulates reconnects, late replies, hidden tabs and the Back button. It doesn’t launch a browser.

To see one client reconnect to the HTTP route, [run the local EventSource check](../watch-invoice/SKILL.md#try-one-open-tab). A separate process finishes the job between requests. The check uses Node’s experimental EventSource and simulates the page.

## Add a status route to Node

Use this for a Node server and worker on one private, persistent disk. Use the checkout setup in [Try it with curl](README.md#try-it-with-curl) and copy [events.mjs](events.mjs) beside [server.mjs](server.mjs) and the generated `invoice-worker/` folder. In an existing app, review the generated files against your app’s version first. Keep the original queue and worker together.

In an existing server, import the adapter at module scope and call it from your authenticated request handler in place of `handleInvoice`. Pass a stable owner ID from the current server session. Look it up again on **every** request, including a reconnect. Keep your own POST approval, request limits and CSRF checks in front of the handler.

```js
import { handleInvoiceWithEvents } from "./events.mjs";

// After checking the current session, with the request body still unread
export function onAuthorizedInvoice(req, res, session) {
  return handleInvoiceWithEvents(req, res, session.user.id);
}
```

The adapter passes the existing invoice routes through. The new route handles only `GET /invoices/<id>/events`. For a confirmed ID such as `november`, each request reads the original status once. No job starts. The response contains only a retry hint and a state.

```text
retry: 5000
data: pending
```

The response ends after a blank line. While pending, the browser [reconnects](https://html.spec.whatwg.org/multipage/server-sent-events.html#the-eventsource-interface) after roughly five seconds. This is polling. A hundred pending tabs can mean about twenty reads a second. Closing a tab stops future checks. It leaves the job in the queue.

## Connect an open tab

Serve [watch.mjs](watch.mjs) as a browser module on the same origin. The page needs same-origin session cookies. Use the existing GET with your own client if the API needs a custom authorization header.

```html
<p id="status" role="status"></p>
<script type="module">
  import { watchInvoice } from "./watch.mjs";

  const status = document.querySelector("#status");
  const messages = {
    checking: "Checking the report…",
    pending: "Your report is queued.",
    ready: "Your report is ready. Open it from your account.",
    unknown: "Check your account and the original report."
  };
  // Use the ID your own app has already confirmed for the signed-in customer.
  const stop = watchInvoice("november", state => {
    status.textContent = messages[state] ?? "";
  });
  // Connect stop() to your app’s sign-out, account change and teardown hooks.
</script>
```

With two arguments, a new watch replaces the previous one. It closes on `ready`, clears the old state on page hide and checks again on restore. Call `stop()` before leaving the view or changing accounts. If another tab can change the signed-in account, use the guarded example below, even for one row. Two accounts can both have an invoice called `november`.

### Show two invoices on the same page

Use one guard for the account and a different status element for each invoice.
Open the guard **before** asking the server for the current account’s confirmed
IDs. Reusing an element cancels just that row, including a pending result read.

```html
<p>November <span data-invoice="november" role="status"></span></p>
<p>December <span data-invoice="december" role="status"></span></p>
```

Save this module beside `watch.mjs`. Call `showInvoices(confirmIds)` from your
app. Supply a function that takes an AbortSignal and returns the signed-in
account’s confirmed IDs from your server, or an empty array if signed out.

```js
import { guardSession, tellTabs, watchInvoice } from "./watch.mjs";

let view;
export async function showInvoices(confirmIds) {
  view?.stop();
  const current = guardSession();
  view = current;
  if (current.signal.aborted) return;
  const ids = await confirmIds(current.signal);
  if (current.signal.aborted) return;
  for (const row of document.querySelectorAll("[data-invoice]")) {
    const id = row.dataset.invoice;
    if (!ids.includes(id)) continue;
    watchInvoice(id, async (state, signal) => {
      row.textContent = state ?? "";
      if (state !== "ready") return;
      try {
        const url = new URL(`/invoices/${id}`, location.origin);
        const response = await fetch(url, { signal, cache: "no-store", redirect: "error" });
        if (response.status !== 200) throw new Error();
        const { status, result } = await response.json();
        if (status !== "succeeded" || !Number.isSafeInteger(result?.total)) throw new Error();
        if (!signal.aborted) row.textContent = `${result.total} cents`;
      } catch {
        if (!signal.aborted) row.textContent = "Check the original report.";
      }
    }, row, current.signal);
  }
}

export function clearInvoices() {
  view?.stop();
}

export async function changeAccount(change) {
  clearInvoices();
  try { await change(); } finally { tellTabs(); }
}
```

- Use `changeAccount` around your existing sign-out or account switch. If it
  redirects, call `tellTabs()` on the destination page too. On unmount,
  call `clearInvoices()` without notifying other tabs.
- The guard clears rows on page hide, when the tab becomes hidden or when it
  hears another tab. Call `showInvoices` again when visible, including after
  Back. Wait for any account switch to finish first. Handle failed confirmation
  in the app and leave the rows blank. Never reuse a cached list of IDs.
- BroadcastChannel sends only a reset. Delivery can be delayed and is limited
  to the same origin and storage partition. A session expiry or sign-out on
  another device sends nothing. Connect the same cleanup to your app’s session
  changes and check access on **every** GET. Without BroadcastChannel, the
  guarded view stays off. Offer the original authenticated GET.

Each pending row opens an EventSource. On a long list, watch just the selected report.

A 401 or 503 from the status route ends the watch with `unknown`. A network interruption can trigger a reconnect. Neither tells you whether the worker finished. Check the original GET as the same owner. Only that request returns the result. Don’t put amounts or report contents into the event stream.
