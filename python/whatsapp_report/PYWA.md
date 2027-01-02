# Let a PyWa bot save an invoice check

A shop’s bookkeeper sends `match a7`. Can 99 of the 100 open invoices
account for the payment? The [async handler](pywa_demo.py) checks access
and awaits a SQLite save. The bot can exit. A separate [worker](pywa_job.py)
can calculate the smallest match later.

**Recovery starts when SQLite commits.** PyWa’s [Starlette and FastAPI
routes](https://github.com/david-lev/pywa/blob/84293017d0c2d80407127123cfe760d1036817be/pywa/_helpers.py#L1479-L1598)
can send HTTP 200 before your handler starts. Even when you await the
[dispatcher](https://github.com/david-lev/pywa/blob/84293017d0c2d80407127123cfe760d1036817be/pywa_async/server.py#L78-L139)
directly, a callback can raise and you can still get 200. Don’t count on
Meta to retry. If losing an event before the save is unacceptable, you need
durable intake before acknowledging it.

## Try one local delivery

Start in `python/` with Python 3.11+, SQLite and an environment with
[PyWa at 8429301](https://github.com/david-lev/pywa/tree/84293017d0c2d80407127123cfe760d1036817be)
and its dependencies already installed. The fixture passes synthetic bytes
directly to PyWa. It opens no port, needs no credentials and sends nothing.
Keep signature validation enabled on real routes. Never pass unverified
HTTP input to the demo.

Already tried a save? Set `db` to the original absolute path and go straight
to [check the receipt](#check-the-receipt).

For a new trial, review the [calculation](../first_worker/app_jobs/calculation.py)
and payment of 250,000 cents against 99 invoices of 2,500 and one of 5,000.
If approved, use Bash or Zsh. Keep the printed path. Stop on errors.

```sh
folder=$(mktemp -d "$HOME/pywa-invoice.XXXXXXXX") &&
db="$folder/jobs.sqlite" &&
python3 -EBS -m first_worker.app_jobs init "$db" &&
printf '%s\n' "$db" &&
python -B -m whatsapp_report.pywa_demo "$db"
```

Expect `pending` after the handler saves. The fixture binds a private chat
on one business account and number to owner 7. Your app must check current
permission for the sender, action, code and approved revision on every
delivery. Never reassign a code. Only amounts enter the calculation.

## Check the receipt

After a lost reply, let writes settle. From `python/` check the original
queue without submitting anything. The command checks owner 7, report
`payment-42`, the exact batch and the calculation revision.

```sh
python3 -EBS -m whatsapp_report.pywa_job status "$db"
```

On a missing or mismatched receipt or any error, stop and investigate.
Don’t recreate the queue or send `match` to find out. If the answer is
already there, you’re done. Only for `pending` with approval and no active
worker, run this in a new process on the same machine.

```sh
python3 -EBS -m whatsapp_report.pywa_job finish "$db" &&
python3 -EBS -m whatsapp_report.pywa_job status "$db"
```

Expect `The smallest match uses 99 invoices.` The larger invoice plus 98
smaller ones reach the payment. No 98 can. Nothing settles a payment.

The [offline tests](test_pywa.py) dispatch the same event to fresh clients,
check `status a7` locally, revoke access and lose a reply after commit.
They also show how a failed save can leave no receipt despite a 200.

```sh
python -B -m unittest -v whatsapp_report.test_pywa
```
