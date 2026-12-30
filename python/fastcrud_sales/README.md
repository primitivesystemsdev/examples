# Close a day of FastCRUD orders and finish the report after FastAPI exits

Your shop sold $12.50, $4.75 and $8.00 on May 12. The first page holds two
orders. Can you close the day, stop the app and still get **2,525 cents**
without counting a void or another shop’s sale?

This local tutorial uses [FastCRUD 0.23.0](https://pypi.org/project/fastcrud/0.23.0/),
SQLite and the [Primitive Systems report handoff](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/8cf5a98695fa491a9af9d7e97e1e07525a5143e3/handoff.py).
The app and worker run as separate commands. All orders are synthetic.
No server listens on a port. No account or hosted job is involved.

**Already saved a day?** [Check its status](#check-the-saved-day) in the original folder.

## Prepare a fresh trial

Use macOS or Linux with CPython 3.11–3.14, SQLite, venv, curl and shasum.
The example ran on macOS with CPython 3.14.5.
Start in this example directory. Read [the setup](prepare.sh), [the handoff](sales.py)
and [the sum](calculation.py). The setup creates a private folder at
`$HOME/fastcrud-day`. It downloads and verifies the [0.0.11 wheel](https://github.com/primitivesystemsdev/examples/releases/tag/python-worker-6113f6e8)
and handoff, generates a local worker and gives it the sales calculation.
The install downloads [dependencies](requirements.txt) into a new virtual environment.

```sh
sh prepare.sh &&
  cd "$HOME/fastcrud-day" &&
  python3 -m venv .venv &&
  .venv/bin/python -m pip install --only-binary=:all: -r requirements.txt &&
  .venv/bin/python -EB test_sales.py
```

Stop on error. If the folder already exists, keep it and check the saved day.
The three tests use temporary databases. They check the original
total after an order changes, isolation between shops, a missing queue and
the boundary between 100 and 101 paid orders.

## Hand off the closed day

From the new folder, save the approved sales.

```sh
.venv/bin/python -EB sales.py save
```

Expect `202 sales-2026-05-12 pending`. That is the status code and receipt
from the handoff. The command has exited. You can close the terminal.

## Check the saved day

In a new terminal, return to the same folder. This reads the original receipt.

```sh
cd "$HOME/fastcrud-day" && .venv/bin/python -EB sales.py status
```

If you see `200 sales-2026-05-12 pending` and no worker is running,
finish only that request.

```sh
.venv/bin/python -EB sales.py work &&
  .venv/bin/python -EB sales.py status
```

Both commands should show

```text
200 sales-2026-05-12 succeeded
2525 cents
```

If a reply disappears, check status first. A completed request needs no more work.
On a missing or mismatched receipt, stop and check the original folder, approval
and code. Keep the whole `closed-day/` folder together. Never initialize a new
queue to recover a previous request. A worker stopped before saving can repeat
the calculation, so keep it free of external effects.

## Use this pattern with existing orders

1. **Select one closed day.** In [sales.py](sales.py), `paid_sales` calls
   [FastCRUD.get_multi](https://github.com/benavlabs/fastcrud/blob/27f2cbae1edef364053225256b7aeab933e95df0/fastcrud/crud/fast_crud.py)
   with the shop, business day and paid state. `schema_to_select=PaidOrder` and
   `return_as_model=True` give each page typed IDs and positive integer cents.
   Sorting by unique ID keeps page order stable. The last page can be short.
   When the count is exactly 100, a final empty page confirms there is no 101st
   sale. Empty batches and overflow stop the handoff.
2. **Keep one snapshot.** The fixture commits the orders, then sends an explicit
   SQLite `BEGIN` before the first read. All pages use the same session and
   transaction. In your app, confirm the day is closed for the shop’s timezone
   and currency. Resolve refunds separately. Persist the exact ordered amounts,
   owner, request ID and reviewed calculation revision together before submission.
   The example uses a fixed approval so mistakes in the query fail visibly.
3. **Use the saved approval.** Check current access in your own handler. Take
   the shop from the signed-in account. Only the amounts enter the calculation.
   Use `ReportHandoff(..., batch_model=Sales)` to submit and check the receipt.
   Keep synchronous queue calls outside the async event loop. The worker checks
   that exact approval with `work_approved`. Neither pickup nor status queries
   today's orders. Protect both databases on one private, persistent local disk.

For a small total that fits the request, use a database sum. A separate worker
earns its keep when an approved report needs to finish after the app exits.
