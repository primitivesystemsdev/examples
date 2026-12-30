# Recover the November report after switching organizations

Alice starts the report in North. The reply disappears and she switches to South. Can she check North’s report from the other dashboard?

From this examples checkout with Node 24.24+ on 24.x or 26.15.1+ on 26.x, run

```sh
node --test examples/next-postgres/next-forge/report-access.test.mjs
```

The test drops the 202, checks the saved month and processes two orders. The wrong organization, another user and a revoked grant all get 401. Back in North with permission, Alice sees a 200-cent shortfall. One request was saved. The test uses the report route and worker with a simulated session, an in-memory SQLite grant and a PostgreSQL queue double. No install, account or server is needed.

## Connect a disposable next-forge dashboard

Use an existing test setup matching [next-forge’s signed-in page](https://github.com/vercel/next-forge/blob/f189de79ceef7c1ef69f61f12e272f99b4cdb699/apps/app/app/%28authenticated%29/page.tsx). Its layout wraps the page. The separate `/reports` route has to check access itself.

**Already have a worker or request?** Keep the original package, account, route and database. Use only [Check report](../README.md#check-an-existing-report-in-your-app).

From the next-forge root, choose the package serving the signed-in page. Its sibling API package also passes the layout check. Use your examples checkout’s absolute path.

```sh
cd apps/app &&
node "/absolute/path/to/checkout/examples/next-postgres/plan-route.mjs" --json
```

For this layout expect `PLAN_REPORTS`, `workerStatus: "missing"` and `lib/report-access.ts`. Stop on error, refusal or different paths. Planning never grants permission to set up a worker.

1. For a new worker with separate approval, follow the [fitted templates and handler test](../README.md#add-one-app-router-route) from this package. Use `pg@8.23.1` and `@types/pg` in the app. Keep its Prisma client separate. Use [the local setup](../../postgres-worker/README.md#set-up-the-local-database) through `demo-orders.sql` only, with `PGHOST=127.0.0.1` and `PGDATABASE=primitive_worker_demo`. Use the same local port and database role in both processes. Skip the CLI submission.
2. In that fresh database, run [demo-access.sql](demo-access.sql) once. Grant just one test organization and user access to the synthetic orders. Substitute their Clerk IDs for both placeholders. Never reassign this grant or use customer data.

```sql
INSERT INTO primitive_reports.demo_access (owner, org_id, user_id)
VALUES ('demo-alice', 'org_test', 'user_test');
```

3. Copy [report-access.ts](report-access.ts) to `apps/app/lib/report-access.ts` only if free. It uses [the starter’s server auth](https://github.com/vercel/next-forge/blob/f189de79ceef7c1ef69f61f12e272f99b4cdb699/packages/auth/server.ts), the grant and a loopback pool. Keep the proxy, route and origin checks. Use `http://localhost:3000`. Place the three reviewed templates at the printed destinations only if free.
4. Add this client component as `apps/app/app/(authenticated)/TeamReport.tsx`. Import and render `<TeamReport />` from the adjacent `page.tsx`.

```tsx
"use client";

import { useAuth } from "@repo/auth/client";
import { NovemberReport } from "../NovemberReport";

export function TeamReport() {
  const { isLoaded, orgId, userId } = useAuth();
  if (!isLoaded || !orgId || !userId) return null;
  return <NovemberReport viewKey={JSON.stringify([orgId, userId])} />;
}
```

The component only checks. For the [first save on an empty demo queue](../README.md#lose-the-reply-on-purpose), add `demoStartFor='["org_test","user_test"]'` to `NovemberReport` with the same two fixed test IDs. Never derive that prop from the viewer. Start once and remove the prop. Switch organizations and check again. Return to the original organization to confirm `next-november` for `2026-11`.

Only if that request is pending, it’s the sole waiting job and no worker is running, run `node demo.mjs work` in `postgres-worker/server/`. Wait two seconds and check again. The full SQL fixture gives **5 checked, 2 to review**. Set `enabled = false` on the grant to deny future reads. This demo refuses production use. In a real app, check live membership and report permission on every call and scope each order query to the authorized owner.
