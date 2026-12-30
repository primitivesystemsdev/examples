# Forecast stock with a background worker

How much stock will last 30 days? The [live demo](https://primitivesystemsdev.github.io/examples/stock/) tests your answer against 100,000 simulated months.

## Browser or worker?

Stay in the browser for a sample this small. Use a worker when a larger forecast must finish after the tab closes. Save the request first, and the caller can retry with the same key to recover a lost reply.

## Run the job

Download [restock-worker-v2.zip](https://github.com/primitivesystemsdev/epic-stack-with-primitive/releases/download/stock-restart-v2/restock-worker-v2.zip) into an empty folder. Run `shasum -a 256 restock-worker-v2.zip` on macOS or `sha256sum restock-worker-v2.zip` on Linux. Stop unless the SHA-256 matches.

```text
3136a425fe3a7abdc6af41f668ea6cd98164e69173cbd25a588e76599caa3886
```

Extract the ZIP and open a terminal in `restock-worker`. With Node 22.24.0 or 24.24.0, both checks run offline without installing packages.

```sh
node --experimental-strip-types --input-type=module -e 'import {forecast} from "./jobs/inventory.ts"; console.log(JSON.stringify(forecast({stock:354})))'
```

Expected output

```json
{"trials":100000,"stockouts":4965,"totalShortfall":71602}
```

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

From the extracted `restock-worker` folder in the [v2 download](https://github.com/primitivesystemsdev/epic-stack-with-primitive/releases/tag/stock-restart-v2), try the same quantity as above or choose a whole number from 0 to 600. The older `restock-worker-1f20cf6b.zip` ignores `--stock` and always checks 300 units.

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
