# How can FastAPI stream a report that finishes while the tab is closed?

## Polling, SSE or WebSockets for job progress?

A shop approves a forecast for 300 units. The buyer closes the tab while a worker simulates 100,000 months of sales. When they reopen the order, the report should still be there. Save the result independently of the browser. Then choose how the buyer checks it.

| What the page needs | Start here | What happens after the tab closes |
| --- | --- | --- |
| One report or a client using a bearer header | [Poll the status URL after HTTP 202](../README.md#how-do-i-poll-after-fastapi-returns-202). Follow `Retry-After` and set a deadline. | GET the same saved URL when the order reopens. |
| An open dashboard that should update as soon as the next check sees a change | [Server-sent events](#mount-the-read-only-route) over the app’s signed-in session. Each open stream reads SQLite every five seconds. | A new `EventSource` reads the latest saved state. The browser can also reconnect an interrupted stream. |
| Buyers already using a two-way connection to compare orders | [Ask over a WebSocket](#compare-orders-over-a-websocket). Send another revision to change orders. The app sends one reply per check. | Open a fresh connection and send the selected revision again. |

Use one of these in your app. GET can refresh a run. The two live connections only read what the worker or a trusted updater has saved. If you only need to check one report, start with GET.

## Try it offline

From the repository root, use a separate Python 3.11+ environment with SQLite. Only installation needs a network connection.

```sh
cd python
python -m pip install --only-binary=:all: fastapi==0.168.4 sse-starlette==4.0.1 httpx2==2.18.2
python -m unittest -v forecast_events.test_events forecast_events.test_socket_status
```

[The test](test_events.py) approves one synthetic forecast over FastAPI, reads `pending` and closes the client. A separate Python process runs the [local worker](../first_worker/local.py). A new app instance returns 49,415 months with a stockout. No browser, service key or hosted job is involved.

[The comparison test](test_socket_status.py) approves one forecast, reads it three ways and closes the clients. It repeats all three reads after the worker finishes and checks that the one original job is still the only job. The WebSocket tests also switch orders, transfer ownership and sign out mid-connection.

## Mount the read-only route

Keep [events.py](events.py) in a `forecast_events/` folder beside [forecast_routes.py](../forecast_routes.py). Pass the same SQLite path and reader to both routers. The reader must check the signed-in session and return the shop's owner ID. Keep approval and CSRF checks on the existing POST.

**What if the buyer signs out in another tab?** Pass an async `recheck` to look up the original session again. Replace `session` and `sessions.active_owner_id` with your app’s cookie name and nonblocking server-side lookup. Use the same store as `current_owner`.

Return the shop’s owner ID (a plain `int` with `0 < id < 2**63`) or `None` for a missing, expired or revoked session. Release the store connection on each call.

```python
from fastapi import Request
from forecast_events.events import forecast_events


async def recheck_owner(request: Request) -> int | None:
    token = request.cookies.get("session")
    if not token:
        return None
    return await sessions.active_owner_id(token)


app.include_router(
    forecast_events(database, reader=current_owner, recheck=recheck_owner)
)
```

The route checks for the same owner before opening the stream and before each forecast event. Unchanged polls skip the lookup. The check fails on a different owner, `None`, an exception or a timeout. A failed check before opening returns 403. A failed check on an open stream ends the response without sending that event.

In [the sign-out test](test_events.py), the worker saves a result and the app revokes the session before the next read. Only `pending` reaches the stream.

If you omit `recheck`, the reader checks the session only when the connection opens. Each SQLite read still checks ownership of the revision.

The stream uses [function scope](https://fastapi.tiangolo.com/tutorial/dependencies/dependencies-with-yield/) to close a reader that uses `yield` before sending events. If your reader gets a database session from another dependency, set `session=Depends(get_db, scope="function")` there too. An open SQLite read transaction can block the worker from saving the result.

The worker must save the final state in `forecasts`. For the synthetic shop, run `local.work(database, revision)` and then `local.status(database, revision)` in the worker. If the worker exits between those calls, repeat both with the same revision. The first skips a saved answer and the second publishes it to the stream.

For a hosted run, have one trusted updater call [`refresh`](../forecasts.py) separately. Viewers only read committed state. They never fetch a run or replay an approval.

## Watch one saved revision

Use an existing same-origin session cookie. Native [EventSource](https://html.spec.whatwg.org/multipage/server-sent-events.html) can't add the demo's Authorization header. Keep credentials out of URLs. This snippet assumes your app is mounted at the origin root.

```html
<output id="forecast"></output>
<script>
  const output = document.getElementById("forecast")
  let active
  let selected

  function pauseForecast() {
    active?.close()
    active = undefined
    output.textContent = ""
  }

  function watch(revision) {
    pauseForecast()
    selected = revision
    if (!selected) return
    output.textContent = "Checking forecast…"
    const stream = new EventSource("/forecasts/" + encodeURIComponent(revision) + "/events")
    active = stream
    stream.onopen = () => {
      if (active === stream) output.textContent = "Waiting for the report…"
    }
    stream.onmessage = ({ data }) => {
      if (active !== stream) return
      const { state, result } = JSON.parse(data)
      if (state !== "pending") {
        stream.close()
        active = undefined
      }
      output.textContent = state === "succeeded"
        ? result.stockouts + " stockouts in " + result.trials + " months"
        : state
    }
    stream.onerror = () => {
      if (active !== stream) return
      const closed = stream.readyState === EventSource.CLOSED
      if (closed) watch(null)
      output.textContent = closed
        ? "Stream closed. Check the saved forecast."
        : "Reconnecting…"
    }
  }

  window.addEventListener("pagehide", pauseForecast)
  window.addEventListener("pageshow", ({ persisted }) => {
    if (persisted && selected && !active) watch(selected)
  })
</script>
```

Call `watch(revision)` after a 202 or when reopening an approved order.
If approval was interrupted, check the original status before deciding
whether to retry.

Call `watch(null)` **before switching accounts**, on sign-out and when the
order view unmounts. It closes the stream and clears the selection and
display. The [route](events.py) only sees the cookie that opened the stream.
On sign-out, revoke that session on the server so the next recheck can
see the change. Replacing or deleting the browser cookie alone won’t do
that. If sign-out can happen in another tab, notify this view too.

The Back button can restore a page after `pagehide` closed its connection.
On a [restored page](https://html.spec.whatwg.org/multipage/nav-history-apis.html#dom-pagetransitionevent-persisted),
the sample opens a fresh GET for the selected order. It reads the latest
saved state even if the worker finished while you were away.

A stock edit or transfer invalidates the old revision. The stream samples
up to 12 times before closing. The browser reconnects with `Last-Event-ID`
and skips unchanged state. A matching terminal ID returns 204 to stop
retries. A fresh tab has no cursor and gets the latest state.

A cursor from another revision returns 409. Check the original order and saved status before reopening the stream without a cursor. Never POST to reconnect.

## Compare orders over a WebSocket

A buyer opens two approved orders with 300 and 120 units. The buyer can check either order over one connection. There’s no background subscription. If the page already has an authenticated socket, reuse its message handling and the owner check in [socket_status.py](socket_status.py). The standalone route shows the whole exchange.

```python
from forecast_events.socket_status import forecast_socket

app.include_router(
    forecast_socket(database, origin="https://shop.example", session=lookup_owner)
)
```

Pass your own browser origin and an async `lookup_owner(socket)`. Look up the current session in your server’s store each time, using the session cookie from the handshake. Return a positive integer owner ID or `None`. A signed-out or changed account must lose access even when the socket is still open. Keep approval in the existing POST handler.

1. Open `wss://shop.example/forecasts/socket` from the signed-in page. Send the saved 32-character revision as one text message. Leave the owner and credentials out of the URL and messages.
2. Match each JSON reply to its `revision` before rendering `state`, `stock` or a saved `result`. A reply for the last selected order can arrive after the buyer switches orders.
3. To compare the other order, send its revision on the same socket. When the buyer signs out, close the socket, discard old replies and clear the view.

The route checks the session and order ownership again for each read. It releases the SQLite connection before sending a reply. It closes after 30 replies or 60 seconds of inactivity. Configure a small message limit and connection limits on your server. Keep the database on the same persistent disk as the worker.

A refused [handshake](https://www.starlette.dev/websockets/#send-denial-response) can look like a connection failure in a browser. After connection, code `1008` means the read was refused, and `1011` means it could not be completed. Stop and check the signed-in order. Never submit another forecast to recover a lost connection.
