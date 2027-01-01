# Is Next.js `after()` enough for a background job?

A customer needs a report. Try stopping the web process just after the browser gets `202`. Then try losing the reply altogether.

- **Put the report in `after()`** and a stop before the callback runs leaves no saved request in this example. It’s a good place for an optional log line if the work fits within the route’s time limit.
- **Save the request in Postgres** and a separate worker can still finish it. The simulation assumes a healthy worker, available storage and a report that succeeds. The account switch happens just before confirmation. The new account sees a missing report.

## Run the comparison offline

From the examples root on Node 24.24+ or 26.15.1+, write to a new file.

```sh
node worker-pilot/after/build.mjs > after-report.html
node --test worker-pilot/after/replay.test.mjs worker-pilot/after/page.test.mjs
```

Open `after-report.html` in your browser. Changing the controls runs a model in the page. It doesn’t contact your app, start a job or simulate how often a restart happens.

## Try the route

[Drop the reply and switch accounts](../../examples/next-postgres/watch/README.md#try-a-lost-reply-offline) with the actual handler and an in-memory row. Then [use `after()` for a log line](../../examples/next-postgres/after/README.md) in the Postgres example.

For the framework’s execution limits see [Next.js `after()`](https://nextjs.org/docs/app/api-reference/functions/after). For multi-step jobs and retries, see the [Next.js background jobs guide](https://nextjs.org/docs/app/guides/background-jobs).
