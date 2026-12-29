# Generate a client for a CSV export

[openapi.json](openapi.json) describes the three key-based routes in [exports.mjs](exports.mjs) mounted at `/exports`. A 202 means SQLite holds the request. A separate worker still has to build the CSV.

## Try the three requests locally

Give the file to an OpenAPI 3.1 generator. For example, Insomnia 13.3+ has a [local Scratch Pad](https://developer.konghq.com/insomnia/storage/#scratch-pad) that needs no login or cloud upload. Choose [Import → File](https://developer.konghq.com/how-to/import-an-api-spec/), select `openapi.json`, then **Scan** and **Import**. In the collection’s Spec tab, choose [Generate → Requests](https://developer.konghq.com/how-to/generate-requests-from-an-api-spec/).

Use the [local demo](README.md#keep-the-worker) with npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Every caller shares one demo identity. Use synthetic data only. Start in a fresh checkout without an existing `first-export` directory.

```sh
cd examples/express-export &&
npm ci --ignore-scripts &&
npm run starter &&
node server.mjs
```

1. The spec uses a relative server URL. Set the client’s base URL to the printed origin including its port, leaving off `/exports/november`. Set `key` to `november` throughout.
2. **saveExport** — Send `PUT /exports/november` with `Content-Type: application/json` and `{"month":"2026-11"}`. Expect 202, `Location: /exports/november` and `{"status":"pending","month":"2026-11"}`.
3. Stop Express with Ctrl+C. Run `npm run finish-november` in the same directory, then `node server.mjs`. Update the origin in your client if the port changed.
4. **getExport** — Send `GET /exports/november`. Expect 200, `status: succeeded`, 100,000 rows and 2,377,880 bytes. Even pending exports return 200 here.
5. **downloadExport** — Send `GET /exports/november/file`. Compare the CSV’s raw byte count and SHA-256 with the receipt. A pending file returns 409. Missing or inconsistent stored bytes return 500.

### Use a .http editor after a restart

In VS Code REST Client or JetBrains HTTP Client, open [november-status.http](november-status.http) to check or download a saved export. Use [november-save.http](november-save.http) only for a brand-new synthetic request.

To return to a saved export, start at the root of the original checkout.

```sh
cd examples/express-export &&
test -f first-export/first-export.sqlite &&
node server.mjs
```

If the file check fails or the server asks you to set up the worker, stop and find the original folder. Keep the database and any journal files together.

1. Replace every port `0` in the file you use with the newly printed port. Update it after each restart.
2. Send only the status GET. Pending exports also return 200. Check that `month` matches your original input, `2026-11`, then read `status`.
3. For `pending`, [finish November](#try-the-three-requests-locally) separately when ready. Check again on the new port. For `succeeded`, send the file GET and compare the byte count and SHA-256 with the receipt. For anything else, use the [recovery table](#recover-after-a-lost-reply).

## Recover after a lost reply

If you enabled [account history](README.md#find-an-export-from-another-device) before saving, a signed-in user can also find an export without the key. Those optional read routes are outside this contract.

Keep the key and month in the signed-in user’s export history before sending PUT. After a lost reply or restart, use the same account and database. Check the key with GET first, as [the form](export-button.mjs) does.

| Status check | Next step |
| --- | --- |
| 200, matching month | Check again later if pending. Download if succeeded. |
| 200, different month | Stop. This key belongs to another export. |
| 404 | The original save is unconfirmed. Check the account, key and database. Only repeat the same PUT if starting new work is acceptable. |
| 401 | Sign in as the original user and check again. |
| 403 | The [permission check](README.md#mount-the-router) denied access. After access is restored, GET the original key without submitting again. |
| 500 | Stop. Keep the key, month and database. Check for an incomplete restore before running a worker or retrying. |
| 503 | Wait at least the `Retry-After` seconds before checking again. |
| No reply | Keep the key and month. Check again later. |

The worker saves the CSV, row count, byte count and SHA-256 together. If a restore leaves some of those fields missing and others present, a matching PUT, status check or download returns 500. Recover a consistent database and check the original key with GET. Do not submit again to repair the row.

A repeated PUT returns 202 while pending and 200 after completion. Both include `Location`. A different month returns 409 without changing the export. Using a new key or reusing one after deleting its row starts new work.

## In your app

Mount the router after authentication. Set `req.user.id` from a stable verified identity including the tenant if needed, never from the body. Supply your app’s credentials in the client. The spec defines no authentication scheme. Another user’s export looks like an unknown key.

- Keep status codes, `Location` and `Retry-After` accessible. Pending responses have no retry delay. See [poll.mjs](poll.mjs) for bounded checks.
- Fix the request for 400, 413 or 415. Errors can be plain text or HTML. Unexpected errors can return 500 on any route.
- The spec covers unconditional GET and PUT. It omits implicit HEAD and conditional 304 responses.
