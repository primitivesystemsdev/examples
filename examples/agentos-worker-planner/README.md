# Would a second worker help my AgentOS report?

Two exports take 90 seconds each. Each customer expects a result within
two minutes. If the requests arrive together, the second customer waits
90 seconds before their export even starts. If they arrive 90 seconds
apart, one worker can finish both on time.

[reports.mjs](reports.mjs) turns this question into an AgentOS tool.
Your app supplies the timings. The caller can change only the deadline.
The tool starts [Worker Planner](../worker-planner/README.md) locally
over MCP stdio, reads the comparison and closes the process. It never
starts a report, creates a queue or calls a model.

## Try the three cases

Use Bash or Zsh, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x.
From the examples repository root, review the two files and install
the packages in a new temporary project. The install needs network
access on a cold cache. No keys or accounts are required.

```sh
demo=$(mktemp -d) &&
  cp examples/agentos-worker-planner/reports{,.test}.mjs "$demo/" &&
  cd "$demo" &&
  printf '%s\n' '{"private":true,"type":"module"}' > package.json &&
  npm install --ignore-scripts --omit=optional --workspaces=false --save-exact \
    @framers/agentos@0.27.0 @modelcontextprotocol/client@2.6.0 \
    @primitivesystemsdev/first-worker@0.66.0 &&
  node reports.mjs &&
  node --test reports.test.mjs
```

The two Node commands work offline. Expect these estimates.

```text
Gap 90s, target 120s from arrival. Minimum slots = 1
Gap 0s, target 120s from arrival. Minimum slots = 2
Gap 0s, target 60s from arrival. 2 miss even without waiting
```

In the last case, shorten the calculation or relax the deadline.
Adding workers cannot make a single 90-second export finish in 60 seconds.

## Use your own measurements

In the same temporary project, try two measured durations of 70 and
30 milliseconds with no gap. Change `99` to `100` to see one slot suffice.

```sh
node --input-type=module <<'JS'
import { reportTool } from "./reports.mjs";
const tool = reportTool(70, 30, 0);
const result = await tool.execute({ deadlineMs: 99 }, {});
if (!result.success) throw new Error(result.error);
console.log(result.output); // { slots: 2, tooSlow: 0 }
JS
```

For an existing AgentOS app, copy `reports.mjs` into the server project
with those package versions. Build one tool per approved timing pair.
Pass `{ size_reports: tool }` as the tools map, or call it directly as above.
The three arguments are the two run times excluding queue wait and the
gap between arrivals. Use whole milliseconds up to one day. Only the gap
may be zero. Never pass CSV rows, customer IDs or raw job results.

`slots` is the smallest worker count that meets both targets. When it is
`null`, `tooSlow` counts the reports that take longer than the target even
with no wait. Repeated queries can reveal timing information. Share the
tool only with callers allowed to see it. The estimate assumes equal
workers and one queue in arrival order. It excludes startup, retries and
contention. To try a job that actually saves work across sessions,
[run the AgentOS forecast](../agentos-forecast/README.md).
