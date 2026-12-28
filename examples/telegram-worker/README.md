# Get a staffing report from a Telegram bot

Send `/staff 3` in a private chat. The bot saves a request and replies right away.
Close the chat, come back and send the same command to download `staff-3.csv`.
Try `/staff 4` to see how another counter changes the wait.

## Try one report without Docker

With Node 24.20+ on 24.x and npm 11, try two staffing levels without a bot
or a token. From the repository root in Bash or Zsh on macOS or Linux,
copy the example into a new private folder and install the locked packages.

```sh
lab=$(mktemp -d "$HOME/staff-report.XXXXXX") &&
  cp examples/telegram-worker/{package.json,package-lock.json,staff.mjs,report.mjs,try.mjs} "$lab/" &&
  cd "$lab" &&
  npm ci --include=dev --ignore-scripts --no-audit --no-fund
```

Stop if any setup step fails. Once it finishes, both runs work offline.

```sh
node try.mjs 3
node try.mjs 4
```

How many customers wait at least two minutes? In this simulation the share
falls from **72.0%** with three counters to **63.8%** with four. Try 2 or 5
to compare.

[Each run](try.mjs) calls the bot’s [report function](report.mjs) with
synthetic IDs. The requester exits before a separate worker calculates the
report. A new client checks all six CSV rows against the direct calculation.
After a worker restart the same request returns the same file and leaves
no job pending. The trial removes its own temporary queue on exit.

Return to the repository root before trying Docker. Once you're done with
the trial you can delete the new folder named by `$lab`.

## Try it without Telegram

Use a recent Docker Compose with Linux containers and no project overrides.
From the repository root, run

```sh
cd examples/telegram-worker
docker compose run --rm --build demo
```

The first build downloads Node and the locked packages. The demo runs without
network access, a token or the bot's data volume. A client queues a request and
exits. Then the worker starts, saves one result and stops. A fresh client
retrieves the CSV and checks every byte. Look for `72.0%` and six data rows.

[The simulation](staff.mjs) covers 10,000 lunch hours, with 80 arrivals per hour
and two to four minutes of service per customer. Each row groups arrivals by
ten-minute window. The simulated clock advances without waiting an hour.
These numbers describe this scenario only.

## Start both services on one machine

In Telegram, send `/mybots` to [@BotFather](https://core.telegram.org/bots/features#botfather)
and select a dedicated test bot you own. Copy its API token. Use an idle bot
because long polling removes any webhook and conflicts with another poller.
Anyone who can message this bot privately can request a synthetic report.

From the same directory, start the `primitive-lunch-reports` project.
Use a terminal with Bash. Paste the token **only at the hidden prompt**.

```sh
bash start.sh
```

[The launcher](start.sh) starts both services. Compose reads the token from
the script's environment and mounts it as a secret in the bot alone.
The worker has no network. Check `docker compose logs --tail=20 bot worker`
for `Ready`, then send `/staff 3` to your bot. Repeat after about ten seconds.
An idle worker can sleep up to ten seconds between checks. It handles one
job at a time. There is no automatic follow-up message.

## Stop, resume and recover

- To see a queued job survive, run `docker compose stop worker`, send a new
  choice from 2 to 5, then run `docker compose start worker` and repeat the command.
  Each bot, user and counter count has a stable request ID. A lost reply can
  mean a second download, but the completed request keeps its original result.
- To rotate a token, run `docker compose rm --stop bot`, confirm removal of
  the bot container, then run `bash start.sh` with the new token.
- `docker compose down` stops both services. Run `bash start.sh` again to
  resume in the same directory. The named volume holds private SQLite data
  until you remove it. Avoid `down -v`. Keep one worker on one local disk.
- Compose allows 45 seconds to stop. The worker keeps its 30-second limit
  for the current job. A failed attempt stops the worker for inspection.
  Check `docker compose ps -a` and `docker compose logs --tail=20 worker` before
  restarting with `docker compose start worker`. An interrupted calculation
  can run again, so keep it pure.
- The image contains the generated worker and [its calculation](staff.mjs).
  Saved requests are bound to that file's bytes. Restore the original source
  and rebuild to finish old work. To change the calculation, stop this bot
  and pick a fresh project name in both `compose.yaml` and `start.sh`.
