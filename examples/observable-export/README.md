# Build an Observable Framework page from a finished CSV

Build a dashboard without giving it your worker or its queue. The [page](november.md) reads a ZIP with two files, `sales.csv` and `receipt.json`. Rebuilding the page never requests or runs an export.

Use Bash or Zsh on macOS or Linux, Node 24.24+ on 24.x or 26.15.1+ on 26.x, Python 3.11+ with SQLite and a local disk with hard links. The snapshot step needs no packages, network or account. Stop on any error.

## Save once

Already requested this export? Skip setup and [check the original](../first-export/README.md#lost-a-reply). To try a new batch from the repository root, create a private directory for the [sample worker](../first-export/worker.mjs). Keep the path printed here.

```sh
worker="$PWD/examples/first-export/worker.mjs" &&
demo="$(mktemp -d)" &&
printf '%s\n' "$demo" &&
mkdir "$demo/queue" &&
(cd "${demo:?}/queue" && node "${worker:?}" request november 2026-11)
```

After the caller exits, finish just that batch in another process.

```sh
(cd "${demo:?}/queue" && node "${worker:?}" work november)
```

**Lost a reply?** Keep the original queue. In a new shell, restore `demo` to the saved path and `worker` to the absolute script path above. Skip setup and check the original ID.

```sh
(cd "${demo:?}/queue" && node "${worker:?}" status november)
```

On `pending`, check whether another worker is active before running the named pickup. Never use `work-next` to recover a reply. Continue only on `succeeded` for November 2026.

## Make the snapshot

From the repository root, put only the page and verified ZIP in a fresh site. For an existing worker, substitute its original database path below and use a new private directory for `demo`.

```sh
mkdir "${demo:?}/site" &&
mkdir -p "$demo/site/src/data" &&
cp examples/observable-export/november.md "$demo/site/src/" &&
python3 -I examples/observable-export/snapshot.py "$demo/queue/first-export.sqlite" "$demo/site/src/data"
```

[The exporter](snapshot.py) reads the stored CSV in 64 KiB chunks under one read-only transaction. It requires the receipt and the data to match the public sample of 100,000 rows and 2,377,880 bytes. A different file fails even with an updated digest. It never replaces `report.zip`. Leave private data out of this exercise.

With an existing Observable Framework CLI on your PATH, build in the new site. Framework may download assets on first use.

```sh
(cd "${demo:?}/site" && observable build --root src)
```

The November page sums **49,796,904 cents** and offers the ZIP. Framework reads [archive members](https://observablehq.com/framework/data-loaders#archives) via `FileAttachment("data/report/sales.csv")` and `FileAttachment("data/report/receipt.json")`. It also copies the extracted files into the build. Keep the queue outside the site.

For an existing project, reserve `november.md`, `data/report.zip` and the `data/report/` path under its source root. Check for conflicting files and loaders before copying. Use a fresh build cache. Only use small exports because the page loads the entire CSV.

Run `python3 -B examples/observable-export/test_snapshot.py` from the repository root to check recovery and a same-length edit without Framework.
