# Run Next.js and the report worker from one image

Build one image. Start the web service with `node server.js` and the worker
with `node /opt/reports/postgres-worker/server/service.mjs`. Each has its
own process and can scale separately. Both connect to the same PostgreSQL primary.

Start here if your Next.js app already saves [report requests](../next-postgres/README.md).
This layout assumes a single app. Monorepos often put `server.js` in a different directory.

## Gather the files

Review the [Next.js standalone output](https://nextjs.org/docs/app/api-reference/config/next-config-js/output).

- `server.js` is at its root, with `.next/static` and any `public/` files
  already copied in.
- It was built for the target architecture on glibc Linux, such as Debian.
  A macOS or Alpine build can contain the wrong native modules.

From the root of a reviewed examples checkout run
`recipe="$PWD/examples/postgres-service"`. In the same shell, switch to
a new, empty private folder outside the checkout. With approval to download
and create files, use npm 11 and Node 24.24.0 to stage the worker.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.0 --init --postgres &&
node "$recipe/prepare.mjs" --stage &&
node --test postgres-worker/server/route.test.mjs
```

Expect two passing tests. Stop on errors. If you already use this starter,
skip generation and review the existing files in place. Check that the
deployed app and worker use the same queue and input modules.

Stay in the same Bash or Zsh session. Set the absolute path below. Start
with no `app-image` directory and stop if a command fails.

```sh
web_tree="/absolute/path/to/web"
mkdir app-image app-image/report &&
cp -R "$web_tree" app-image/web &&
cp "$recipe/same-image/Dockerfile" app-image/ &&
cp "$recipe"/azure/{package.json,package-lock.json,pool.mjs} app-image/report/ &&
cp postgres-worker/server/{input.mjs,queue.mjs,report.mts,service.mjs} app-image/report/
```

`report/` holds seven files. Leave the Azure Dockerfile in the checkout.

## Build

Review the context before building. Exclude secrets, local configuration,
symlinks and private build inputs. Check for values inlined in the app bundle.
The build downloads the base image and the locked worker dependencies.

```sh
test "$(find app-image/report -type f | wc -l)" -eq 7 &&
test -f app-image/web/server.js &&
test -d app-image/web/.next/static &&
blocked=$(find app-image \( -type l -o -name '.env*' -o -name .npmrc -o -name .git \) -print) &&
test -z "$blocked" &&
docker buildx build --load --platform linux/arm64 -t app-reports:trial app-image
```

This example targets Linux on Arm. For x86, use an x86 build of the app
and replace `linux/arm64` with `linux/amd64`.

## Check the image offline

This needs no credentials or network. It checks the web files, loads the
worker modules and skips `pool.mjs`.

```sh
docker run --rm --network none app-reports:trial node --input-type=module -e '
import { accessSync, constants } from "node:fs"
import { createRequire } from "node:module"
for (const path of ["server.js", ".next/BUILD_ID", ".next/static"]) accessSync(path, constants.R_OK)
const { Pool } = createRequire("/opt/reports/package.json")("pg")
const { workOne } = await import("/opt/reports/postgres-worker/server/queue.mjs")
const { buildReport } = await import("/opt/reports/postgres-worker/server/report.mts")
if (![Pool, workOne, buildReport].every((item) => typeof item === "function")) throw new Error("Worker files do not match")
if (process.getuid() === 0) throw new Error("Running as root")
console.log("Image files look right.")
'
```

Expect `Image files look right.` and exit 0. This doesn't start Next.js or
test database access.

## Run each service

Use separate terminals and an isolated PostgreSQL 17 database.
Set up the tables and [two test requests](azure/README.md#save-two-requests)
before the workers start. Supply runtime settings from your secret store.
The `-e NAME` flags below forward values from the current shell.

**Web.** Add `-e NAME` for each setting your app already reads. Leave out
`REPORT_DATABASE_URL`.

```sh
docker run --rm -p 127.0.0.1:3000:3000 -e REPORT_ORIGIN app-reports:trial
```

**One report.** This takes any eligible request in the queue, whoever owns it.
Check the database target first.

```sh
docker run --rm -e REPORT_DATABASE_URL app-reports:trial \
  node /opt/reports/postgres-worker/server/service.mjs --once
```

**Continuous worker.** The long stop timeout lets an active report finish.

```sh
docker run --rm --stop-timeout 300 -e REPORT_DATABASE_URL app-reports:trial \
  node /opt/reports/postgres-worker/server/service.mjs
```

Give the worker only `REPORT_DATABASE_URL`. Use different database roles for each service.
The [worker pool](azure/pool.mjs) needs a fully qualified hostname and a
certificate Node trusts. It refuses a standby. It has one connection, so don't
use `--closed-month`.

## Deploy one digest

Publish once through your normal release process. Use the same registry
manifest digest for both services. Override only the
worker's command, as separate arguments without a shell.

Set health checks per service.

- **Web.** Use your app's existing HTTP health check.
- **Continuous worker.** Skip HTTP checks and restart the process if it exits.
  `Report worker polling.` appears after the pool reaches the primary. It
  doesn't prove table access, so also watch for old pending requests.
- **One-off worker.** Use the [exit code and saved status](SERVICE.md#pick-up-at-most-one-report).

## Keep the original request

Save the approved report ID and month before sending. If the reply gets
lost, sign in as the same user and send the original body to `POST /reports/requests/confirm`, or the
`/api/reports` equivalent if your app uses it. Don't create a new ID.
[Route responses](../postgres-worker/route.md#try-an-interrupted-request) are
unchanged, including 202 for a pending report.

## What we checked

One Linux arm64 image with Node 24.24.0 and `pg` 8.23.1 ran both commands.
A Next.js 16.5.2 test app returned 200 on its status route. Separately, we
inserted the two example requests using the writer role. The worker finished
one per pass over TLS, then reported `idle`. The continuous worker picked up
a third request and exited cleanly on SIGTERM. Each row took one attempt.

Check your own app’s save and read routes against staging before rollout.
