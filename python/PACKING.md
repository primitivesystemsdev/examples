# Can I close Jupyter before I know how much to order?

A delivery slips to ten weeks. The shop counts 180 units today and finds
another 20 tomorrow. Which cases should it buy? Queue a forecast, shut
down the kernel and use the saved result for both counts.

Try this with a [synthetic sales history](stockroom/weeks.csv) on macOS or
Linux. You need Python 3.11+ with SQLite and private, persistent local disk.
The terminal path works offline with just the standard library. Nothing
places an order. Keep the files on one machine under the same user.

## Open the lesson

**Already started?** Wait for the earlier process to exit. Read the
[original receipt](first_worker/BATCH.md#if-a-reply-is-lost-or-a-command-fails)
in your saved batch folder. For the sample below, use

```sh
(cd "$HOME/stockroom-ten" && python3 -EBS -m first_worker receipt)
```

If `prepare` stopped early or you’re unsure it finished, **stop here**.
The older ZIP (da8555a6) can show `ready` in both the receipt and `status` before
the queue exists. Approval can then fail and leave `unconfirmed`.
Keep the folder and `calculation.sqlite`. Don’t repeat setup or approval.
`--recover` can’t rebuild a missing queue.

If you have a checkout, [start with the sample](#save-one-calculation).

For a fresh copy, [download `stockroom-packing.zip`](https://github.com/primitivesystemsdev/examples/releases/tag/stockroom-packing-d3375a52).
In the download folder, run this in Bash or Zsh.

```sh
python3 -IBS - <<'PY'
import hashlib
from pathlib import Path

data = Path("stockroom-packing.zip").read_bytes()
expected = "abc007751dcf7b761e0a6f84dd75a4a6d6553ec213ce6cf8dbca1047c76ef5f6"
if hashlib.sha256(data).hexdigest() != expected:
    raise SystemExit("Stop. The ZIP does not match.")
print("ZIP matches")
PY
```

Stop unless you see `ZIP matches`. Then unpack into a new directory.

```sh
mkdir -m 700 packing-lab &&
  python3 -IBS -m zipfile -e stockroom-packing.zip packing-lab &&
  cd packing-lab/stockroom-packing/python
```

If the directory exists, keep it. Use the original files to resume.
The ZIP includes the weekly batch and notebook. Other apps linked from
the Stockroom reference guide require the full checkout.

## Save one calculation

Start in the `python/` directory of a trusted copy of the example. If you
already have `$HOME/stockroom-ten`, stop and [check that
batch](first_worker/BATCH.md#if-a-reply-is-lost-or-a-command-fails).
Never replace a folder to recover a lost reply.

For an optional preview, open [stockroom.ipynb](stockroom.ipynb) in a
local Jupyter kernel here. Choose **Run All** to compare four and ten
weeks. Skip the optional batch instructions there. Or preview the
ten-week forecast in a terminal.

```sh
python3 -EBS -m stockroom stockroom/weeks.csv --horizon 10
```

Expect a p90 of 484 units. At least 90% of simulated totals fall at or
below that number. The sample runs quickly. Use the worker steps to learn
what survives closing a kernel before you move a longer calculation.

In a terminal, stage a new batch from the original CSV.

```sh
python3 -EBS -m stockroom stockroom/weeks.csv --horizon 10 --batch "$HOME/stockroom-ten" &&
  cd "$HOME/stockroom-ten"
```

Stop on any error. Review the code and counts in `first_worker/model.py`
and the worker in this folder. Prepare once and save the revision privately.

```sh
revision=$(python3 -EBS run_batch.py prepare) &&
  echo "$revision" &&
  python3 -EBS run_batch.py status "$revision"
```

Only if `prepare` finished and `status` shows `ready`, review the calculation.
If you accept it and have never tried to approve this revision, approve once.

```sh
python3 -EBS run_batch.py approve "$revision"
```

Wait for `pending`. Shut down the kernel and close the terminal. The
request is saved on disk. The calculation still needs a worker.

## Finish in another terminal

Set `revision` to your saved value in place of `SAVED_REVISION`.

```sh
revision=SAVED_REVISION
cd "$HOME/stockroom-ten" &&
  python3 -EBS run_batch.py status "$revision"
```

Only for `pending` with no worker running, start one.

```sh
python3 -EBS run_batch.py work "$revision" &&
  python3 -EBS run_batch.py status "$revision"
```

Continue only at `succeeded`. After any interruption, check the
[original receipt](first_worker/BATCH.md#if-a-reply-is-lost-or-a-command-fails)
in the same batch folder before retrying.

## Price the same forecast twice

Return to the original `python/` directory. In a fresh local Jupyter kernel,
run this in a new cell without rerunning the simulation. Use the original
sample and folder. The reader checks the revision, receipt and lead time.
Notebook outputs may be saved, so keep this exercise synthetic.

```python
from getpass import getpass
from importlib.util import find_spec
from pathlib import Path

package = find_spec("stockroom")
locations = package.submodule_search_locations if package else None
if not locations or Path(locations[0]).resolve() != Path("stockroom").resolve():
    raise ImportError("Open a fresh kernel in the example's python/ directory.")

from stockroom.packing import quote

revision = getpass("Saved revision > ")
print(quote(revision, 180))
print(quote(revision, 200))
```

Or in the terminal, keep the same `revision` and run from `python/`.

```sh
python3 -EBS -m stockroom.packing "$revision" 180
python3 -EBS -m stockroom.packing "$revision" 200
```

A case of 12 costs $11 and a case of 20 costs $17.50. Assume unlimited
supply, no incoming stock and no fees. These are example prices.

| Available | Gap to 484 | Cases of 12 | Cases of 20 | Cost |
| ---: | ---: | ---: | ---: | ---: |
| 180 | 304 | 2 | 14 | $267.00 |
| 200 | 284 | 2 | 13 | $249.50 |

With 180 available, buying only cases of 12 takes 26 cases and costs $286.
Mixing sizes saves $19 and avoids eight extra units. Try 484 available.
What should the quote say?

The [calculator](stockroom/packing.py) checks just five mixes. Three large
cases hold the same 60 units as five small ones for $2.50 less. That rules
out every order with five or more small cases. Changing prices or case sizes
can invalidate this shortcut. Check it against a longer search with
`python3 -EBS -m unittest stockroom.test_packing`.
