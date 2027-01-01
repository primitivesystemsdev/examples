# Download an approved PDF in Next.js

The customer closed the tab. Let them reopen the same statement on their
account page. **Check statement** makes one authenticated GET. It never
creates a job. A pending reply can pass `response.ok`, so **Save PDF**
appears only after the file arrives.

**Already requested a statement?** Keep its account, revision and receipt.
If a save or submission is uncertain, reconcile the original attempt first.
An edited invoice, new billing row or later price belongs to a different
revision.

## Try it without an account

From the folder containing this file, run the two test files with Node
24.24+ on 24.x or 26.15.1+ on 26.x.

```sh
node --test status.test.mjs pickup-button.test.mjs
```

Expect 16 passing tests. They use simulated HTTP and browser controls. No
network, database, PDF library or API key is required.

**Want a PDF to open?** The [standalone download](https://github.com/primitivesystemsdev/examples/releases/tag/statement-button-cfba2bea)
includes the Next.js GET route, PostgreSQL example and a 50-page PDF demo.
It uses a simulated Primitive response. Verify the ZIP before extracting
it. Setup downloads seven packages. Run `node demo.mjs --save` in the
extracted folder to create `statements.pdf`. No hosted job is needed.

## Connect your account page

Use a TypeScript Next.js app with React 19. Keep `StatementDownload.tsx`,
`pickup-button.mjs`, `pickup-button.d.mts` and `status.mjs` together. From a
sibling client component, pass the approved identifiers from the app.

```tsx
import { StatementDownload } from "./StatementDownload";

<StatementDownload
  sessionKey={signedIn ? signInGeneration : null}
  account="AC-00102"
  revision="r1"
/>
```

Use a new **nonsecret string** for `signInGeneration` each time someone
signs in, including the same user signing in again. Never pass a cookie,
access token or session ID. On logout, expiry or an account switch, remove
the control or pass `null` immediately, outside a deferred transition.
The server must check access on every request. Clearing a link cannot
recall a copy already saved to the device.

If the browser restores the page from its back/forward cache, the control
drops any previous link or pending check. Choose **Check statement** again
to fetch the same revision with a fresh access check.

The sample uses `GET /api/statements/AC-00102/r1/pdf` on the app’s own
origin. Pass `basePath="/portal"` if the app is mounted there. Account
codes must match `AC-` and five digits. Revision IDs use 1–64 ASCII
letters, digits, underscores or hyphens.

## What the server must do

Resolve the current viewer from the session. Check their access to every
page just before delivery. Verify the saved revision, run, file and digest
on the server. Use `Cache-Control: private, no-store`. The browser checks
the file type, length and PDF markers. It cannot prove who owns the file.

| Reply | What the customer can do |
| --- | --- |
| 200, `application/pdf`, at most 256 KiB | Save the file within one minute. |
| 202 | Wait and check the same revision again. |
| 401 or sign-in redirect | Sign in again and reopen the statement. |
| 404 | Check the account and access. No file is offered. |
| 409, 410 or 503 | Keep the original request. Ask the operator to check the receipt, expiration or read failure. |

Before shipping, change a billing row after approval. Reopening the same
revision should return the same bytes. Then revoke access during pickup.
The response must contain no PDF.
