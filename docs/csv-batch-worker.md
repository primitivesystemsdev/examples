# Try the CSV worker without a frontend

Recover a lost reply with 501 invoices or [find a duplicate in 5,001 invoices](#install-a-worker-to-keep). Use a fresh folder outside an existing app or npm workspace. You need Node 24.24+ on 24.x or 26.15.1+ on 26.x, npm 11 and a private, persistent local disk that supports hard links on macOS or Linux. If an import already started, keep its original folder and [check the saved request](https://github.com/primitivesystemsdev/examples/blob/registry-v1.10.0/examples/csv-import-worker/stream/INSTALL.md#verify-the-file).

## Will retrying the first batch import invoice 501?

[Download the 501-invoice trial](https://github.com/primitivesystemsdev/examples/releases/tag/invoice-approval-f744523d). Check the ZIP digest on the release page, unpack it in a fresh private folder and follow `START.md`. You can also put these three files together yourself.

- [try-approval.mjs](../examples/csv-import-worker/stream/try-approval.mjs) runs the synthetic import.
- [registry-trial.mjs](../examples/csv-import-worker/stream/registry-trial.mjs) checks the release digest and copies the 15 worker files into a temporary folder.
- [csv-batch-worker.json](https://github.com/primitivesystemsdev/examples/releases/download/registry-v1.10.0/csv-batch-worker.json) contains the [1.10.0 worker](https://github.com/primitivesystemsdev/examples/tree/bacbe6a5a5e4d922fc292d5cbf894988e3cdfc9e/examples/csv-import-worker/stream).

Review the files first. From that folder, install just the parser and run the trial.

```sh
npm install --prefix . --workspaces=false --ignore-scripts --no-save --package-lock=false csv-parse@7.0.3 &&
  node try-approval.mjs --registry
```

The first 500 invoices total 125,250 cents. The trial discards the reply, reviews the upload and repeats `demo:0:500`. Billing stays unchanged. Only `demo:500:501` adds the last 501 cents, bringing the total to 125,751 cents. The trial removes its temporary databases and keeps the parser for another run. It accepts no real invoice file.

## Install a worker to keep

Use a separate fresh folder. Create a minimal shadcn project. These settings let the CLI place the files. There is no frontend build.

```sh
mkdir -m 700 invoice-trial &&
cd invoice-trial &&
printf '%s\n' '{"name":"invoice-trial","private":true,"type":"module"}' > package.json &&
printf '%s\n' '{"compilerOptions":{"baseUrl":".","paths":{"@/*":["./*"]}}}' > tsconfig.json &&
printf '%s\n' '{"style":"new-york","tailwind":{"config":"","css":"globals.css","baseColor":"gray","cssVariables":true},"aliases":{"components":"@/components","utils":"@/lib/utils"}}' > components.json
```

Stop if setup fails. From the new folder, preview the [1.10.0 batch worker](https://github.com/primitivesystemsdev/examples/blob/registry-v1.10.0/registry.json). The 15 files include `stream/approval.mjs` for retrying one approved batch after a lost reply. npm may download the CLI.

```sh
item='https://primitivesystemsdev.github.io/examples/r/1.10.0/csv-batch-worker.json'
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$item" --dry-run
```

Expect 15 new files and `csv-parse@7.0.3`. If the preview says it would overwrite a file, stop even if the command exits with code 0. With approval, install in the same terminal.

```sh
mkdir -m 700 csv-batch-worker &&
npm_config_save_exact=true npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$item"
```

Review the installed files and lockfile. Try the duplicate check.

```sh
node csv-batch-worker/stream/try.mjs
```

The last invoice repeats the first. The preview catches it before billing and removes its temporary files. For your own file, follow “Stage a new file” in `csv-batch-worker/README.md`. If you’re adding [the SvelteKit import page](../examples/own-function/sv/README.md#import-an-invoice-csv), return there before staging. The page saves the request and the operator approves each batch separately.

## Try 501 invoices

Want to see what happens if you lose the reply after invoice 500? Use a fresh trial and an unused `april` ID. With an existing Downloads folder and no file of that name, this creates 501 synthetic invoices worth 125 cents each. It stops if the file already exists.

```sh
node --input-type=module - "$HOME/Downloads/April invoices.csv" <<'JS'
import { writeFileSync } from "node:fs";
const rows = ["invoice_id,amount_cents,note"];
for (let i = 1; i <= 501; i++) rows.push(`APR-${i},125,"April, test"`);
writeFileSync(process.argv[2], rows.join("\n") + "\n", { flag: "wx", mode: 0o600 });
JS
```

Choose one way to save the upload. If you already saved it, skip setup and check the original request.

- [SvelteKit](../examples/own-function/sv/README.md#import-an-invoice-csv) saves it from a private development page.
- [Next.js](../examples/csv-import-worker/stream/next/README.md) leaves the save to an operator and shows progress on request.
- [Terminal or VS Code](../examples/csv-import-worker/stream/README.md#retry-one-approved-batch) lets you review a saved request with the app closed.

After retrying the first approval, check the totals from `invoice-trial/`. This counts every invoice in the trial database.

```sh
node --input-type=module <<'JS'
import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync("csv-batch-worker/billing.sqlite", { readOnly: true });
const totals = db.prepare("SELECT count(*) AS rows, sum(amount_cents) AS cents FROM invoices").get();
db.close();
console.log(totals.rows, "invoices,", totals.cents, "cents");
JS
```

Expect `500 invoices, 62500 cents`. Stop if the totals differ. After a separate approval for `april:500:501`, run the check again. Expect `501 invoices, 62625 cents`.

## If the pinned GitHub source fails to load

If the registry URL fails or shadcn suggests trying an older CLI, keep the current version. Check the app’s files and lockfile first. If an install partially completed, reconcile it before trying again. Keep any existing uploads, queues and billing database in their original folder.

For a fresh install, save [csv-batch-worker.json](https://github.com/primitivesystemsdev/examples/releases/download/registry-v1.10.0/csv-batch-worker.json) to Downloads. The [GitHub Pages copy](https://primitivesystemsdev.github.io/examples/r/1.10.0/csv-batch-worker.json) has the same bytes. In the app root, verify the file before previewing it.

```sh
item="$HOME/Downloads/csv-batch-worker.json"
verify_csv_batch_item() {
  node --input-type=commonjs -e '
    const bytes = require("node:fs").readFileSync(process.argv[1])
    require("node:assert/strict").equal(require("node:crypto").hash("sha256", bytes), process.argv[2])
  ' "$item" 7ae4cfbf7f434285c2d2cdf7aca2186fd0993c122fe31f0f24ed3f08067396d7
}
verify_csv_batch_item &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$item" --dry-run
```

Expect 15 files and `csv-parse@7.0.3`. Stop on any error or overwrite warning. After approval, use the same shell.

```sh
verify_csv_batch_item &&
mkdir -m 700 csv-batch-worker &&
npm_config_save_exact=true npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$item"
```

The saved item avoids separate GitHub source reads. npm still needs a package source or a populated cache for shadcn and the parser. shadcn can also request color metadata.

After reviewing the files and lockfile, run `node csv-batch-worker/stream/try.mjs` to check for the duplicate.
