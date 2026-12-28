# Close the terminal before a CSV export starts

The request and the finished CSV live in one SQLite file. Start each step yourself. Opening the project starts no worker.

## Open the project

**Have the project ZIP?** Extract it in a new private directory. Open the `first-worker` folder containing `.devcontainer/` and `first-export/`. Skip the generator. You don't need Git, npm or Node on your computer to use the container.

**Starting from [the examples checkout](https://github.com/primitivesystemsdev/examples)?** From a private directory outside the checkout, use local Node 24.24+ on 24.x or 26.15.1+ on 26.x. Replace `/path/to/checkout` with the repository path.

```sh
node "/path/to/checkout/examples/devcontainers/create.mjs"
```

The generator uses the same `--init` as [@primitivesystemsdev/first-worker](https://www.npmjs.com/package/@primitivesystemsdev/first-worker). It refuses to replace an existing folder.

With Docker running, open `first-worker` in VS Code. Review `.devcontainer/devcontainer.json` and the source before you trust the folder. Choose [Dev Containers: Reopen in Container](https://code.visualstudio.com/docs/devcontainers/containers). The first image pull needs network access. You can also use local Node without Docker.

For GitHub Codespaces, the generated folder must be the repository root so GitHub can find `.devcontainer/devcontainer.json`. Check your [Codespaces allowance](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces) before starting one. No cloud workspace is required.

## Save a request

Only for a new request, run this from the project root. If you missed the reply, [check the saved request](#finish-it-in-a-new-terminal) instead.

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

## Keep the CSV outside the workspace

After `saved`, or if you missed that reply, check the existing file in `first-export/`.

```sh
node save-csv.mjs --check november 2026-11 november.csv
```

Expect `verified`. Save and check both leave the worker stopped. Copy `first-export/november.csv` to a private folder on your computer. In a browser codespace, right-click the CSV in Explorer and choose **Download**.

Before discarding the workspace, compare the SHA-256 of the **local copy** with the verified receipt. From the download folder on macOS use `shasum -a 256 november.csv`. On Linux use `sha256sum november.csv`. For the unchanged example expect `0521686ea4ff8ff6890666933705c377ba11b5cbc4a9bc39f91a015d6b43b10e`. If it differs, keep the workspace and check the copy again. The CSV keeps the answer. You still need `first-export.sqlite` to reopen a request.

The worker and tests run offline without packages or credentials. Keep the database and exports private. This is a single-user example. To change the calculation, start with `buildExport` in `first-export/worker.mjs` and use a fresh request ID. See `first-export/README.md` for the retry cases.
