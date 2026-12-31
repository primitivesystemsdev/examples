# Make a PDF from approved warehouse charges

Use this when billing already approves one row of unit counts per site.
The sample renderer uses fixed example rates and marks the PDF as sample data.

**Already requested a PDF?** GET the original account and revision URL with
the signed-in session. Don't repeat approval or POST to check a missing reply.

## Try a correction in memory

Use the full examples checkout. The standalone shared worker ZIP has the
PostgreSQL trial but omits this optional billing adapter and PGlite.

```sh
cd examples/statement-pdf &&
npm ci --omit=dev --ignore-scripts --no-audit --no-fund &&
npm --prefix postgres ci --ignore-scripts --no-audit --no-fund &&
node --test postgres/billing.test.mjs
```

The [fixture](../postgres/billing.test.mjs) includes another account with the
same revision and site code. It discards the POST reply, copies a correction
as `r2`, then checks the exact `r1` PDF twice. Revoking one site blocks the
whole file. Only one queue row gets processed.

## Copy the approved rows once

Map your table or view to `billing.approved_usage` in [billing.mjs](billing.mjs).
Select the **whole** approved revision, independent of viewer permissions.
Use text columns `account`, `revision`, `month` and `code`, and integers
`page`, `received`, `picked` and `returns`. Preserve the approved page order
from 1 through 16 at most. The [schema](../postgres/schema.sql) enforces
unique sites and pages, valid codes and unit counts.

In the app's approval transaction, after authorizing and freezing the source
rows, use the same connected client and the totals from that approval.
The approval role needs to read the source and insert the header and pages.

```js
import { copyApprovedPages } from "./billing.mjs";

await copyApprovedPages(client, { account, revision, month, pageCount });
```

Roll back on error. For a lost commit reply, reconcile the original approval
in your app before continuing. A correction needs a new revision. Keep site
permissions separate. Copying pages neither grants access nor starts a job.
After commit, use [the authenticated route](README.md#use-your-apps-session)
for the user's explicit request and subsequent GETs.
