# Give one buyer the larger November orders

Save an export, close the terminal and come back to build an Excel file.
Of 100,000 synthetic orders, only the 9,729 worth at least 900 cents go
into `november-900.xlsx`. The other rows never enter that file.

**Already started?** [Check the original files](#lost-a-reply) before
running anything. This example accepts only the included November sample.

## Save the request

Use Python 3.11+ with SQLite and Node 24.24+ on 24.x or 26.15.1+ on 26.x.
Check the ZIP against the release checksum. Extract it once into a fresh
private folder on macOS or Linux with local hard links. Keep this folder
out of Git and away from your web server. Stick to the included synthetic
data. Stop on any error.

Start at the extracted folder containing this README. Review the scripts
in `first-export/`. Only the Python package install needs the network.

```sh
umask 077 &&
python3 -m venv .venv &&
.venv/bin/python -m pip install --only-binary=:all: \
  openpyxl==3.1.5 et-xmlfile==2.0.0 fastapi==0.168.3 httpx==0.29.0 &&
cd first-export && pwd -P &&
node worker.mjs request november 2026-11
```

Keep the printed path. After `pending` you can close the terminal.

## Finish and filter

Return to that same `first-export` path. Run one worker, then build and
check the complete workbook before selecting the larger orders.

```sh
node worker.mjs work-checked november 2026-11 &&
../.venv/bin/python -EsB save_xlsx.py november 2026-11 &&
../.venv/bin/python -EsB november_xlsx.py
```

Keep the 64 characters printed after `november-900.xlsx sha256=`.
Substitute them for `FILTERED_SHA256` below.

```sh
../.venv/bin/python -EsB check_november_xlsx.py FILTERED_SHA256
```

Expect **9,729 rows**. Open `november-900.xlsx` here. The **Sales** sheet
keeps the original row numbers. The check downloads the file through
FastAPI in memory, reopens it and checks every row. It uses test users and
a simulated deadline. It starts no web server and grants nobody access.

Already have the Full Stack FastAPI Template running? [Mount the download
beside your sales routes](https://github.com/primitivesystemsdev/examples/blob/fastapi-november-xlsx-v1/python/first_worker/november-xlsx.md#mount-beside-the-sales-routes)
using your own sign-in and an explicit approval for one test user.
The development app runs the same checker before mounting the routes.
Keep both November scripts and a Python environment with the test packages
available for that check. Only the filtered workbook belongs on the API host.

## Lost a reply?

Stay in the original `first-export` folder. Wait for all writers to exit.
Skip setup and the request. Check the saved CSV without running the job.

```sh
node check-csv.mjs november 2026-11
```

- `pending` in the original, unrestored queue means you can start at
  **Finish and filter**. Stop if a backup might have replaced the queue.
- `succeeded` covers only the CSV. Skip Node. Run `save_xlsx.py` only if
  `xlsx-november-2026-11/` is absent. Otherwise check the complete workbook
  with `../.venv/bin/python -EsB save_xlsx.py --check november 2026-11`.
- Run `november_xlsx.py` only if the filtered file is absent. If it exists,
  use the check with the **original** digest. Missing digest, partial folder
  or failed check? Keep the files for review. Never overwrite them or trust
  a new hash calculated from the file you found.
- If you saved a browser download, compare `shasum -a 256 november-900.xlsx`
  with the digest approved by the operator. A ready status cannot verify
  the local copy. On a mismatch, stop and keep the file.
