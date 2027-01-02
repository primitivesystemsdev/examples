# Which Claude Code or Codex plugin should I use for my first worker?

**Already sent a request or lost the reply?** Skip setup. [Check the original receipt](../README.md#already-sent-a-request) in the same account or folder with the original ID and unchanged input. Never submit again to check.

A report takes 90 seconds and your route times out after 10. Keep an existing queue if it meets the deadline. For a first worker, start with the first row.

In the Primitive Tools catalog, Codex’s `first-worker` and Claude Code’s `worker-quickstart` share one skill, `add-background-job`. Claude Code also has a plugin named `first-worker` with nine different skills.

| Need | Plugin |
| --- | --- |
| Finish one report after a restart | [`worker-quickstart` in Claude Code](../docs/plugins.md#try-one-job-after-a-restart) or [`first-worker` in Codex](../docs/plugins.md#try-a-first-worker-in-codex) |
| Pick a guide, including `first-javascript-worker`, `first-typescript-worker` and `first-python-worker` | [`first-worker` in Claude Code](../docs/plugins.md#use-the-worker-guides), with no MCP server |
| Decide [where the report runs](worker-planner/README.md#choose-where-a-report-runs) | [`worker-planner`](worker-planner/README.md#review-first), which runs a local MCP server from an unsigned bundle |
| Search the public docs | [`primitive-systems`](primitive-systems/README.md#install-in-claude-code), which connects to a read-only server |

Already have the plugin you need? Skip installation.

## Start with a synthetic report

With the one-skill plugin installed, select `first-worker:add-background-job` in Codex or type `/worker-quickstart:add-background-job` in Claude Code. In a new session, try this request.

```text
A sample invoice report takes 90 seconds. The route times out after 10.
How would you save it once, return an ID and finish after the caller exits?
What can I check if the first reply gets lost?
Explain only. Don’t open project files, install anything or run commands.
```
