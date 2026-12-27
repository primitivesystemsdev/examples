# Run an orders report after a T3 request returns 202

**Already sent it?** Sign in as the original user, keep the same database and
choose **Check report**. In the client, `await orderReport(id, month).confirm()`
sends a read-only POST to `/api/reports/requests/confirm`. Use the original ID
and month. A GET by ID alone cannot confirm the month. Skip setup and never
save again to recover a lost reply.

This example keeps your `/reports` page. A [Next.js route](route.ts) checks
the T3 session and an explicit grant with Drizzle. The [separate worker](../postgres-worker/README.md)
reads the owner's orders when it runs and stores a small result in PostgreSQL.
If you already have a queue, keep it.

## Start in a disposable test app

Use [create-t3-app 7.40.0](https://www.npmjs.com/package/create-t3-app/v/7.40.0)
with TypeScript, App Router, NextAuth, PostgreSQL, Drizzle and the default
`~/` alias. This targets Next.js 15 with `src/app` and T3's
[session callback](https://github.com/t3-oss/create-t3-app/blob/4709861f7e67a15564c0460c13e7b4b6cfcae40d/cli/template/extras/src/server/auth/config/with-drizzle.ts)
that returns `session.user.id`. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x.

Start with working sign-in and a passing `npm run typecheck`. If T3's
auth config already fails on `adapter.linkAccount`, check `npm ls @auth/core`.
The tested `next-auth@5.0.0-beta.25` and `@auth/drizzle-adapter@1.7.2` both
use `@auth/core@0.37.2`.

Use a fresh local PostgreSQL 17 database called `primitive_worker_demo`
with only the T3 test tables and a test login. Use separate, unprivileged
app and worker roles. Point T3's server-side `DATABASE_URL` and the local
`psql` and worker settings at that same primary.
Set `REPORT_ORIGIN` on the server to the exact browser origin, such as
`http://localhost:3000`, without a trailing slash. Restart after changes.

## Add the route

From the T3 app root, set `recipe` to the absolute path of this example.
Review [the route](route.ts) and [grants](grants.sql). Stop on any existing
queue, file, symlink, rewrite or route conflict. Reserve `/api/reports`
and its children. Use the standard base path and no trailing slash.

T3 already uses postgres.js. The queue needs a separate `pg.Pool` on the
same database. With permission, use npm 11 and Bash or Zsh.

```sh
npm install --workspaces=false --ignore-scripts --save-exact pg@8.23.1 &&
npm install --workspaces=false --ignore-scripts --save-dev --save-exact @types/pg@8.23.1 @primitivesystemsdev/first-worker@0.44.0
```

Use the generated client and panel with the T3 route. Leave the generated
root-`app/` route template unused. Stop on any error.

```sh
(
  set -euC
  test -f "${recipe:?}/route.ts"
  test -d src/app
  test -f src/server/auth/index.ts
  for dest in postgres-worker src/app/api/reports src/app/NovemberReport.tsx src/lib/order-report.ts; do
    test ! -e "$dest"
    test ! -L "$dest"
  done
  ./node_modules/.bin/primitive-first-worker --init --postgres --nextjs
  next=postgres-worker/nextjs
  grep -q 'export const reportPath:' "$next/client.ts.template"
  mkdir -p 'src/app/api/reports/[[...path]]' src/lib
  cat "$recipe/route.ts" > 'src/app/api/reports/[[...path]]/route.ts'
  sed 's| = "/reports";| = "/api/reports";|' "$next/client.ts.template" > src/lib/order-report.ts
  cat "$next/NovemberReport.tsx.template" > src/app/NovemberReport.tsx
  npm run typecheck
)
```

## Grant one test user access

From the same app root, set `PGHOST` to the local socket directory or
`127.0.0.1` and `PGDATABASE=primitive_worker_demo` in the environment.
Check the database and user table first. The app named `warehouse` generates
`warehouse_user`. Check your actual prefix in `src/server/db/schema.ts`.
Set `viewer` to your test user's ID, never a token or an email.

Run once as the local database administrator. Stop if the worker schema
already exists. Replace the table and role names below. The app needs
read-only access to grants. Only an administrator should change them.

```sh
test "$PGDATABASE" = primitive_worker_demo && test -n "$PGHOST" &&
test -n "$viewer" && test -f "$recipe/grants.sql" &&
psql -X -v ON_ERROR_STOP=1 -f postgres-worker/server/schema.sql &&
psql -X -v ON_ERROR_STOP=1 -f postgres-worker/server/demo-orders.sql &&
psql -X -v ON_ERROR_STOP=1 -v users_table=warehouse_user \
  -v app_role=t3_app -v worker_role=t3_worker -f "$recipe/grants.sql" &&
psql -X -v ON_ERROR_STOP=1 -v viewer="${viewer:?}" <<'SQL'
INSERT INTO primitive_reports.report_grants (user_id, owner, enabled)
VALUES (:'viewer', 'demo-alice', true);
SQL
```

Expect `INSERT 0 1`. Each test user maps to at most one owner. Never reuse
an owner key for a different user, even after account deletion.

## Check from a signed-in page

Create `src/app/report-test/page.tsx` only if the path is free. Replace
`TEST_USER_ID` with the non-secret test ID you granted above. The session
supplies the view key. A change in session expiry remounts the panel.
The API checks the grant on every request.

```tsx
import { NovemberReport } from "~/app/NovemberReport";
import { auth } from "~/server/auth";

export default async function ReportTest() {
  if (process.env.NODE_ENV !== "development") return null;
  const session = await auth();
  if (!session || session.user?.id !== "TEST_USER_ID") return null;
  return <NovemberReport key={session.expires} viewKey={session.user.id} />;
}
```

Run `npm run typecheck`, then `npm run dev`. Open `/report-test` as that
user. The page only offers **Check report**. Reload on account changes.

1. **Fresh demo only**, with an empty queue, add the literal prop
   `demoStartFor="TEST_USER_ID"` to `NovemberReport` using the same fixed
   test ID. Never pass the current viewer dynamically. Tick the box and
   choose **Start report** once. The panel hides the successful reply.
2. Remove `demoStartFor`, reload and choose **Check report**. Only if this
   is the sole pending job and no worker is running, run
   `(cd postgres-worker/server && PGUSER=t3_worker node demo.mjs work)`
   with your worker role and the same local database settings. The CLI's
   submit, confirm and status commands use a different ID (`november`).
3. Wait two seconds and check again. Expect **5 checked, 2 to review** for
   `next-november` and `2026-11`. Stop on failure or conflict. For missing
   or unknown, check the original account, grant and database first.

Disabling a grant blocks future reads and saves. It does not cancel a saved
job. Live rows can change before pickup. Keep this calculation read-only
and well under the five-minute lease.
