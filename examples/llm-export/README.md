# Keep a CSV out of an LLM tool result

A terminal session can end while a report is pending. Give
[LLM](https://llm.datasette.io/en/stable/tools.html) two tools that return
a small receipt. A separate process builds the synthetic 100,000-row CSV.
You can reopen the receipt from another session without the chat history.

## Try it without a model

**Already have a queue?** Keep its `first-export/` and worker unchanged.
[Check the original export](#check-the-original-export) before setup.

For a new queue, copy [export_tools.py](export_tools.py) into an empty private directory.
Use Python 3.11+ and Node 24.24+ on 24.x or 26.15.1+ on 26.x. From that
directory, generate the [SQLite worker](../first-export/worker.mjs).
The npm command downloads the package on first use.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.61.5 --init
```

With a reviewed checkout you can instead run
`node /path/to/checkout/examples/first-worker.mjs --init` offline.
The tools accept only the exact 0.7.0 and 0.61.5 `worker.mjs` files.
Continue only with a fresh `first-export/`. Review the worker and tools.
Use a directory and a Node installation you trust.

```sh
export PRIMITIVE_EXPORT_DIR="$PWD/first-export"
export PRIMITIVE_EXPORT_MONTH=2026-11
python3 -I export_tools.py request
```

Expect `llm-2026-11` and `pending`. Close the terminal.

## Check the original export

After an interruption, reopen the original project. Skip setup and
`request`. Set the same month as before. In the sample directory run

```sh
export PRIMITIVE_EXPORT_DIR="$PWD/first-export"
export PRIMITIVE_EXPORT_MONTH=2026-11
python3 -I export_tools.py status
```

Stop on error. Check the original folder, month and worker.
Only if the status is `pending` and no worker has started, run

```sh
(cd "$PRIMITIVE_EXPORT_DIR" && node worker.mjs work "llm-$PRIMITIVE_EXPORT_MONTH")
```

Check `status` after a lost reply. Once it says `succeeded`, save the CSV
if you haven't already. This verifies the bytes and refuses to overwrite a file.

```sh
python3 -I export_tools.py save
```

**Already saved or lost the save reply?** Check the local copy against the
receipt. This never saves a file or starts the export.

```sh
python3 -I export_tools.py check-file
```

For `first-export/llm-2026-11.csv` expect 2,377,880 bytes and SHA-256
`0521686ea4ff8ff6890666933705c377ba11b5cbc4a9bc39f91a015d6b43b10e`.
If the check fails, keep the original files and inspect them before retrying.

## Give LLM the two tools

LLM 0.26 introduced [function tools](https://llm.datasette.io/en/stable/usage.html#usage-tools).
With LLM 0.38 you can list the tools without a provider or key. This
command executes the Python file, so review it first.

```sh
LLM_LOAD_PLUGINS='' llm tools list --functions export_tools.py --json
```

Alongside the built-in tools, look for `request_monthly_csv` and
`monthly_csv_status`. Neither takes
arguments. The operator chooses the directory and month in the shell.
Only the terminal can run the worker or save the file through this example.

For an optional model call, keep those two environment variables set and
choose your own tool-capable model. The provider can see your prompt
and the receipt and may charge for usage. Approve each call individually.

```sh
llm -m YOUR_MODEL --no-log --tools-approve --functions export_tools.py \
  'Use monthly_csv_status once and tell me whether the report is ready.'
```

This example keeps one local queue for one operator. A real shared app
must check ownership on every request and read. Run the offline tests
from this example's directory in a checkout with `python3 -I test_export_tools.py`.
