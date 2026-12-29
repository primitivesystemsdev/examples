# Try the CSV worker without a frontend

Try importing 5,001 invoices, including a duplicate in the last row. Use a fresh folder outside an existing app or npm workspace. You need Node 24.24+ on 24.x or 26.15.1+ on 26.x, npm 11 and a private, persistent local disk that supports hard links on macOS or Linux. If an import already started, keep its original folder and [check the saved request](https://github.com/primitivesystemsdev/examples/blob/bdf80ee9f5d75783a28e0a49ed95bb53a9715f96/examples/csv-import-worker/stream/INSTALL.md#verify-the-file).

Create a minimal shadcn project. These settings let the CLI place the files. There is no frontend build.

```sh
mkdir -m 700 invoice-trial &&
cd invoice-trial &&
printf '%s\n' '{"name":"invoice-trial","private":true,"type":"module"}' > package.json &&
printf '%s\n' '{"compilerOptions":{"baseUrl":".","paths":{"@/*":["./*"]}}}' > tsconfig.json &&
printf '%s\n' '{"style":"new-york","tailwind":{"config":"","css":"globals.css","baseColor":"gray","cssVariables":true},"aliases":{"components":"@/components","utils":"@/lib/utils"}}' > components.json
```

Stop if setup fails. From the new folder, preview the [1.9.0 batch worker](https://github.com/primitivesystemsdev/examples/blob/bdf80ee9f5d75783a28e0a49ed95bb53a9715f96/registry.json). The URL bundles all 14 files into one download. npm may download the CLI.

```sh
item='https://primitivesystemsdev.github.io/examples/r/1.9.0/csv-batch-worker.json'
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$item" --dry-run
```

Expect 14 new files and `csv-parse@7.0.3`. If the preview says it would overwrite a file, stop even if the command exits with code 0. With approval, install in the same terminal.

```sh
mkdir -m 700 csv-batch-worker &&
npm_config_save_exact=true npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$item"
```

Review the installed files and lockfile. Try the duplicate check.

```sh
node csv-batch-worker/stream/try.mjs
```

The last invoice repeats the first. The preview catches it before billing and removes its temporary files. To stage your own file, open `csv-batch-worker/README.md` and follow “Stage a new file”.

## If the pinned GitHub source fails to load

If the registry URL fails or shadcn suggests trying an older CLI, keep the current version. Check the app’s files and lockfile first. If an install partially completed, reconcile it before trying again. Keep any existing uploads, queues and billing database in their original folder.

For a fresh install, save [csv-batch-worker.json](https://github.com/primitivesystemsdev/examples/releases/download/registry-v1.9.0/csv-batch-worker.json) to Downloads. The [GitHub Pages copy](https://primitivesystemsdev.github.io/examples/r/1.9.0/csv-batch-worker.json) has the same bytes. In the app root, verify the file before previewing it.

```sh
item="$HOME/Downloads/csv-batch-worker.json"
verify_csv_batch_item() {
  node --input-type=commonjs -e '
    const bytes = require("node:fs").readFileSync(process.argv[1])
    require("node:assert/strict").equal(require("node:crypto").hash("sha256", bytes), process.argv[2])
  ' "$item" dda1199d44a109b2450dfae8fefa48031f967cd48659f1921f1ac26538762cb5
}
verify_csv_batch_item &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$item" --dry-run
```

Expect 14 files and `csv-parse@7.0.3`. Stop on any error or overwrite warning. After approval, use the same shell.

```sh
verify_csv_batch_item &&
mkdir -m 700 csv-batch-worker &&
npm_config_save_exact=true npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$item"
```

The saved item avoids separate GitHub source reads. npm still needs a package source or a populated cache for shadcn and the parser. shadcn can also request color metadata.

After reviewing the files and lockfile, run `node csv-batch-worker/stream/try.mjs` to check for the duplicate.
