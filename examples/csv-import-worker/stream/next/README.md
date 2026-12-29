# Check an invoice import from Next.js

If the first 500 invoices commit before the worker saves its checkpoint, the checkpoint can still say zero. Show the person waiting how far the worker has verified. Let the operator review the original approval before doing more work.

This example serves one authorized account and one immutable upload on a self-hosted Node app. The upload has already arrived through your app’s own intake. Keep the original CSV, worker and databases outside the app on the same private, persistent disk. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. The server must be able to start Node processes.

## Review a new upload locally

Use the [shadcn setup](../../../../docs/csv-batch-worker.md) in a separate private folder with the 1.10.0 `csv-batch-worker` item. Check that `stream/approval.mjs` is present. From the installed `csv-batch-worker/`, use a fresh ID and an absolute path to a [supported CSV](../README.md#file-contract). You can [create the 501 sample invoices](../../../../docs/csv-batch-worker.md#try-501-invoices) before continuing.

```sh
export CSV_IMPORT_DIR="$PWD"
export CSV_IMPORT_FILE="$HOME/Downloads/April invoices.csv"
node stream/approval.mjs prepare april "$CSV_IMPORT_FILE"
```

Only use `prepare` for a new file. For an existing upload, keep the original folder, ID and file. Run `node stream/approval.mjs review april "$CSV_IMPORT_FILE"`. Stop on an error, an unexpected total or `imported`. If preparation was interrupted, check the staged file and saved request in the installed README before doing anything else.

## Add one read-only button

Copy [progress.ts](progress.ts) to `app/api/import-progress/progress.ts` and [ImportProgress.tsx](ImportProgress.tsx) beside your authenticated page. Render `<ImportProgress />` there. Configure the original paths and `CSV_IMPORT_OWNER` on the server only. Use the ID of the account allowed to see this upload.

In `app/api/import-progress/route.ts`, adapt the import to your existing authorization check. It must read the session, recheck access to this exact upload and return the authorized account ID or `null`. The handler checks twice because verifying the CSV can take time.

```ts
import { importProgress } from "./progress";
import { authorizedAprilOwner } from "@/lib/access";

export const runtime = "nodejs";
export const GET = importProgress({
  owner: process.env.CSV_IMPORT_OWNER ?? "",
  directory: process.env.CSV_IMPORT_DIR ?? "",
  file: process.env.CSV_IMPORT_FILE ?? "",
  id: "april",
}, authorizedAprilOwner);
```

**Check saved import** sends an empty GET on demand. It runs only the installed helper’s `check` command. The reply contains the status and checkpoint count. On a missing or changed file, a missing receipt or a failed check, stop and verify the original files privately. Keep the operator commands out of the web app.

## Reopen after the first 500

Use one operator and no other importer. After reviewing the whole file, approve just the returned range. For 501 rows the first command would be

```sh
node stream/approval.mjs approve april "$CSV_IMPORT_FILE" april:0:500
```

If the response disappears, review again. With the original approval, retry only `april:0:500`. This can recover its receipt without starting row 501. Reload the page and check again. Expect a checkpoint of 500. Only after a fresh review and separate approval for `april:500:501` may the operator run the final batch. The button then shows 501 imported. Each batch commits separately.
