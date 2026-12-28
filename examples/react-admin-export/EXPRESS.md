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
