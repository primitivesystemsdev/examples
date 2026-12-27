# Close the terminal before a CSV export starts

The request and the finished CSV live in one SQLite file. Start each step yourself. Opening the project starts no worker.

## Open the project

Already have `first-export/` and `.devcontainer/`? Open their parent folder.

To create a project from [the examples](https://github.com/primitivesystemsdev/examples), start in a private directory outside the checkout. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. Replace `/path/to/checkout` with the repository path.

```sh
node "/path/to/checkout/examples/devcontainers/create.mjs"
```

Open the new `first-worker` folder in VS Code and choose **Dev Containers: Reopen in Container**. The first image pull needs network access. You can also run the commands below with local Node. The generator uses the same `--init` as [@primitivesystemsdev/first-worker](https://www.npmjs.com/package/@primitivesystemsdev/first-worker). It refuses to replace an existing folder.

For GitHub Codespaces, the generated folder must be the repository root so GitHub can find `.devcontainer/devcontainer.json`. Check your Codespaces allowance before starting one. No cloud workspace is required.

## Save a request

From the project root, run

```sh
cd first-export &&
node --test worker.test.mjs &&
node worker.mjs request november 2026-11
```

Expect `pending`. Close the terminal. Keep the project and its SQLite file.

## Finish it in a new terminal

From the same project root, check the saved request first.

```sh
cd first-export &&
node worker.mjs status november
```

Stop if the lookup fails or the ID and month aren't `november` and `2026-11`. If the request is `pending` and no worker has started, finish that export.

```sh
node worker.mjs work november
```

Lost the reply? Run `node worker.mjs status november` in this directory. A pending export may still be running. Check again before retrying. Avoid `work-next` for recovery. It can pick up a different request.

Expect `succeeded`, 100,000 rows and 2,377,880 bytes. On macOS or Linux with a local disk that supports hard links, save a verified copy under a new name.

```sh
node save-csv.mjs november 2026-11 november.csv
```

If you missed the save reply, compare the existing file with the saved export using `node save-csv.mjs --check november 2026-11 november.csv`. Neither command starts a worker.

The worker and tests run offline without packages or credentials. Keep the database and exports private. This is a single-user example. To change the calculation, start with `buildExport` in `first-export/worker.mjs` and use a fresh request ID. See `first-export/README.md` for the retry cases.
