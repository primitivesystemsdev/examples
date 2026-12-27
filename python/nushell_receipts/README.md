# Which forecast is missing when two jobs have two results?

A shop requests forecasts for two items. Its first export contains one result. The next export includes that same result again. A row count alone makes the batch look complete.

Use Python 3.11+ with SQLite and [Nushell](https://www.nushell.sh/) (tested on 0.118.0). Both paths run two synthetic forecasts in temporary storage. No network, account or API key is needed after setup.

## From nu_scripts

Already ran [the offline example](https://github.com/nushell/nu_scripts/blob/bcc1b2328fb1fa20340951701c1fe9cf3f9e1c24/modules/primitive/README.md#try-it-offline)? Keep that Nu session open. Otherwise, from the root of `nu_scripts`, review [the module](https://github.com/nushell/nu_scripts/blob/bcc1b2328fb1fa20340951701c1fe9cf3f9e1c24/modules/primitive/primitive.nu) and run `use modules/primitive/primitive.nu`.

Download [nushell-receipts.zip](https://github.com/primitivesystemsdev/examples/releases/download/nu-receipts-7206b504/nushell-receipts.zip) into a new private folder. In the same Nu session, change to that folder. Verify the ZIP and extract it to a fresh directory.

```nu
let demo = do {
    let archive = 'nushell-receipts.zip'
    if (open --raw $archive | hash sha256) != '6261779c071275d05e1322bf1eb4a12822d7c23fc5f773e4521cb99a92fb81d3' {
        error make {msg: 'Unexpected download. Stop here.'}
    }
    let folder = mktemp -d
    ^python3 -ISB -m zipfile -e $archive $folder
    $folder | path join 'nushell-receipts'
}
cd $demo
```

Stop on any error. Review the extracted files, then [compare the exports](#compare-the-exports). Skip the checkout instructions.

## From the examples checkout

With `primitive` already loaded, open `examples/python/` in the same Nu session. Otherwise, save the raw [module](https://github.com/nushell/nu_scripts/blob/bcc1b2328fb1fa20340951701c1fe9cf3f9e1c24/modules/primitive/primitive.nu) as `primitive.nu` beside the `examples` checkout. From `examples/python/`, run `use ../../primitive.nu`.

## Compare the exports

```nu
let batch = ^python3 -EBS -m nushell_receipts | from json --strict
$batch.receipts | primitive reconcile $batch.overlap | select id copies next
```

The first ID shows `2 conflict` and the second shows `1 missing`. Two copies of the first receipt describe one request. Two result rows for that ID are ambiguous, even with identical values. The second ID has no matching result in these exports.

Keep the receipts. Compare the second export’s result rows with a fresh snapshot after the app reads the second saved result.

```nu
$batch.receipts | primitive reconcile $batch.partial | select copies next
$batch.receipts | primitive reconcile $batch.complete --include-output | select copies next output.stockouts
```

The first check gives `2 ready` and `1 missing`. The last gives `2 ready 49415` and `1 ready 26785`. The [local worker](../first_worker/local.py) had already finished both calculations before the second export. Check the existing run before considering a retry.

[The adapter](__main__.py) reads only the demo shop's current revisions with a saved run ID. It pairs the SQLite project, version, raw local request key and run ID with the fixed job name `inventory`. Only terminal observations enter the results. Both tables use the same saved IDs, so this checks export completeness only.

The [hosted Python client](../inventory_api.py) prefixes its keys with `inventory/`. Keep real receipts private and use the exact key sent. The module accepts 1–25 receipts from one project per call.
