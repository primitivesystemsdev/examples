# Does my 90-second export need a background worker?

The request ends after 10 seconds. The customer can close the tab and come back for the file. There’s no queue yet. If the app and a second process share a private, persistent disk on one machine, you can start there. What changes if the app moves to a disposable host?

Try both cases in **JetBrains AI Assistant** with Junie in the IDE. You need no running worker or Primitive account. Worker Planner makes this decision locally from seven facts. It never inspects your project. The IDE and model provider can receive chat context and tool results. Use a trusted, empty project and synthetic facts.

## Connect just this project

Start with Node 22.24.0 or newer, the unsigned [Worker Planner](https://github.com/primitivesystemsdev/examples/blob/34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8/examples/worker-planner/README.md#get-the-files) 1.3.1 bundle and its matching `connect.mjs`. Check the versions before downloading and ask permission first. Follow your organization’s rules and stop if only an older version is available. Review both files. Compare their SHA-256 digests before unpacking or running anything.

```text
ca12b1036fdce684508ac03591babd10d9f851acc74055618b71bc3bdb99f8b1  primitive-worker-planner-1.3.1.mcpb
1897d5eb6677baa826e7a87b46d982a89581b1f1f1348025b68bf984d931b994  connect.mjs
```

Unpack the bundle as a ZIP in a new private folder outside the project. Put the helper next to `server.mjs` and `comparison.html`. Run the helper from that folder.

```sh
node connect.mjs claude
```

`claude` selects the JSON format. The helper checks both unpacked files and prints paths without starting a client. Expect `mcpServers.worker_planner` with the absolute Node path in `command` and just the absolute path to `server.mjs` in `args`. Keep the output private.

1. In [AI Assistant’s MCP settings](https://www.jetbrains.com/help/ai-assistant/mcp.html#connect-to-an-mcp-server), open **Settings → Tools → AI Assistant → Model Context Protocol (MCP)**. Leave the IDE’s separate **MCP Server** setting alone. It exposes IDE tools to other clients.
2. If `worker_planner` already exists, stop and check its paths. Keep only one entry. For a new entry, click **Add**, select **STDIO** and paste the complete JSON. The dialog sets the transport so omit `type`. Choose the unpacked folder as the working directory and the current project as the server level.
3. Click **OK**, select the entry and click **Apply** to start Node. Click the **Status** icon and look for `choose_worker_placement` and `compare_worker_counts`. If the connection fails, check the paths and use **Reconnect**.
4. Review all custom servers before [passing them to Junie](https://www.jetbrains.com/help/ai-assistant/junie-agent.html#junie-enable-tools). If you can share them with agents, enable **Settings → Tools → AI Assistant → Agents → Pass custom MCP servers**. Stop if policy prevents this or another server should stay private.

## Ask for a decision

Open **AI Chat**, select **Junie**, choose **Plan** and set [Brave mode to **Safe**](https://www.jetbrains.com/help/ai-assistant/junie-agent.html#junie-brave-mode). [Junie’s slash menu](https://www.jetbrains.com/help/ai-assistant/junie-agent.html#junie-use-commands) omits MCP tools. Name the tool in your prompt and approve only the matching call.

```text
My export reads live orders. It takes 90 seconds, the request ends after 10,
and the customer can close the tab. Call choose_worker_placement on
worker_planner once with exactly these facts.
{
  "mayRunInRequest": false,
  "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false,
  "sharedPrivateDisk": true,
  "calculation": "other",
  "jobSize": "unknown",
  "data": "sensitive"
}
Show the tool’s reason and next check, then stop.
Do not inspect files, download anything, run commands or change the project.
```

Check the actual tool response. Expect a local worker. Save the request and owner before returning HTTP 202. Test that the same job ID yields one result after restarting the app.

- Change only `sharedPrivateDisk` to `false`. Expect a durable database queue for this export. A worker needs access to the orders and the queued request.
- Set `existingQueueMeetsDeadline` to `true` in either case. Expect to keep that queue.

**Want a walkthrough?** Ask Junie to repeat the original call with `"includeExample": true` and show the instructions only. Version 1.3.1 returns a synthetic stock forecast to practice saving and reopening a job. The tool runs nothing from the example. Downloads, file creation and running code each need separate permission.

When finished, restore the forwarding setting if you changed it. In MCP settings, deselect the server you added and click **Apply** to stop it.
