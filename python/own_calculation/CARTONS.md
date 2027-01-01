# Put cartons in a FastAPI test app

**Already sent a test order?** [Read it as its owner](#read-the-order).
Use the same app, queue and order ID. If you lost the reply, leave the POST alone.

For a new test, first [check the 3-carton trial](README.md#start-with-the-source-zip). Save a reviewed copy of
[fastapi_cartons.py](fastapi_cartons.py), which is not in the ZIP. Use a
test app with no `report_jobs` of its own. Use Python 3.11+, SQLite, FastAPI
and Pydantic 2 on one machine with persistent private disk. Your app and
worker must be able to open the same database. Keep an existing queue
that meets the deadline.

## 1. Copy a fresh package

Start only after your 3-carton result matches the receipt. Stay in the extracted `python-calculation-trial` folder, in Bash or Zsh.
Set `app` to the folder your server starts from. For `main:app` that
folder holds `main.py`. For `shop.main:app` it holds `shop/`.

```sh
app=/absolute/path/to/test-app
py=/absolute/path/to/test-app/.venv/bin/python
adapter=/absolute/path/to/fastapi_cartons.py
```

```sh
python3 -ISB trial.py check cartons.py cartons.json carton-trial &&
  test ! -e "${app:?}/fastapi_cartons.py" &&
  test ! -L "$app/fastapi_cartons.py" &&
  mkdir "$app/report_jobs" &&
  cp LICENSE report_jobs/__init__.py report_jobs/__main__.py \
    report_jobs/jobs.py report_jobs/routes.py "$app/report_jobs/" &&
  cp cartons.py "$app/report_jobs/calculation.py" &&
  cp "${adapter:?}" "$app/fastapi_cartons.py" &&
  mkdir -m 700 "$HOME/.cartons-test" &&
  export CARTONS_DB="$HOME/.cartons-test/orders.sqlite" &&
  cd "$app" &&
  "${py:?}" -EsB -m fastapi_cartons "$CARTONS_DB"
```

Expect the 3-carton answer, then `Created the queue.` Stop on any error.
The adapter refuses the invoice sample, a different `report_jobs` or
changed line endings before it creates the database.

Git on Windows can rewrite line endings. Before committing the test app,
add this to its root `.gitattributes`, adjusting the path if `app` is a subfolder.

```text
/report_jobs/calculation.py -text
```

## 2. Mount the route

Add this to your app. Import your existing `current_owner` dependency,
which must return a stable positive signed 64-bit `int` or a `uuid.UUID`. Replace
`find_carton_approval` with a lookup in your trusted server records.

```python
import os
from hashlib import sha256

from fastapi_cartons import carton_reports
from report_jobs.jobs import encode

def approved(owner, key, revision, batch):
    grant = find_carton_approval(owner, key)
    return (grant is not None and grant.revision == revision
            and grant.input_sha256 == sha256(encode(batch).encode()).hexdigest())

app.include_router(
    carton_reports(os.environ["CARTONS_DB"], current_owner, approved),
    prefix="/cartons",
)
```

## 3. Confirm a new order

Use 41 units with 6 slots per carton. Seven cartons hold 42, so one slot
stays empty. From `app`, print the revision and input digest.

```sh
"$py" -EsB - <<'PY'
from hashlib import sha256
from report_jobs.jobs import REVISION, encode
batch = {"units": 41, "slots_per_carton": 6}
print("revision", REVISION)
print("inputSha256", sha256(encode(batch).encode()).hexdigest())
PY
```

Record a new approval on your server for the signed-in owner, ID
`carton-check-1`, that revision and that input digest. The trial approves
nothing here. Start your test app as usual with `CARTONS_DB` set.

In a second terminal, point to your test server on this machine. Use
separate private files for the two test users’ sign-in headers. Keep
both files out of source control. Never use production credentials.

```sh
url=http://127.0.0.1:8000/cartons/reports/carton-check-1
owner=/absolute/path/to/owner-headers
other=/absolute/path/to/other-headers
```

Submit **once** for the new order.

```sh
curl -q --noproxy '*' -sS -i -H @"${owner:?}" -H 'Content-Type: application/json' \
  --data '{"units":41,"slots_per_carton":6}' "${url:?}"
```

Expect 202. Even if that reply is lost, don't POST again.

## Read the order

If you changed terminals, set only the three variables in the
[order setup](#3-confirm-a-new-order) to their original values.
Keep those files private. Use the same test server and sign-in methods.

```sh
curl -q --noproxy '*' -sS -i -H @"${owner:?}" "${url:?}"
curl -q --noproxy '*' -sS -i -H @"${other:?}" "${url:?}"
```

Expect 200 and `pending` for the owner, with the revision and digest you
printed, then 404 for the other user. If the owner sees `succeeded`,
check the result below and stop. If anything else differs, keep the files
and investigate before taking any action.

To test a restart, stop the app after you see `pending`. Keep the queue.
Back in the setup terminal, or in `app` with the original `py` and
`CARTONS_DB`, check the queue.

```sh
"$py" -EsB -m report_jobs pending "$CARTONS_DB"
```

Continue only with one pending order on this calculation, none on other
revisions, and no active worker. This command can pick up orders for any
owner, so use only this fresh, isolated queue.

```sh
"$py" -EsB -m report_jobs work "$CARTONS_DB"
```

After `Saved a result.`, restart your app with the same `CARTONS_DB` and
repeat the two GETs. The owner should see
`succeeded` with `{"cartons":7,"empty_slots":1}` in `result` and the same
revision and digest. The other user should still get 404.
