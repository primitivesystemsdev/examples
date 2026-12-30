# Who can open a finished stock report?

Alex can run a stocktake. A worker finishes it after Alex closes the tab. What happens if Alex
comes back with a different role, or loses access while Fastify is reading the result?

**Already saved a real request?** Reopen the original app and use its read route for that
report. Check with the same account and revision. A 404 can mean access has changed.
Keep the original queue and skip setup.

## Run the local example

Use Node 24.24+ on 24.x and npm 11. From this directory, review the lockfile and the
demo, then install the pinned packages. The test and demo use separate disposable queues.

```sh
npm ci --workspaces=false --ignore-scripts --no-audit --no-fund &&
node --test test/report.test.ts &&
node src/demo.ts
```

After installation the demo runs offline. Fastify injects requests without opening a port. The
Permit Node SDK calls an in-memory decision fixture through its Axios adapter. It uses no API key
or live policy. Each run creates a private temporary SQLite queue, starts one worker process and
removes the directory at the end. The three stock rows are synthetic.

| Step | What to expect |
| --- | --- |
| Reader tries to save | 404. A reader lacks `run`. |
| Analyst saves and loses the reply | A fresh Fastify instance checks with GET and finds the pending job (202). |
| Worker finishes and Alex becomes a reader | GET returns 200 and a count of 2. Item names stay on the server. |
| Read access ends during retrieval | The second permission check returns 404 before any result leaves the route. |
| Alex still has no role | GET returns 404. |
| Read access returns | GET shows the same count without another POST or worker run. |

[The access check](src/access.ts) asks Permit for `read` on every lookup and also `run` on save.
[The demo](src/demo.ts) discards the save response. It checks the same request before starting the
worker with the exact approved bytes. [The fixture](src/policy.ts) changes the role between decisions
to make revocation reproducible. This tests the application's behavior with known decisions.
Verify your policy separately against your own policy decision point (PDP).

## Use an existing Permit environment

In a test tenant, use a `report` resource with `read` and `run` actions. Give an analyst both actions,
a reader just `read`, and use a test user whose other roles grant neither action. Check each role in
turn after the PDP has synced. Load the environment key and trusted PDP URL from the app's
server-side configuration. Keep the key out of browser code and version control. This optional step sends permission checks to that PDP.

For a new app on one persistent host, review [the calculation](src/report.mts) and generate its
handler once in a fresh private project with the same package imports, dependencies,
`src/access.ts` and `src/report.mts` in place.

```sh
node node_modules/.bin/primitive-first-worker --init --from './src/report.mts#stockReport'
```

Keep `first-job/` private and outside version control. In your authenticated Fastify scope, use the
generated handler and [the access adapter](src/access.ts). Supply your own `app` and
`loadApprovedStocktake`. Use this pattern in a server module at the project root.

```ts
import firstWorker from '@primitivesystemsdev/first-worker/fastify';
import { Permit } from 'permitio';
import { createJobHandler } from './first-job/route.mjs';
import { reportAccess, selectResult } from '#src/access';

const { PERMIT_API_KEY: token, PERMIT_PDP_URL: pdp } = process.env;
if (!token || !pdp) throw new Error('Configure the Permit environment and PDP');
const permit = new Permit({ token, pdp, throwOnError: true });

app.register(firstWorker, {
  prefix: '/stock',
  createJobHandler,
  lookup: reportAccess(permit, loadApprovedStocktake),
  selectResult,
});
```

To verify the policy separately, call
`await permit.check('alex', 'read', { type: 'report', tenant: 'shop' })` and repeat for `'run'` using
the keys from your test environment. An analyst should pass both checks. A reader should pass only
the first. After revocation both should return false.

On **every** call, `loadApprovedStocktake(request, action)` must validate the current session,
tenant membership, ownership and approved revision. On `save`, also verify explicit approval and
CSRF protection. Return `null` on denial. Otherwise return the server's `{ user, tenant, key, input }`
with Permit user and tenant keys, a globally unique job key for that owner and revision, and the
exact approved JSON bytes in a Buffer. Never accept those values from the caller. Keep the demo's
fixed identity out of the app.

A bodyless POST to `/stock/report` saves. After a lost reply, use a bodyless GET to that same route.
A trusted operator can run a confirmed pending job once from the project root with
`node first-job/worker.mjs work-checked "$JOB_KEY" < approved-snapshot.json`, using the same stored
key and exact file bytes. GET again to read. A 404 withholds access. On a conflict or unknown
outcome, check the original record before taking further action. Changing roles controls access to
the result. It does not cancel approved work.
