# Did approved orders grow in November?

Compare October and November sales from a [fixed sample](november.json). Each period includes its first day and excludes the next period’s first day. Everything runs locally.

**Lost a reply?** [Check the original](#check-the-original) before doing anything else.

From this [checkout](../..), use Bash or Zsh and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Stop on error.

```sh
first="$PWD/examples/first-worker.mjs"
files="$PWD/examples/bring-a-job"
```

No checkout? Save [orders.mts](orders.mts) and [november.json](november.json) together. Set `files` to their directory and `first` to your installed `node_modules/.bin/primitive-first-worker`. Use absolute paths. Check for “single flat record” in `node "$first" --help`. Versions through 0.47.0 can’t stage this input.

Use private, persistent storage. Keep the printed `first=…` line.

```sh
printf 'first=%q\n' "$first"
mkdir -m 700 "$HOME/november-orders" &&
cd "$HOME/november-orders" &&
cp "$files/orders.mts" "$files/november.json" . &&
node "$first" --init --from './orders.mts#compareOrders' &&
cat first-job/job.json orders.mts november.json
```

Review the code and export. Skip setup’s `demo-1` commands. Save once.

```sh
node first-job/worker.mjs request november < november.json
```

## Check the original

In a new terminal on the same disk, confirm the exact input bytes. Never repeat `request` to check progress.

```sh
cd "$HOME/november-orders" &&
node first-job/worker.mjs confirm november < november.json
```

Stop on error or `conflict`. Skip pickup for `succeeded`. For `pending`, check no worker is processing it before allowing this code to run with your permissions.

```sh
node first-job/worker.mjs work-checked november < november.json
```

After `succeeded`, read the saved answer.

```sh
node first-job/worker.mjs result-checked november < november.json
```

Expect `{"cents":1250,"previousCents":1000,"changeCents":250}`. November’s two approved orders total 1,050 + 200 cents. October’s total was 875 + 125.

Paste the saved `first=…` line. Stage a copy with a 120-second limit. Stop if `review` exists.

```sh
node "$first" --stage-job november measure review --timeout-seconds 120 < november.json &&
cat review/jobs/*
```

Read all three files before allowing the copy to run locally.

```sh
node "$first" --compare-job review --timeout-seconds 120 < november.json
```

Stop at `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. This checks one snapshot. A different period needs a new input file and ID.
