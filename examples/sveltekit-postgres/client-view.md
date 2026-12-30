# Add the November screen to SvelteKit

This optional Svelte 5 page saves `november` and checks it after a lost reply. Use it with the default `/reports` endpoint after finishing the [first report](README.md). To recover `first-report`, [confirm the original request](README.md#confirm-the-original-request) instead.

## Install

From the checkout or extracted folder containing `examples/`, set `app` to your SvelteKit project and run this once. It stops if `/november` already exists.

```sh
app=/absolute/path/to/your-app &&
mkdir "$app/src/routes/november" &&
cp examples/sveltekit-postgres/November.svelte "$app/src/routes/november/+page.svelte" &&
cp examples/next-postgres/client.ts "$app/src/routes/november/order-report.ts"
```

The page and client sit together at `/november`, away from the API at `/reports`. Leave the client unchanged. It assumes no base path, rewrites or trailing slash. If type checking rejects the `.ts` import, set `allowImportingTsExtensions` to `true` in `tsconfig.json`.

## Lose a reply and find the report

1. Sign in as the synthetic user and open `/november`. Tick the approval and click **Save report request**.
2. Reload without waiting for the reply. The page sends nothing on load.
3. Click **Check without saving**. It sends the same ID, `november`, and month, `2026-11`, to the confirmation route.
4. If the request is pending, run `node postgres-worker/server/demo.mjs work` once from the app root with the same local database settings. This picks the oldest available job. The button unlocks after `Retry-After`. Click it again. The page never polls.
5. With the supplied `demo-alice` orders, expect 5 checked, 2 to review, 2,599 cents overpaid and 2,500 cents underpaid.

Saving locks after either button is used. A reload shows both choices again, so check first if you may have saved before. If nothing is visible, the save may still be arriving. Wait and check again before approving another attempt. The server treats the same owner, ID and month as one request.

After 15 seconds without a reply, the page shows an unclear result and offers only the check. It shows counts and totals, never individual orders. The API reply still contains order details, visible in browser developer tools.

## Use one synthetic user

Have the server map the demo session to one dedicated user, `demo-alice`. Never accept an owner from the page or use a real account. Everyone signed in as that user shares the same `november` request.

- **Log out with a full page load.** Use a plain form post without `use:enhance`. The page can’t detect an account change made in place or in another tab.
- **Leaving doesn’t cancel a save.** Navigation and logout only stop this page from showing the reply. Return as the same user and check.
- **Switching users hides the request.** A different owner sees no saved report, even if the original exists.
