# Which forecast is missing when two jobs have two results?

A shop requests forecasts for two items. Its first export contains one result. The next export includes that same result again. A row count alone makes the batch look complete.

Use Python 3.11+ with SQLite and [Nushell](https://www.nushell.sh/) (tested on 0.118.0). Both paths run two synthetic forecasts in temporary storage. No network, account or API key is needed after setup.

## From nu_scripts

Already ran [the offline example](https://github.com/nushell/nu_scripts/blob/bcc1b2328fb1fa20340951701c1fe9cf3f9e1c24/modules/primitive/README.md#try-it-offline)? Keep that Nu session open. Otherwise, from the root of `nu_scripts`, review [the module](https://github.com/nushell/nu_scripts/blob/bcc1b2328fb1fa20340951701c1fe9cf3f9e1c24/modules/primitive/primitive.nu) and run `use modules/primitive/primitive.nu`.

Already queued your own stock count? [Check the original forecast](#check-the-saved-forecast) before extracting another copy. If your [older download](https://github.com/primitivesystemsdev/examples/releases/tag/nushell-receipts-b9cfb2f0) printed only `pending`, stay in its original folder and use the check on this page. The worker command in that copy’s `START.md` uses whichever shop is open.

Download [nushell-receipts.zip](https://github.com/primitivesystemsdev/examples/releases/download/nushell-receipts-72794b2e/nushell-receipts.zip) into a new private folder. In the same Nu session, change to that folder. Verify the ZIP and extract it to a fresh directory.

```nu
let demo = do {
    let archive = 'nushell-receipts.zip'
    if (open --raw $archive | hash sha256) != 'f510ceef356eeef917b7f5e2fae941fdb82bc0893b8a3ea10eaf8a7c870aba83' {
        error make {msg: 'Unexpected download. Stop here.'}
    }
    let folder = mktemp -d -p (pwd) shop-XXXXXX
    ^python3 -ISB -m zipfile -e $archive $folder
    $folder | path join 'nushell-receipts'
}
cd $demo
```

Stop on any error. Review the extracted files, then [compare the exports](#compare-the-exports) or [keep a forecast for your own stock count](#keep-a-forecast-for-your-stock-count). Skip the checkout instructions.

## From the examples checkout

With `primitive` already loaded, open `examples/python/` in the same Nu session. Otherwise, save the raw [module](https://github.com/nushell/nu_scripts/blob/bcc1b2328fb1fa20340951701c1fe9cf3f9e1c24/modules/primitive/primitive.nu) as `primitive.nu` beside the `examples` checkout. From `examples/python/`, run `use ../../primitive.nu`.

## Compare the exports

```nu
let batch = ^python3 -EBS -m nushell_receipts | from json --strict
$batch.receipts | primitive reconcile $batch.overlap | select id copies next | print
```

The first ID shows `2 conflict` and the second shows `1 missing`. Two copies of the first receipt describe one request. Two result rows for that ID are ambiguous, even with identical values. The second ID has no matching result in these exports.

Keep the receipts. Compare the second export’s result rows with a fresh snapshot after the app reads the second saved result.

```nu
$batch.receipts | primitive reconcile $batch.partial | select copies next | print
$batch.receipts | primitive reconcile $batch.complete --include-output | select copies next output.stockouts
```

The first check gives `2 ready` and `1 missing`. The last gives `2 ready 49415` and `1 ready 26785`. The [local worker](../first_worker/local.py) had already finished both calculations before the second export. Check the existing run before considering a retry.

[The adapter](__main__.py) reads only the demo shop's current revisions with a saved run ID. It pairs the SQLite project, version, raw local request key and run ID with the fixed job name `inventory`. Only terminal observations enter the results. Both tables use the same saved IDs, so this checks export completeness only.

The [hosted Python client](../inventory_api.py) prefixes its keys with `inventory/`. Keep real receipts private and use the exact key sent. The module accepts 1–25 receipts from one project per call.

## Keep a forecast for your stock count

The two-export demo deletes its database on exit. For a lasting result, use the verified ZIP folder above. Run `pwd` and save the path. This download includes the [receipt command](#the-shop-says-unconfirmed) in case Python stops during approval.

Set `units` to a whole number from 0 to 10,000. The sample still simulates 30 days of sales per month, 0 to 20 units a day. This command queues one local forecast and refuses to reuse an existing `shop` directory.

```nu
let units = 335
let approved = ^python3 -EBS -c '
import json
import sys
from contextlib import closing
from pathlib import Path
from first_worker import local
from forecasts import connect, record_stock

units = int(sys.argv[1])
if not 0 <= units <= 10000:
    raise SystemExit("Expected 0 to 10000 units")
db = Path("shop/stock.sqlite")
db.parent.mkdir(mode=0o700)
local.init(db)
with closing(connect(db)) as conn:
    revision = record_stock(conn, 1, 1, units, local.TARGET)
Path("shop/revision").write_text(revision)
state = local.approve(db, revision)
print(json.dumps(dict(revision=revision, stock=state["stock"], state=state["state"])))
' $units | from json --strict
$approved | to json
```

### Run the worker

Keep the printed revision with the folder path. Two shops can have the same stock count. If approval returned `pending`, run this once in the same session. After a restart or a lost reply, [check the saved forecast](#check-the-saved-forecast) first.

```nu
if $approved.state != 'pending' { error make {msg: 'Check the saved forecast first.'} }
^python3 -EBS -c '
import sys
from pathlib import Path
from first_worker import local
revision = sys.argv[1]
if Path("shop/revision").read_text() != revision:
    raise SystemExit("Return to the shop you approved.")
local.work(Path("shop/stock.sqlite"), revision)
' $approved.revision
```

### Check the saved forecast

After a restart, run `use modules/primitive/primitive.nu` from the root of `nu_scripts` and change back to the saved folder. Skip extraction and setup. This check records any finished answer in SQLite without submitting or running work.

```nu
let shop = ^python3 -EBS -c '
import json
from pathlib import Path
from first_worker import local
from nushell_receipts.__main__ import snapshot

db = Path("shop/stock.sqlite")
revision = Path("shop/revision").read_text()
state = local.status(db, revision)
receipts, runs = snapshot(db)
print(json.dumps(dict(revision=revision, stock=state["stock"], state=state["state"],
                      receipts=receipts, runs=runs)))
' | from json --strict
let results = if ($shop.receipts | length) > 0 {
    $shop.receipts | primitive reconcile $shop.runs --include-output | select id next output
} else { [] }
$shop | select revision stock state | insert results $results | to json
```

Check the revision and stock in the JSON record. With 335 units, expect `state` to be `succeeded` and `results.0.next` to be `ready`. Demand exceeded stock in 14,135 of 100,000 simulated months, with a total shortfall of 246,766 units. Checking again should return the same ID and answer.

For `pending`, the export can still show `missing`. Confirm the original folder, count and any saved revision or run ID. If they match and no worker is running, set `let approved = $shop | select revision stock state`, run only the [worker command](#run-the-worker) and check again.

For `unconfirmed`, expect empty `results`. [Check for a saved acceptance](#the-shop-says-unconfirmed) below. For another state, a mismatch or missing files, stop and inspect the original folder. Keep these synthetic receipts local.

### The shop says unconfirmed

Stop the caller and worker first. If Python exited after the shop saved your request but before it copied the run ID back, the export has no receipt for Nushell to reconcile. The same state can also mean the shop never accepted the request. Don't run setup or approve it again.

Use this only for the local Python shop above with the original folder, revision and count. This download and the current checkout include the receipt command.

If you started with the [earlier ZIP](https://github.com/primitivesystemsdev/examples/releases/download/nu-receipts-7206b504/nushell-receipts.zip), keep that folder. It lacks the receipt command. Review [the matching Python file](https://github.com/primitivesystemsdev/examples/blob/b9cfb2f07ea88fe9041860807d12861f2a987ac5/python/first_worker/__main__.py) and save the raw file as `first_worker/__main__.py` in your extracted copy. Its SHA-256 is `6989739cb80f22d611de2b5e384a6e6fdea066b6e3538fbca576ddcf386d4887`. Never replace an existing file or extract another ZIP over the shop.

From the saved folder, replace `335` with the count you originally approved. The command checks `shop/revision` against `shop/stock.sqlite` and your count. It opens the existing database read-only.

```nu
let approved_units = 335
let revision = (open --raw shop/revision)
^python3 -EBS -m first_worker receipt --shop-units $approved_units
```

Continue only if you approved this exact stock count, the printed revision equals `$revision` and the state is still `unconfirmed`. The command below links an existing run ID to that revision if the request key, stock count and calculation match. It cannot create or run a job.

```nu
^python3 -EBS -m first_worker receipt --shop-units $approved_units --recover $revision
```

If the reply goes missing again, repeat the read-only check. For `pending`, [check the saved forecast](#check-the-saved-forecast) again before starting the worker. On any error, stop and inspect the original files. Never resubmit to check a save.

## Compare your saved count before uploading code

The [development guide](../README.md#compare-the-forecast-before-uploading-anything) checks 300 units and gets 49,415 stockouts. With 335 units you should see **14,135**. To compare your own count, first [check the saved forecast](#check-the-saved-forecast). Continue only for `succeeded` with one `ready` result.

Keep the original shop intact. In a separate [examples checkout](../..), follow the guide’s SDK and CLI setup with Node 24.24+ on 24.x. Review [the check](compare.mjs) and [the inventory job](../../jobs/inventory.ts).

In your original shop folder in Nu, set the path to the check in that checkout. If you restarted Nu, replace `$approved.revision` and `$approved.stock` with the revision in quotes and the count you originally approved.

```nu
let check = '/absolute/path/to/examples/python/nushell_receipts/compare.mjs'
let compared = ^node $check $approved.revision $approved.stock | from json --strict
$compared | to json
```

The check opens SQLite read-only, matches the shop’s answer to the worker’s copy and runs the TypeScript calculation once locally. Expect `matchesSavedResult: true`, your approved `revision` and the original `input.stock`. Stop on error. This checks one input. You can finish here without an account.

## Check a returned forecast

`ready` means a matching run succeeded with an inline answer. The 300-unit sample and your 335-unit forecast can both be ready. [Check the answer](check-forecast.nu) against the original shop before using it.

Try it offline in the shop folder. After restarting Nu, load `primitive` and [read the saved forecast](#check-the-saved-forecast) again. Check the revision and count you approved. Use the checkout and Node setup from [the local comparison](#compare-your-saved-count-before-uploading-code).

```nu
use '/absolute/path/to/examples/python/nushell_receipts/check-forecast.nu'
let local = $shop.receipts.0 | merge ($shop | select revision stock)
$shop.receipts | primitive reconcile $shop.runs --include-output | check-forecast $local
```

For 335 units, expect `stock: 335`, `stockouts: 14135` and `matchesSavedResult: true`. The check reopens the shop read-only and runs the TypeScript calculation locally. It compares all three returned values, including the total shortfall.

### With a development receipt

Already submitted? Keep the original receipt and plan. Without a plan, use only the project, version, key, revision and count you saved before submitting. If any are missing, stop and inspect the original request. Never resubmit to recover a lost reply.

For a **new** development run, keep `$compared` from the local comparison. Get approval to [upload the reviewed job](../README.md#deploy-the-reviewed-job-in-development). Once active, [check the hold](../README.md#check-the-hold-without-submitting-work) and get separate approval to spend credit. Set the project and version as in [Submit one calculation](https://github.com/nushell/nu_scripts/tree/main/modules/primitive#submit-one-calculation). Save this plan once in the private shop folder.

Two shops can have the same stock count. The revision in the comparison must match both the saved forecast and the folder you have open. If the comparison lacks `revision`, rerun the local comparison with the current `compare.mjs`.

```nu
let plan = do {
    let revision = (open --raw shop/revision)
    if $compared.revision? != $revision or $shop.revision != $revision or $compared.input.stock != $shop.stock {
        error make {msg: 'Return to the approved shop and compare its saved forecast again.'}
    }
    let request = {
        projectId: $env.PRIMITIVE_PROJECT_ID
        versionId: $env.PRIMITIVE_VERSION_ID
        key: $'stock/($revision)'
        revision: $revision
        stock: $compared.input.stock
    }
    $request | save forecast-plan.json
    $request
}
```

Stop on any error. In the linked submission, use `$compared.input`, `$plan.versionId` and `$plan.key` instead of the sample values. Keep the returned receipt in a new `receipts.json`.

After a restart, load both modules and return to the original shop. With a saved JSON array of run responses in `runs.json`, check the answer offline.

```nu
let runs = open --raw runs.json | from json --strict
open receipts.json | primitive reconcile $runs --include-output | check-forecast (open forecast-plan.json)
```

To read the existing run with a development read key, replace `primitive reconcile $runs` with [`primitive refresh`](https://github.com/nushell/nu_scripts/tree/main/modules/primitive#check-existing-primitive-jobs). On error, inspect `next` and the original request. Trust only your saved plan and receipt. Equal answers alone cannot prove which input was sent.
