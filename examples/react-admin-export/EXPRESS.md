# Use the React-admin export in an Express 5 app

**Lost a reply or reopened the tab?** Sign into the original account and restore the same month and ID sort. Choose **Check export**. November descending reads `GET /reports/exports/posts-2026-11-DESC`. If the save is uncertain, keep the original queue and check the account, filters and deployment before requesting anything else.

The [monthly Express router](../express-export/README.md) accepts a PUT with a month and serves a separate file. React-admin uses an empty POST and gets the complete CSV in a JSON response. Mount these reports under `/reports` so both can run in the same app.

## Server

Use the [React-admin worker setup](README.md#wire-it-into-an-app) through the step that creates `first-job/`. For an existing queue keep the original directory. Put [express.mjs](express.mjs) beside [route.mjs](route.mjs) on the server. Replace the generic Fetch mount with this one, before body parsers.

```js
import { postReports } from "./express.mjs";

app.use("/reports", requireUser, limitReports, checkCsrfOnWrites,
  postReports(async (req, action, month) => {
    const user = await readCurrentSession(req);
    if (!user || !await canExportPublishedPosts(user, action, month)) return null;
    return { owner: user.accountKey, view: user.reportView };
  }));
```

Supply your app's middleware, session reader and permission check. Recheck the active session and access to the requested month for every `save` and `read`. Use a stable tenant-scoped account key of 1–32 letters, digits, underscores or hyphens.

Expose a separate public `reportView` label in your app's signed-in state. Change it on every sign-in and account switch. The server compares it with `X-Report-View` to detect an outdated tab. Only the server session establishes identity. Never send a session token or cookie value as this label.

## Client

Keep [express-provider.mjs](express-provider.mjs) beside [provider.mjs](provider.mjs). Build a new provider and remount the list whenever the view changes.

```js
import { reportMethods } from "./express-provider.mjs";

const provider = {
  ...baseProvider,
  ...reportMethods(authenticatedFetch, () => sessionStore.getSnapshot()?.reportView),
};
```

Use a live store reader so an old callback can see a switch. Your Fetch wrapper should preserve the supplied headers, add your CSRF header, return the raw Response even for HTTP errors and never retry a POST.

Use [PostActions](README.md#wire-it-into-an-app) unchanged. Request a new report once. A dropped POST reply triggers one GET in the same view. If the account changes, the prior save may still exist. Late results are discarded. Return to the original account and check the same ID. A different filter or sort after a restart can find a different report.

The sample generates 1,001 synthetic published posts. It supports October and November 2026 ordered by ID. Use the React-admin worker for a confirmed pending report. The monthly worker and the Vite starter's fixed November download use different queues.

## Try recovery over local HTTP

The optional [Express check](express.check.mjs) covers the provider used by both the React-admin and MUI examples. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. Run it from your app or a throwaway checkout where Express 5 is already installed. Replace the path with your copy of this repository.

```sh
node /path/to/repository/examples/react-admin-export/express.check.mjs
```

Expected output

```text
Express 5: 1 POST, 4 GETs. Recovered 1,001 rows after losing both replies.
```

The check mounts `postReports` in a real Express app on a random `127.0.0.1` port. It discards the POST reply and the automatic GET reply, then switches accounts. The second account cannot find the report. Returning to the original account with a new `reportView` finds it using only GET. A real worker completes that report, leaves another account's report pending, and the check compares every CSV row.

All data and sessions are synthetic. The check does not load your app or test its sign-in, permissions, CSRF protection, rate limits or rendered UI. It closes the listener and removes its own temporary queue on success or failure. Stopping it with Ctrl-C can leave a `posts-express-*` folder in your system's temporary directory.

## Check a 100,000-row monthly CSV

The posts example returns the CSV in JSON. The [monthly Express worker](../express-export/README.md#find-an-export-from-another-device) keeps 2,377,880 bytes in SQLite for November 2026 and returns a small receipt. Use this separate example when the result exceeds the posts worker’s 256 KiB limit. This sample uses synthetic monthly totals. Keep existing posts requests in their original queue.

Try the [download check](monthly.test.mjs) from the repository root with Node 24.24+ on 24.x or 26.15.1+ on 26.x. It uses the real CSV calculation and in-memory responses. No server or account is needed.

```sh
node --test examples/react-admin-export/monthly.test.mjs
```

For a new monthly export, set `{ history: true }` on the [authenticated Express router](../express-export/README.md#mount-the-router) **before** saving the request. The standalone demo has history off. Keep the original request key for older exports saved without history. Lost a reply? Sign in to the original account and select the saved entry from `GET /exports`. Keep its `ref` and `month` together. A month alone can match several reports. Never PUT again to check.

Add [monthly.mjs](monthly.mjs) to the browser app. Use the same live view reader and Fetch wrapper as above. Rebuild the provider when the view changes.

```js
import { downloadCSV } from "react-admin";
import { monthlyDownloads } from "./monthly.mjs";

const provider = {
  ...baseProvider,
  ...monthlyDownloads(authenticatedFetch, () => sessionStore.getSnapshot()?.reportView, downloadCSV),
};
```

In the selected row’s click handler, call `await provider.downloadMonthlyExport(entry)`. For `pending`, check again after the worker finishes. For `download-started`, show the returned `rows`, `bytes` and `sha256` alongside the month. On failure, check the original account and receipt. This action only sends GET requests.

Use HTTPS or localhost. The helper checks the byte count and SHA-256 before passing UTF-8 text to React-admin. It cannot tell if the browser saved the file. This example buffers the download and caps it at 4 MiB. For a larger report, use a private streaming download.
