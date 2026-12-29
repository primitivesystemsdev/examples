# Did the export reach disk before the chat closed?

A worker can finish while the download is still missing. This
[smolagents tool](export_tool.py) checks a selected file against the
original request in SQLite. The agent gets one word. It receives no rows,
local paths or database errors.

**Already have a file?** [Check it from the original worker](../first-export/README.md#did-the-file-save) before starting anything else.

**Two months, one filename?** [Open the notebook](recover_download.ipynb) in a private local kernel. Check October’s file after a restart and save November’s completed export under a new name.

## Try the lost reply

Use a reviewed examples checkout on macOS or Linux, Python 3.14 with
[smolagents 1.26.0](https://github.com/huggingface/smolagents/tree/v1.26.0)
already installed and a trusted Node 24.24+ on 24.x or 26.15.1+ on 26.x
on your PATH. From the checkout root run

```sh
cd examples/smolagents-export &&
  PYTHON_DOTENV_DISABLED=1 HF_HUB_OFFLINE=1 HF_HUB_DISABLE_TELEMETRY=1 python -B -m unittest test_export_tool
```

Expect three passing tests. The recovery test creates a temporary
[CSV worker](../first-export/README.md) with the local CLI. It saves a
synthetic request and runs the worker in another process. It discards
the replies, saves the CSV, then opens a fresh
`ToolCallingAgent` to check the file. The test calls the agent’s tool dispatcher
directly. No model, account, persistent installation or npm download is needed.

## Connect an existing ToolCallingAgent

Pass an app function that rechecks the signed-in user’s access on each call.
The tool calls it before reading and checks the selection again before
reporting `pending` or `verified`. If the selection changes, it returns `unknown`.
Return the original `(absolute_private_folder, request_id, month, filename)`
or `None` if access has expired. Keep each user's queue on a private persistent
disk. The demo has no shared-user authorization layer. Never build the selection
from model arguments.

```python
from smolagents import ToolCallingAgent
from export_tool import CheckExport

agent = ToolCallingAgent(model=model, tools=[CheckExport(selected_export)])
state = agent.execute_tool_call("check_selected_export", {})
```

- `pending` means the original ID and month match and work is outstanding.
- `verified` means the existing CSV matches the completed export byte for byte.
- `unknown` means stop. Check access and the original queue, month and file.
  A missing file can coexist with a completed job. Never submit again to check.

The app and worker keep responsibility for starting the job and saving files.
This tool only calls `worker.mjs status` and `save-csv.mjs --check`.
