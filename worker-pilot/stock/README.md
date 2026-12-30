# Forecast stock with a background worker

How much stock will last 30 days? The [live demo](https://primitivesystemsdev.github.io/examples/stock/) tests your answer against 100,000 simulated months.

## Browser or worker?

Stay in the browser for a sample this small. Use a worker when a larger forecast must finish after the tab closes. Save the request first, and the caller can retry with the same key to recover a lost reply.

## Run the job

Already tried to queue `monday`? [Check the original folder](https://github.com/primitivesystemsdev/epic-stack-with-primitive/blob/1da18863b9ea0fe1b330d096558f187676b37a7d/README.md#what-if-the-terminal-closed-before-i-got-the-answer) before setup. Keep the original input and queue together. If you only saved a trial, reopen `stock.json` and `trial.json` there.

Download [restock-worker-v3.zip](https://github.com/primitivesystemsdev/epic-stack-with-primitive/releases/download/stock-restart-v3/restock-worker-v3.zip) into an empty folder. Run `shasum -a 256 restock-worker-v3.zip` on macOS or `sha256sum restock-worker-v3.zip` on Linux. Stop unless the SHA-256 matches.

```text
6d7366ec5b9d21e068803dafc68286adec3a90ca78a9759940201e52ee7f6e08
```

Extract the ZIP and open a terminal in `restock-worker`. With Node 22.24.0, 24.24.0 or 26.15.1, run the calculation offline without installing packages.

```sh
node --experimental-strip-types --input-type=module -e 'import {forecast} from "./jobs/inventory.ts"; console.log(JSON.stringify(forecast({stock:354})))'
```

Expected output

```json
{"trials":100000,"stockouts":4965,"totalShortfall":71602}
```

## Keep a forecast after the terminal closes

For a new trial on macOS or Linux, review `tests/mocks/keep-forecast.mjs` in the extracted v3 folder. With Node 24.24.0 or 26.15.1, choose a whole number from 0 to 600 and a new private directory. The helper refuses an existing directory.

```sh
node tests/mocks/keep-forecast.mjs 320 "$HOME/epic-forecast"
```

The helper loses a reply, recovers the request, runs the worker and removes its temporary queue. Keep the printed path. In a new terminal, read the files in that folder.

```sh
cd "$HOME/epic-forecast" &&
  cat stock.json && printf '\n' && cat trial.json
```

```text
{"stock":320}
{"trials":100000,"stockouts":26785,"totalShortfall":553509}
```

That is the finished forecast. The ZIP’s README also shows how to put the same input in a separate queue. If you already have [v2](https://github.com/primitivesystemsdev/epic-stack-with-primitive/releases/tag/stock-restart-v2), use the temporary check below or [review the pinned helper for v2](https://github.com/primitivesystemsdev/epic-stack-with-primitive/blob/1da18863b9ea0fe1b330d096558f187676b37a7d/README.md#keep-a-forecast-after-the-terminal-closes).

## Check the numbers

Each month starts with the same stock. The job uses seed 41 and draws daily demand from the integers 0 to 20 for 30 days. Demand has to **exceed** starting stock to count as a stockout. Real shops need a model fitted to their own demand.

| Stock | Stockouts | Total shortfall | Months covered |
| ---: | ---: | ---: | ---: |
| 353 | 5,287 | 76,889 | 94.713% |
| 354 | 4,965 | 71,602 | 95.035% |

Adding one unit removes one missing unit from every month that ran short.

```text
totalShortfall(s) - totalShortfall(s + 1) = stockouts(s)
76,889 - 71,602 = 5,287
```

## Test a lost reply

For a fresh check without keeping files, open the extracted `restock-worker` folder from [v3](https://github.com/primitivesystemsdev/epic-stack-with-primitive/releases/tag/stock-restart-v3) or v2. This also works on Node 22.24.0. The older `restock-worker-1f20cf6b.zip` ignores `--stock` and always checks 300 units.

```sh
node --experimental-strip-types --test tests/mocks/inventory-job.test.mjs &&
  node --experimental-strip-types tests/mocks/check-restart.mjs --stock 354
```

After the job tests pass, the caller loses its reply. A new process finds the original ID without submitting again. The worker finishes that forecast. For 354 units, look for `"stock":354`, `"stockouts":4965` and `"totalShortfall":71602`. This check removes its temporary SQLite queue. It can’t recover an earlier forecast.

## Rebuild the demo

Use Node 22.24.0 or 24.24.0 in a POSIX shell at the examples repository root. No dependencies to install.

```sh
node --test worker-pilot/stock/*.test.mjs
demo_dir="$(mktemp -d "$HOME/stock-demo.XXXXXXXX")" &&
  node worker-pilot/stock/build.mjs > "$demo_dir/stock.html" &&
  echo "$demo_dir/stock.html"
```

Open the printed path in your browser. Change the starting stock and the target. The page shows a command to queue that quantity in a separate process. The npm CLI’s built-in `--init --forecast` example uses a smaller sample of 10,000 months and starts with 350 units.

## Next steps

- Set `stock`, `seed` and `trials` in the related [TypeScript job](../../jobs/inventory.ts), described in the [inventory guide](../../docs/inventory.md).
- To reopen a saved forecast after signing back in, [run the Epic Stack app](https://github.com/primitivesystemsdev/epic-stack-with-primitive#try-it-locally) from a full checkout.
