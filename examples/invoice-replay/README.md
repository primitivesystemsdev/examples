# Replay a finished invoice without sending it again

Keep a sum this small inline. If a slower calculation runs past your web request deadline, try moving just the TypeScript function. The HTTP route, account checks and queue stay in your app. This rehearsal runs locally with no install or credit.

Already tried to submit a hosted run? [Read the original records](../bring-a-job/TERMINAL.md#read-the-original-records) before doing anything else.

Use a completed [TypeScript](../invoice-openapi/README.md#generate-a-typescript-client) or [Python](../python-invoice-client/README.md) demo. Lost the POST reply? Use that client's confirmation first. Stop unless the original request succeeded. Don't submit another invoice.

From the examples repository root in Bash or Zsh, set `demo` to the absolute path of the original trusted demo directory. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. Set `invoice` to the name from your client. Use a fresh shell so a failed check cannot reuse an old ID.

| Client | `invoice` | Saved answer in cents |
| --- | --- | --- |
| TypeScript | `november` | `{"count":3,"total":250}` |
| Python | `max-batch` | `{"count":1000,"total":100000000000}` |

The [route](../invoice-job/route.mjs) keys each receipt by account and ID. It saves the ordered list alone, compactly encoded without a final newline. The CLI sample `demo-1` uses different bytes in `sample.json`. Read [input.mjs](input.mjs) first. It checks the saved answer for `local-demo` with the original input before writing a new copy of that input. It never calls the server.

```sh
demo='/absolute/path/to/the/demo'
invoice=november
umask 077
bring="$PWD/examples/bring-a-job" &&
helper="$PWD/examples/invoice-replay/input.mjs" &&
cd "$demo/invoice-worker" &&
scratch=$(mktemp -d "$PWD/replay.XXXXXXXX") &&
stage="$scratch/review" &&
input_file="$scratch/input.json" &&
local_id=$(node "$helper" "$invoice" "$input_file") &&
node first-job/worker.mjs result-checked "$local_id" < "$input_file"
```

Stop on any error or a different answer. If the file already exists, keep it and check the directory. In the same shell, stage a copy and read all three files.

```sh
node "$bring/stage.mjs" "$local_id" measure "$stage" < "$input_file" &&
cat "$stage/jobs/calculation.ts" "$stage/jobs/measure.ts" "$stage/jobs/measure.json"
```

Only continue if you trust the code. Replay executes it with your permissions. The adapter wraps the list in `items` for the job. Keep using the original array here.

```sh
node "$bring/replay.mjs" "$stage" < "$input_file"
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. That confirms the same answer locally. No deployment, account or payment is needed to get this far. The comparison file omits the request ID. Keep `local_id` and the path in `scratch` with your private demo.

## Optional development trial

For a slower function, [check the 30-second stage](../bring-a-job/README.md#check-your-own-stage) after approving the builder download. The example check uses `--max-credit-micro-usd 10000` to reject an estimate above one US cent. It sets no spending cap.

Before any upload, keep the demo and stage on private persistent storage. Follow the [terminal guide](../bring-a-job/TERMINAL.md) on Node 24.24+ on 24.x. Skip the assignments to `local_id` and `input_file` so you keep the scoped ID and compact array. Keep `scratch` and `stage` unchanged. Replace `max_credit=18000` with `max_credit=10000` for the same check. Keep the staged timeout of 30 seconds. Deployment and one run need separate approvals.
