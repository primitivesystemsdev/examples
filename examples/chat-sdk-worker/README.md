# Check a Slack report after closing the chat

**Already requested a report?** Use `/capacity status peak` in the original workspace with the same account and plan name. In the local demo, run `node offline.mjs status` from the original directory. Keep the original disk.

A support lead types `/capacity request peak` and misses the reply. Even after the bot restarts, `/capacity status peak` checks the same request. The user needs only the plan name. Slack [ephemeral replies can disappear](https://docs.slack.dev/reference/methods/chat.postEphemeral/), so the receipt and result stay in SQLite.

The [Chat SDK handler](report.mjs) saves an approved staffing plan. A separate [First Worker](../first-worker-package/README.md#queue-a-request-from-nodejs) process counts how often tickets are still waiting at closing time. The sample has 20 half-hour slots. Each gets six or ten tickets and the team clears up to eight. The count covers every arrival pattern, without assigning probabilities.

## Lose the reply locally

Start in a fresh copy of this directory on a private disk. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x, npm 11 and Bash or Zsh. After installation, the trial runs offline. [The fixture](offline.mjs) signs synthetic commands for the real Slack adapter and replaces its Web API transport. No Slack app, credentials or messages are needed.

```sh
npm ci --ignore-scripts --no-audit --no-fund &&
npm --ignore-scripts test &&
npm --ignore-scripts run make-worker
```

The last step runs `primitive-first-worker --init --from ./capacity.mts#capacity --separate-state` from the pinned 0.40.0 package. Review [the calculation](capacity.mts) and `first-job/`. Only for a **new** queue on the intended empty local volume, run the following once.

```sh
node first-job/worker.mjs check-module &&
node first-job/worker.mjs prepare-state
```

Submit once, discarding the bot's entire reply.

```sh
node offline.mjs request >/dev/null
```

Open a fresh terminal in the same directory. Even if submission failed, check first.

```sh
node offline.mjs status
node first-job/worker.mjs summary
```

Expect `Saved` and `{"pending":1,"completed":0}`. Only with this single demo job waiting and no other worker running, finish it.

```sh
node first-job/worker.mjs work-next
```

If that command loses its reply, repeat only these reads. Another pickup could run a different job.

```sh
node offline.mjs status
node first-job/worker.mjs summary
```

Expect `Finished. Work carried over in 863820 of 1048576 patterns.` and `{"pending":0,"completed":1}`. On an unconfirmed request, check the original account, plan version and disk. Restore the original worker and input on a conflict. Never prepare a replacement queue to find a missing request.

## Connect an existing Chat SDK bot

Use this path when the bot and one worker can share a persistent local disk on one host. Keep an existing queue if it already handles this. Use shared durable storage for ephemeral hosts. The in-memory Chat SDK state in the fixture can disappear between commands.

1. Keep the demo isolated. For your app, review the calculation, generate its worker in the app root and put `report.mjs` next to `first-job/`. For a new queue, use the setup above. Keep `first-job/state/` private and out of source control and images.
2. On the server, attach the handler once to your existing [Slack slash command](https://chat-sdk.dev/docs/slash-commands) bot. Supply your own `loadPlan` function.

   ```js
   import { registerCapacity } from "./report.mjs";

   registerCapacity(bot, loadPlan);
   ```

3. Route signed Slack requests through `bot.webhooks.slack`. Use your host’s [waitUntil](https://chat-sdk.dev/docs/usage) support for the handler. A webhook acknowledgement can arrive before the request is saved. Keep the calculation out of this handler.
4. Make `loadPlan({ app, team, user, plan, action })` read-only. Check the [Slack app and workspace IDs](https://docs.slack.dev/interactivity/implementing-slash-commands/) and the user's current permission for each `request` or `status`. Return `null` on denial. Otherwise return the exact approved JSON bytes as a Buffer. Use a new name for a revised snapshot. Preserve earlier bytes for checks. The sample expects `perSlot` and an `arrivals` array with one to 22 low/high pairs, as in [the fixture](offline.mjs).
5. Run one worker separately. See **Leave the worker running** in [the worker guide](../first-worker-package/README.md#leave-the-worker-running). Allow retries only for a repeatable calculation. Check the original disk and a known job on restart.

The job key includes the app, workspace, user and plan. A new channel or interaction can still find it. `readJobStatusChecked` verifies the input and worker definition before the handler reads a result. The only reply is ephemeral, with no channel or DM fallback. Use non-sensitive plan names and omit even the aggregate if it is private. Keep Slack payloads, credentials and raw errors out of logs.
