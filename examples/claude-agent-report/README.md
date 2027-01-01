# Can the agent check a CSV after the tab closes?

An export request is already saved. The user wants to know if the CSV is ready.
Give the agent one [status tool](saved-csv.mjs) with no arguments. The app
chooses the authorized request. The tool can't submit a job or download rows.

Use this with the [local SQLite starter](../first-export/README.md) on a
private, persistent disk. **Stop writers first and keep them stopped for the
check.** For a live service, read through the app's owner-scoped status API.
If you already tried a real export, [check the original](../first-export/README.md#lost-a-reply)
before trying anything else.

## Try two separate visits

Use macOS or Linux with Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11.
Read [the exercise](check.mjs), [worker](../first-export/worker.mjs) and
[checker](../first-export/check-csv.mjs). From the checkout root, after
approving the package downloads, run this in Bash or Zsh.

```sh
(
  set -e
  umask 077
  trial=$(mktemp -d "${TMPDIR:-/tmp}/report-check.XXXXXXXX")
  printf 'Trial folder: %s\n' "$trial"
  mkdir -p "$trial/examples/first-export" "$trial/examples/claude-agent-report"
  cp examples/first-export/{check-csv,worker}.mjs "$trial/examples/first-export/"
  cp examples/claude-agent-report/{saved-csv,check}.mjs "$trial/examples/claude-agent-report/"
  cd "$trial"
  printf '%s\n' '{"private":true,"type":"module"}' > package.json
  npm install --prefix . --workspaces=false --ignore-scripts --omit=optional --save-exact \
    @anthropic-ai/claude-agent-sdk@0.3.358 @anthropic-ai/sdk@1.25.0 \
    @modelcontextprotocol/sdk@1.32.3 zod@4.6.7
  node examples/claude-agent-report/check.mjs
)
```

The exercise uses the Claude Agent SDK's in-process MCP server and an
in-memory MCP client. It calls no model and needs no account. It omits the
optional CLI binaries. It creates and removes its own synthetic queue.
The printed folder contains the copied source and npm install for inspection.

The first visit loses the save reply. A separate worker then finishes November
and its reply is discarded too. Each visit opens a new server.

| Output in order | What the app checked |
| --- | --- |
| `pending` | November was saved. This doesn't tell you whether a worker is active. |
| `succeeded` | The saved CSV passed the starter's length, encoding and digest checks. |
| `pending` | A second request is still waiting. |
| `unverified` three times | Wrong month, missing ID, then a possible incomplete restore. Stop and keep the original files together. |

Each read also tries sending a different folder, ID and month. Those arguments
can't change the ticket. The exercise compares the database bytes and directory
entries before and after each pair of reads.

## Connect a ticket in your app

Use the [Claude Agent SDK custom tool interface](https://code.claude.com/docs/en/agent-sdk/custom-tools)
in an existing host. Keep the helper and checker in their relative locations.
After authenticating the user, look up the ticket in your own store and check
ownership. Use the original absolute folder, ID and month from that record.
Only expose a status that the user has approved for the agent.

```js
import { createReportServer } from "./examples/claude-agent-report/saved-csv.mjs";

/**
 * @param {Parameters<typeof createReportServer>[0]} authorizedTicket
 * @param {(signal: AbortSignal) => Promise<boolean>} confirmRead
 * @returns {import("@anthropic-ai/claude-agent-sdk").Options}
 */
export function reportOptions(authorizedTicket, confirmRead) {
  if (typeof confirmRead !== "function") throw new TypeError("Supply an approval prompt.");
  const report = createReportServer(authorizedTicket);
  return {
    tools: [],
    permissionMode: "default",
    async canUseTool(name, _input, { mcpServer, signal }) {
      if (mcpServer?.source === "sdk" && mcpServer.name === "report" &&
          name === "mcp__report__get_report_status" && !signal.aborted &&
          await confirmRead(signal) === true && !signal.aborted) {
        return { behavior: "allow", updatedInput: {} };
      }
      return { behavior: "deny", message: "Report check not approved." };
    },
    mcpServers: {
      report: {
        ...report,
        tools: [{ name: "get_report_status", permission_policy: "always_ask" }],
      },
    },
  };
}
```

Use a dedicated local session. Supply `confirmRead(signal)` from your app.
For each call, show the signed-in user the selected report, recheck access
and return `true` only for explicit approval. Cancel the prompt on abort.
In auto mode a classifier can decide even with `always_ask`, so keep
`permissionMode` set to `"default"`. The in-memory exercise above calls
MCP directly and never runs this approval callback.

Close the session before changing user, request or access. The empty tool
list disables built-in tools. Keep the queue outside the agent's workspace
and deny other tools access to it.

The handler runs only the trusted checker in a child process. The directory,
ID and month stay local and can be visible to local process inspection.
It returns only a status. Treat `unverified` or a failed tool call as unknown.
Never retry a submission to get a status. A passing check doesn't verify the
business calculation or that the buyer received the download.
