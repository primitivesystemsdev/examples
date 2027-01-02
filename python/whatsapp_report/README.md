# Save an invoice check before a WhatsApp webhook times out

Using the WhatsApp Cloud API directly? [Try the async PyWa example](PYWA.md).

A shop has 100 open invoices. What’s the fewest that can add up to a
payment? The bookkeeper sends `match a7` to an existing Twilio WhatsApp
bot. The app already has the approved invoice amounts. Only the code goes in
the message.

Suppose your [Twilio webhook](https://www.twilio.com/docs/usage/webhooks/webhook-settings)
has a one-second read timeout. [The Flask view](webhook.py) verifies the
request, checks access, saves the job and returns empty TwiML. The worker can
run after Flask stops. A new `status a7` message asks for the answer. The
worker never needs a phone number, a signing key or permission to send anything.

## Try it without WhatsApp

Use Python 3.11+ with SQLite, uv and Bash or Zsh. Start in `python/` in this
checkout. The first uv command may download packages. [The demo](demo.py)
signs synthetic forms and prints the TwiML returned by Flask's test client.
It opens no port and sends no messages. Stop on any error.

Already tried to save? Set `db` to the original absolute path and skip to
[check the request](#check-the-request).

For a new trial, review the synthetic payment of 250,000 cents against
99 invoices of 2,500 cents and one of 5,000. If you approve the calculation,
create a private queue and save the request once. Keep the printed path.

```sh
folder=$(mktemp -d "$HOME/whatsapp-report.XXXXXXXX") &&
db="$folder/jobs.sqlite" &&
python3 -EBS -m first_worker.app_jobs init "$db" &&
printf '%s\n' "$db" &&
uv run --no-project --with flask==3.1.3 --with twilio==9.14.1 \
  python -B -m whatsapp_report.demo "$db" match
```

Expect `<Response />`. This acknowledges the webhook without sending a chat
reply. If the HTTP response goes missing, read the receipt first.

## Check the request

In a fresh shell, return to `python/` and set `db` to the saved path.
This command only reads.

```sh
uv run --no-project --with flask==3.1.3 --with twilio==9.14.1 \
  python -B -m whatsapp_report.demo "$db" status
```

On a missing receipt or error, stop and check the original queue, approval,
inputs and code. For a pending check with no active worker, run one pickup in
this dedicated queue. It takes the oldest pending job for the calculation.

```sh
python3 -EBS -m first_worker.app_jobs work "$db" &&
uv run --no-project --with flask==3.1.3 --with twilio==9.14.1 \
  python -B -m whatsapp_report.demo "$db" status
```

Expect `The smallest match uses 99 invoices.` The larger invoice plus 98
smaller ones covers the payment. No 98 invoices reach it. This counts a
possible match and never settles a payment.

## Connect an existing Flask bot

Use a dedicated inbound POST route on one business number. Keep your app's
opt-out handling. The view accepts text commands and one configured
[Twilio shared key](https://www.twilio.com/docs/usage/webhooks/webhook-shared-keys)
with HMAC-SHA256. It checks the [signature on the full form](https://www.twilio.com/docs/usage/webhooks/webhooks-security)
against the exact public HTTPS URL, without a query or fragment. Supply the
key from your secret store. Keep the demo client out of the deployed app.

```python
from whatsapp_report.webhook import reports

app.post("/whatsapp")(reports(
    queue_path, public_url="https://bot.example.com/whatsapp",
    account=account_sid, recipient=business_address,
    key_id=shared_key_id, signing_key=shared_key_secret, authorize=authorize,
))
```

- Use the business address in [WhatsApp format](https://www.twilio.com/docs/whatsapp/api)
  and replace the URL with yours. Keep the queue on persistent local disk
  shared by Flask and one worker. Initialize it once.
- Implement `authorize(sender, action, code, revision)` in your app. Check
  the sender's current account binding, permission for `match` or `status`
  and the approved calculation revision every time. A signed phone number
  alone grants no permission. Return `None` to deny,
  or `whatsapp_report.webhook.Report(owner_id, report_id, payment_cents, invoice_cents)`
  with a positive integer or UUID owner, positive internal report ID and a
  tuple of 1–100 amounts. Every amount must be 1–250,000 cents.
- Bind the code to one immutable snapshot. Never reassign it. A redelivery
  repeats the [message ID](https://www.twilio.com/docs/messaging/guides/webhook-request)
  while a person typing again gets a new one. Both use the same owner and
  report ID. Changed data or calculation returns 409. A storage error
  returns 503. Check the receipt before retrying. SQLite waits up to 50 ms
  for a lock. Slow storage or an authorization lookup can still miss the deadline.
- The queue stores internal IDs, amounts, calculation version and result.
  Restrict access, rate-limit requests and set a retention period. Revoking
  access blocks later lookups.
  Already approved work can still finish. A live `status` reply can cost money
  and a repeated request can produce another reply. The customer starts
  a fresh [WhatsApp service window](https://www.twilio.com/docs/whatsapp/key-concepts)
  by asking again, even if the check took longer than a day.

Run the [offline checks](test_webhook.py) from `python/` to try redelivery,
a changed batch, access revocation and a locked queue.

```sh
uv run --no-project --with flask==3.1.3 --with twilio==9.14.1 \
  python -B -m unittest -v whatsapp_report.test_webhook
```
