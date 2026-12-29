---
name: watch-invoice
description: Add live status to a Node.js invoice job after HTTP 202. Rehearse a real EventSource reconnect, a completed report and sign-out using the First Worker examples checkout.
---

# Show when an invoice is ready

**Already submitted?** Use the original authenticated GET for a confirmed
request. If the POST reply went missing, [confirm the save](../invoice-http/README.md#confirm-a-lost-post-reply)
with the same owner, ID and amounts first. Stop on a conflict or unknown
save. Never use this demo to recover a queue.

## Try one open tab

Use a reviewed copy of the Primitive Systems examples on macOS or Linux
with Node 24.24+ on 24.x or 26.15.1+ on 26.x. Review [the check](check.mjs),
[generator](../first-worker.mjs), [server](../invoice-http/server.mjs),
[events](../invoice-http/events.mjs) and [watcher](../invoice-http/watch.mjs).
The command uses a fresh temporary SQLite queue, a
loopback listener and a separate worker. Run from the checkout root.

```sh
node --no-use-env-proxy --experimental-eventsource examples/watch-invoice/check.mjs
```

Expect an experimental EventSource warning. The sample POST returns 202.
One watcher sees `pending`, reconnects after about five seconds and closes
on `ready`. The original GET returns a count of 3 and a total of 250 cents.
A new watch after sign-out must close with `unknown`. Require exit zero.
Report the first failed step if it stops. This uses Node’s EventSource and
a simulated page lifecycle. It doesn’t exercise browser cookies or a proxy.

## Apply it to the app

1. Keep the original GET for returning users. For an open tab on the same
   origin with session cookies, follow [the Node handler and page example](../invoice-http/EVENTS.md#add-a-status-route-to-node).
   The app and worker must share a persistent private disk. Keep the
   queue, worker, approval and CSRF checks. Resolve the owner
   from the current server session on every request. Keep amounts out of events.
2. Start `watchInvoice` only for a confirmed ID. Let the worker run without
   the page. Each pending reply ends and prompts another GET. On `ready`,
   fetch the original report as the same owner. On `unknown`, check access
   and the original GET. Never resubmit to refresh the display.
3. Call `stop()` in every tab before switching accounts, signing out or
   unmounting. With permission, test in the app with synthetic data. Check
   that sign-out clears old status and that another owner using the same
   ID can’t see the first report. Report which checks actually ran.
