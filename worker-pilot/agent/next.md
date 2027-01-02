# Finish a 90-second order report after a Next.js tab closes

Reuse a worker that meets the deadline. If `postgres-worker/` exists or a reply went missing, skip setup. Keep the original account, user, database, route, ID and month. In the orders demo, leave the box unchecked and choose **Check report**. Never resubmit to check.

Store each new ID and month server-side for its owner. Next.js queues the request in PostgreSQL and returns 202. You run a separate Node worker against the same primary to check live orders for payment errors. Retries can see newer rows. Keep calculations read-only and well under five minutes. For fixed totals, freeze orders, payments and refunds first and use a separate queue.

## Plan without changing the app

Start in the Next.js 16 TypeScript package serving the signed-in page. Here `app/(dashboard)/reports/page.tsx` is alone in its folder. Use the Node.js runtime with 24.24+ on 24.x and npm 11. With download approval, run First Worker’s read-only layout check.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.96.0 --plan-next-report --json
```

Stop after planning. Reject any error or mismatch. Require one JSON object with `schemaVersion=1`, `stop=true` and `setupAuthorized=false`.

- Exit 0 with `workerStatus="existing"` and `REVIEW_EXISTING_WORKER` means keep the worker and skip setup.
- Exit 2 with `ok=false`, `REFUSED_*` and `REVIEW_BY_HAND` means skip setup and inspect `message`.
- For this layout, consider setup only on exit 0 with `ok=true`, `workerStatus="missing"`, `nextStep="REVIEW_BEFORE_SETUP"` and `code="PLAN_API_REPORTS"`. Expect `app/api/reports/[[...path]]/route.ts`. Check destinations, rewrites, proxies and every `review` item. Reserve `/api/reports` and its children.

## Try the handler

Get explicit approval before creating `postgres-worker/` here.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.96.0 --init --postgres --nextjs --fit-app
```

Stop on errors or changed paths. Review the inactive templates and test code.

```sh
node --test postgres-worker/server/route.test.mjs
```

Expect two tests to pass without Next.js or PostgreSQL.

With approval for dependencies and edits, [connect server access](https://github.com/primitivesystemsdev/examples/blob/39917146eb321488f5b08970f01cb8d3d5099e5a/examples/next-postgres/README.md#connect-report-access) before copying templates. Derive the owner from the session and check permissions on every request. Validate both POSTs against the trusted origin.

[Try one lost reply](https://github.com/primitivesystemsdev/examples/blob/39917146eb321488f5b08970f01cb8d3d5099e5a/examples/next-postgres/README.md#lose-the-reply-on-purpose) on a disposable local PostgreSQL 17 database. In `postgres-worker/server/README.md`, use the “From the ZIP” shell block, then “Set up the local database” through `demo-orders.sql` only. Start once as `demo-alice` in the app. Reopen and confirm **Pending**. With no other jobs or workers, run `node demo.mjs work` from `postgres-worker/server/` in the setup shell. After two seconds, check for **5 checked, 2 to review**.
