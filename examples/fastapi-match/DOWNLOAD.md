# Does TypeScript agree with the saved March report?

Start in the extracted `fastapi-match/` directory on macOS or Linux. Use
Python 3.11+ with SQLite and Node 24.24+ on 24.x or 26.15.1+ on 26.x.
No package installs or running database are needed.

**No receipt yet?** [Try March without an account](#try-march-without-an-account).

## Check a saved receipt

Use the completed JSON body from `GET /api/v1/reports/march` in the Full
Stack FastAPI Template. Check the account and database in the app first.
The receipt identifies neither. This check is only for the 125-cent
example with invoices of 50 and 75 cents. Keep the file private. Leave out
headers, credentials and customer data.

Review the three files under `examples/django-match/jobs/`. FastAPI and
Django share this TypeScript calculation. In Bash or Zsh, set the path
to your saved receipt and run this block.

```sh
(
  umask 077
  receipt='/absolute/path/to/march.json'
  scratch=$(mktemp -d "$HOME/fastapi-match.XXXXXXXX") &&
  printf 'Private copy in %s\n' "$scratch" &&
  stage="$scratch/stage" &&
  python3 -ISB examples/fastapi-match/compare.py march "$stage" < "$receipt" &&
  node examples/bring-a-job/replay.mjs "$stage" < "$stage/input.json"
)
```

Python checks the report ID, calculation revision, input digest and saved
answer before writing a fresh copy of the job. Expect `"minimumInvoices":2`
and then `"matchesSavedResult":true` from Node. Another payment can give
the same answer, so check both lines. This check queues and uploads nothing.
The printed folder contains only the comparison files. Keep the original receipt separately.

If the check fails, keep the original receipt and verify the report in
the original app. Never submit another request to get a match.

## Try March without an account

Only for a new local exercise. If you have a receipt, use the saved file
instead. This demo uses the same Python worker with a fresh SQLite queue.
It does not contact your app or check anyone’s account.

From the folder containing `examples/`, review the files, then run this
block in Bash or Zsh. Stop on error. Keep the printed directory.

```sh
(
  umask 077
  scratch=$(mktemp -d "$HOME/fastapi-march.XXXXXXXX") &&
  printf 'Private demo in %s\n' "$scratch" &&
  python3 -ISB examples/fastapi-match/compare.py try-march "$scratch" &&
  stage="$scratch/stage" &&
  python3 -ISB examples/fastapi-match/compare.py march "$stage" < "$scratch/fastapi-match/march.json" &&
  node examples/bring-a-job/replay.mjs "$stage" < "$stage/input.json"
)
```

The worker saves two invoices for 50 and 75 cents and matches the
125-cent payment. Python reads the saved receipt in a fresh process.
Expect `"minimumInvoices":2` and then `"matchesSavedResult":true`.
To compare again, use the same `fastapi-match/march.json` with the
saved receipt instructions. Keep this demo separate from app downloads.
