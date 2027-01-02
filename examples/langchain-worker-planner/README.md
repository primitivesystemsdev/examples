# How many workers does a burst of exports need?

Your first CSV export takes 90 seconds. The HTTP request ends after 10. If
three exports arrive in the same minute, can two background workers finish
each one within 90 seconds of its own arrival?

Use [LangChain.js](https://github.com/langchain-ai/langchainjs/tree/aa5492e304dcae7256a396291dc9d8b06326b3ec/libs/langchain-mcp-adapters)
to call Primitive's [Worker Planner](../worker-planner/README.md#use-your-own-timings)
over stdio. This replays three synthetic timings. It starts no jobs and
needs no API key, model or account.

## Run the example

Start in a clean, private checkout on macOS or Linux. Use npm 11 and Node
24.24+ on 24.x or 26.15.1+ on 26.x. Review [the packages](package.json) and
[the client](demo.mjs) first. The tests use local fixtures. Work in a fresh folder
because `npm ci` replaces `node_modules` with the packages in [the lockfile](package-lock.json).
The last command runs the comparison locally with a clean environment
so the example doesn't inherit tracing settings.

```sh
cd examples/langchain-worker-planner &&
  node --test burst.test.mjs &&
  npm ci --workspaces=false --ignore-scripts --no-audit --no-fund &&
  env -i PATH="$PATH" HOME="$HOME" node demo.mjs
```

The client starts [First Worker 0.101.0](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.101.0)
with `--mcp`. It runs the installed file directly with the same Node binary.
Stop if the package is missing. The comparison needs no further downloads.

| deadlineMs | maxWorkers | firstOnTimeSlots | lateEvenWithoutWaiting |
| ---: | ---: | ---: | ---: |
| 95000 | 2 | 2 | 0 |
| 90000 | 2 | null | 0 |
| 90000 | 3 | 3 | 0 |
| 89999 | 2 | null | 1 |

**Two workers hit 95 seconds exactly.** The first two exports take 90 and 80
seconds. The third arrives at second 45, waits until second 80 and runs for
60 seconds. It takes 95 seconds from arrival to finish.

**At 90 seconds, try three workers.** The first `null` means no count up to
two worked. All three exports fit individually, so the client raises the cap
and replays the same burst. The third export can now start immediately.

**At 89,999 ms, stop.** One export takes 90,000 ms even with an idle worker.
Shorten that export or change the deadline before testing more workers.

## Read the result in your app

[The replay](burst.mjs) passes a LangChain `tool_call` with an ID to
`invoke`. That returns a `ToolMessage` with an `artifact` array. Find the
`mcp_structured_content` entry by type and read its `data`. Don't parse the
display text or treat a failed call or missing field as `null`.

The replay assumes an empty queue and independent workers at fixed speed.
Before choosing capacity, [measure real exports](../../worker-pilot/measure-exports.md)
with your database and startup costs. For private timings, use the
[local CSV client](../worker-planner/TRACE.md#compare-a-busy-window).
