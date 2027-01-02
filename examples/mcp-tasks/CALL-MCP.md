# Did my MCP call save the stock report?

If the client closed after `request_stock_report`, leave the queue alone.
You can read the original `stock-320` from a terminal, even after the
first server exits. **Don’t submit again.**

For a one-off check, [run `node stock-client.ts`](README.md#call-it-from-typescript).
Use the script below if your shell already uses [call-mcp](https://github.com/domdomegg/call-mcp).
It exits successfully only when it gets the expected report.

## Read from a new process

Use the original [local example](README.md#run-without-the-tasks-extension)
with its dependencies, `first-job` folder and private disk intact. Stop the
worker and run this in `examples/mcp-tasks` as the same trusted operator.
Use Bash or Zsh with a patched Node 24.24+ on 24.x, jq and call-mcp
(tested with 1.3.0). No login or model needed.

Review [local.ts](local.ts) first. The temporary configuration starts it
with `--read-only`. An older server might ignore the flag, so check the
tool list before asking for the report.

```sh
(
  set -o pipefail
  config=$(mktemp "${TMPDIR:-/tmp}/stock-mcp.XXXXXXXX") || exit 1
  trap 'rm -f -- "$config"' EXIT
  export CALL_MCP_SERVERS_FILE="$config"
  runtime=$(node -p process.execPath) || exit 1
  jq -n --arg node "$runtime" --arg src "$PWD/local.ts" '
    {mcpServers: {stock: {type: "stdio", command: $node,
      args: [$src, "--read-only"]}}}' > "$config" || exit 1

  call-mcp tools stock --full | jq -es '
    length == 1 and (.[0].tools | map(.name) == ["read_stock_report"]
      and .[0].annotations.readOnlyHint == true)' >/dev/null || exit 1

  answer=$(call-mcp call stock read_stock_report --args '{"id":"stock-320"}' --full) || exit 1
  printf '%s\n' "$answer" | jq -es '
    if length != 1 or (.[0].isError // false) != false then error("Unconfirmed")
    else .[0].structuredContent end |
    if . == {id:"stock-320", status:"pending"} then error("Saved, still pending")
    elif . == {id:"stock-320", status:"succeeded", bytes:47,
      sha256:"68a17158dbaf96243ffe1d09a611724016d8caba03e014d41633c5f3f0b0acc6",
      report:{stock:320, months:100000, shortages:26805}}
    then .report
    else error("Unconfirmed") end'
)
```

- **26,805 shortages** in 100,000 simulated months means the saved result
  matches this example. Keep it. There’s no more work to run.
- **Saved, still pending** means the receipt survived. Only with approval
  to finish this simulation, follow [step 2](README.md#run-without-the-tasks-extension)
  once, then repeat just the read.
- **Any other error** leaves the result unconfirmed. Check the original
  folder and [inspect the queue](README.md#recover-a-lost-reply).

`call-mcp` 1.3.0 can exit 0 when the tool returned `isError: true`.
We saw that with a missing receipt. [The upstream fix](https://github.com/domdomegg/call-mcp/pull/53)
changes the exit code. Keep checking the response either way. A successful
read can still mean the report is pending.
