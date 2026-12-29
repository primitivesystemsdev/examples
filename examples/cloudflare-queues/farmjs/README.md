# Run a Farm.js inventory report on Cloudflare Queues

A shop wants to know how often 300 units sell out in 100,000 simulated months.
The Farm.js app saves one approved revision in D1 and sends its ID. A separate
[consumer Worker](../worker.mjs) runs up to 25,000 trials per delivery. The app
can lose the first reply and still look up the original report.

Use this when the caller needs a short response and the calculation belongs in a
queue. [Measure the inline calculation first](../README.md#do-you-need-a-queue).
This adapter handles only the local inventory calculation. No Primitive key or
hosted job is involved.

## Try both failure cases offline

In a full checkout with Node 24.24.0, run

```sh
node --test examples/cloudflare-queues/farmjs/integration.test.mjs
```

The tests simulate the Farm.js registration boundary and Cloudflare bindings.
They use SQLite, the actual producer and the consumer. They exercise both a lost
reply after a send and a lost message before delivery. The second case stays
waiting until an explicit requeue. No install or account is needed.

## Connect a private development app

Use a Farm.js app with the [custom jobs runtime](https://github.com/farming-labs/farm.js/blob/7f902b1521cffe7b68ca2bb2eed79393307e7f51/docs/src/app/docs/integrations/jobs/page.md#write-a-runtime)
and the [Cloudflare Workers target](https://github.com/farming-labs/farm.js/blob/7f902b1521cffe7b68ca2bb2eed79393307e7f51/docs/src/app/docs/deployment/page.md#cloudflare-bindings).
Use matching `@farm.js/jobs` and `@farm.js/core` packages. The example uses
[0.2.20](https://github.com/farming-labs/farm.js/releases/tag/v0.2.20).
This is an app-specific example for one task. It doesn't implement a general
Farm.js queue runtime.

1. Use [schema.sql](../schema.sql) in a fresh private D1 database. Bind it as
   `DB` in both the app and the separate consumer. Bind `REPORTS` to the same
   queue as a producer in both. Only the consumer subscribes to it. It sends
   its own continuation messages. See [queue settings](../README.md#connect-your-producer).
2. Use [worker.mjs](../worker.mjs) with [hosted.mjs](../hosted.mjs) as the
   consumer entry and its import. Leave the hosted options unset.
3. In the Farm.js app, put `producer.mjs`, `worker.mjs` and `hosted.mjs` in
   `src/queue/`. Copy [integration.ts](integration.ts), [runtime.mjs](runtime.mjs) and
   [runtime.d.mts](runtime.d.mts) to `src/queue/farmjs/`.
   Use TypeScript with `allowImportingTsExtensions` and the Wrangler binding types.

In `src/lib/integrations.ts`, register the integration. This single-store demo
allows exactly one synthetic revision in an isolated project. The bindings load
when the server calls a job, so the configuration can load in Node.

```ts
import * as farm from "@farm.js/jobs";
import { inventoryJobs } from "../queue/farmjs/integration.ts";

export const sample = Object.freeze({ id: "a".repeat(32), owner: "demo-shop", stock: 300 });

export const appIntegrations = {
  jobs: inventoryJobs(
    farm,
    async () => (await import("cloudflare:workers")).env,
    async (id) => id === sample.id ? sample : null,
  ),
} as const;

export type AppIntegrations = typeof appIntegrations;
```

Mount `integrations: appIntegrations` in `farm.config.ts`. Farm.js Jobs 0.2.20
generates task routes and rejects HTTP requests to them by default. Leave the
`authorize` option on `jobs()` unset. The lookup above checks the saved revision.
It doesn't authenticate the person asking for it.

## Start once, then read

In `src/lib/report.server.ts`, pass the integrations to the server client for
in-process dispatch. Check the current session before each operation.

```ts
import { createIntegrations } from "@farm.js/core/client";
import { appIntegrations, sample } from "./integrations.ts";

export function reportServer(currentSession: () => Promise<{ owner: string } | null>) {
  const { api } = createIntegrations(appIntegrations, {}, {
    fetch: async () => { throw Error("Expected in-process dispatch"); },
  });

  async function requireOwner() {
    const session = await currentSession();
    if (session?.owner !== sample.owner) throw Error("Report unavailable");
  }

  return {
    async startApproved() {
      await requireOwner();
      return api.jobs.inventory.trigger({ body: { id: sample.id } });
    },
    async status() {
      await requireOwner();
      return api.jobs.inventory.status({ query: { handleId: sample.id } });
    },
  };
}
```

For each server request, pass a callback that verifies that request's session
with your app's auth service. Never store the current user in a module variable.
Call `reportServer(currentSession).startApproved()` only after approval. If the
reply is lost, call `reportServer(currentSession).status()` on the next request.
The handle is the original saved ID.

For real reports, replace the fixed sample with a server-saved approval. Load
it again on every operation and check access before returning the revision.
Return `null` from the lookup if access was withdrawn. Assign each approval a
fresh 32-character lowercase hex ID. Keep owner and stock server-side.
Never reuse an ID, even after revocation.

Expect 49,415 stockouts and a shortfall of 1,319,085 units. A waiting row proves
that D1 saved the input. The message might still be in flight. Check consumer
logs and dead letters before a separate [operator requeue](../README.md#check-the-original-request).
Replaying the same trigger only recovers a matching saved handle.
A 404 can mean the revision is absent, revoked or inaccessible. A 503 leaves
the outcome uncertain. Neither justifies a new ID.
