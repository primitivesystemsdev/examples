# Save one report in a new TanStack Start app

A customer checks an overdue balance after a payment. Should the original
report change? Generate the React routes, check button and PostgreSQL worker,
then try the lost-reply case before connecting a database.

Use this [custom add-on](https://github.com/TanStack/cli/blob/e6c1c2292d1d2c6041b6e278a7600e1bdec4ee88/docs/creating-add-ons.md#distribution)
only for a new app in an unused directory. For an existing app,
[keep your current setup](../README.md#check-overdue-bills-in-tanstack-start).
Already saved a request? Reopen the statement in the original app and check
that request. A new worker can't find it.

## Create a blank app

Use Node 24.24+ on 24.x and npm 11. The CLI fetches a JSON file over
HTTPS and records its URL in the generated app. Review the
[builder](build.mjs) and the file you plan to use. Use the same
versioned URL for the review and the command.

[Download add-on.json and SHA256SUMS](https://github.com/primitivesystemsdev/examples/releases/tag/start-bills-9a7b6a36)
into an empty folder. Check the SHA-256 digest with `shasum -a 256 -c SHA256SUMS`
on macOS or `sha256sum -c SHA256SUMS` on Linux. Expect `add-on.json: OK`.
The reviewed JSON file has this digest.

```
796bebb367d388012dc1344404af44cdfb94f67e91224d063239e37bab793378
```

Inspect the file before running the command below. The CLI downloads it
again, so it can only use the copy you checked if the URL still serves
the same bytes.

The CLI and add-on downloads need network access. The generator can look
up framework versions. It skips the app install, Git and agent skill setup.
Stop on errors.

```sh
TANSTACK_CLI_TELEMETRY_DISABLED=1 npx --workspaces=false --ignore-scripts --yes @tanstack/cli@0.73.4 \
  create bills-app --blank --package-manager npm --no-install --no-git --no-intent -y \
  --add-ons 'https://github.com/primitivesystemsdev/examples/releases/download/start-bills-9a7b6a36/add-on.json'
```

## Check the saved count

Review `bills-app/bills-check/` and `bills-app/postgres-worker/`. Install
the test's locked PGlite dependency, then run the check offline.

```sh
cd bills-app &&
npm ci --prefix ./bills-check --workspaces=false --ignore-scripts --no-audit --no-fund &&
node --run test:bills
```

Expect `One request. Saved 2 overdue bills. Now 1. Access change denied.`
This calls the server helpers with a simulated session and a real in-memory
database. One process runs both sides. Nothing persists after exit.

The app routes deny access by default. Follow `bills-check/README.md`
in the generated app to connect your session, try a disposable PostgreSQL
database and run the worker separately.

## Maintain the add-on

From this directory in a trusted checkout, generate the package in a
fresh folder. The builder runs the checkout’s `--init --postgres --bills`
in a temporary directory. The resulting operator command is
`request.mjs`. The CLI leaves out files named `demo.mjs` in blank apps.

```sh
out=$(mktemp -d) &&
node build.mjs > "$out/add-on.json" &&
node build.mjs --check "$out/add-on.json" &&
printf '%s\n' "$out/add-on.json"
```

Inspect the file and test it in a new app before sharing it. Use a new
versioned URL for each revision and substitute it in the command above. Recheck the installed files after each
CLI change, including the command for confirming an interrupted request.
