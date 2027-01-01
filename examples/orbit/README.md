# Size a pipeline export queue with ORBIT

An export needs live sales data after the user closes the tab. Each report
takes 45 seconds and the request times out after 10. Can two workers handle
three reports arriving within 15 seconds?

Use [ORBIT’s MCP client](https://github.com/schmitech/orbit/blob/860c4fe70f16d877895e099efaf201a7e575094e/docs/adapters/mcp-agent.md)
to try this with synthetic timings. No customer records, model calls,
Primitive account or database needed for the local check.

## Test the two tools locally

Use a trusted ORBIT checkout at `860c4fe70f16d877895e099efaf201a7e575094e`
with Python 3.12+ and SQLite. For this check alone, use an isolated
environment with `mcp==2.4.1`, `PyYAML==6.0.5` and `redis==8.2.0`. ORBIT imports the Redis client
even when the cache is unused. No Redis server is needed.

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x on PATH and npm 11. In Bash or Zsh,
start in this example’s directory. Review [the check](smoke.py), [its
config](worker-planner.yaml) and [First Worker 0.89.0](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.89.0)
before downloading or running anything.

Set `orbit` to the absolute path of your checkout. Activate its Python
environment. With permission to install First Worker into a fresh, private
directory, run the following.

```sh
: "${orbit:?set orbit}" &&
dir=$(mktemp -d) &&
npm install --prefix "$dir" --ignore-scripts --no-audit --no-fund --no-save @primitivesystemsdev/first-worker@0.89.0 &&
cli="$dir/node_modules/@primitivesystemsdev/first-worker/examples/first-worker.mjs" &&
python -I -B smoke.py "$orbit/server" "$cli"
```

The check exercises ORBIT’s `MCPClientManager` directly. It first verifies
the shipped example is disabled, then enables just this server in memory.
With `pool_size: 0`, discovery and each tool call open and close their own
stdio session. The planner runs no exports and leaves the app configuration
alone. Stop on any failure.

- The app and worker have separate disks. Expect a durable database queue.
- Reports arrive at 0, 0 and 15 seconds. Two workers finish the third at
  90 seconds, 75 seconds after its arrival. Three meet a 60-second deadline.
- Tighten the deadline to 44 seconds. All three miss it even without waiting.

This model leaves out startup time, retries and competition for resources.
Time one real export privately before deciding on capacity.
If you only wanted the local check, you can now remove the temporary
installation in `$dir` after confirming its path.

## Optional chat check

ORBIT may send prompts and results to your provider and incur model charges.
Use synthetic facts only. Copy just the `worker-planner` entry from
[the example](worker-planner.yaml)
under `mcp_clients.servers` in an isolated ORBIT test configuration.
Set the first argument of `worker-planner` in
`config/mcp_clients.yaml` to the absolute path in `$cli` as seen by ORBIT.
Set `enabled: true`, keep `allow_opportunistic: false` and disable unrelated
servers, including the default `filesystem` and `business-sample`. ORBIT
connects to enabled servers before it applies the adapter filter.
In `config/adapters/mcp-agent.yaml`, set `capabilities.mcp_servers` to
`["worker-planner"]` for `mcp-agent-chat`. Restart the test instance.
Use a source adapter with `mcp-agent` in `available_skills`. If approved,
send this body to `/v1/chat` using that adapter’s normal authentication.

```json
{
  "skill": "mcp-agent",
  "messages": [{
    "role": "user",
    "content": "Call worker-planner__choose_worker_placement for a new, large, sensitive pipeline CSV that needs live database rows. It takes 45 seconds, the request times out after 10 and the browser cannot run it. We have no queue and no shared disk. Then call worker-planner__compare_worker_counts with source timings. Three exports arrive at 0, 0 and 15000 ms. Each runs for 45000 ms. How many workers, up to 3, meet a 60000 ms deadline from each arrival?"
  }]
}
```

Check `sources` for both tools and compare the answer with the local check.
Revert the test configuration and stop the test instance before removing
the temporary installation.
