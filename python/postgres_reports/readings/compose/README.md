# Run a FastAPI CSV worker with Docker Compose

What happens to an export when FastAPI restarts? Save a day of station
readings, discard the response body and restart the API **before** a worker
exists. Then let a separate Python process build the CSV from PostgreSQL.

Use Docker with Linux containers and a current Compose plugin. Everything
runs on one computer. The demo publishes no ports. You don’t need to set up
a database, install Python or create a Primitive account. Building downloads images and
Python wheels. Review [the services](compose.yaml) and [build](Dockerfile)
first. Only use the supplied synthetic data.

## Recover a request

If you might have saved `daily-1`, skip setup and stay in this folder
with the same Compose project. Check that the original `db` is still up.

```sh
docker compose ps -a
docker compose exec -T api python demo.py check
```

If the API stopped and the database is still running, start just that
API container with `docker compose start api`, then check again. For
`pending`, [start the worker](#finish-the-export) if needed. For `ready`,
go straight to `finish`. Stop on an error, missing request or missing
database. A second POST can't tell you what happened to the first.

The demo keeps PostgreSQL data on a temporary filesystem. Stopping or recreating **db** loses
the readings, queue and receipts. Restarting **api** leaves them intact.

## Save one request

Start in this directory in a fresh checkout or extracted download.
Use the local Docker engine. Check `docker compose ls --all` first.
If you're already using `readings-demo`, leave that project alone.
Check that no environment variable or override file changes the project
or services. On Linux the database container needs to read both
`../schema.sql` and `seed.sql`.

```sh
docker compose up -d --wait api
docker compose exec -T api python demo.py save
```

The client checks for an existing receipt, sends one POST and discards
the body after HTTP 202. Stop if either command fails. Use the recovery
steps above if you missed the reply.

```sh
docker compose restart api
docker compose up -d --wait api
docker compose exec -T api python demo.py check
```

Look for `North daily-1 is pending.` The new API process found the
original request in PostgreSQL. No worker has run yet.

## Finish the export

```sh
docker compose up -d worker
docker compose exec -T api python demo.py finish
```

Expect both lines.

```text
North verified 1,001 rows, 2 parts and all checksums.
South received 404 for the receipt and both parts.
```

The [client](demo.py) reads the exact CSV bytes for North. It checks
that readings for a different station, day and account stayed out. The
[seed data](seed.sql) includes all three. You can run `finish` again
after stopping just the worker. If it times out, check status and
`docker compose logs worker`. Keep the original database running.

Once you're done, check `docker compose ps -a` and remove only this demo.
This discards its database and the two locally built images.

```sh
docker compose down --rmi local
```

## Use this pattern in an app

- If a query fits the request and cancellation is fine, keep it there.
  If you already have a queue that meets the deadline, use it.
- [The API](api.py) uses a pretend account header on loopback. Anyone
  inside the container can select either account. In a real app use your
  signed-in session, check CSRF protection and resolve the approved
  station and day on the server. [The router](../routes.py) checks
  access again for each part.
- Run [the worker process](../service.py) separately. Use the same
  durable PostgreSQL primary with separate roles and private credentials.
  Replace the demo roles, passwords and temporary storage. Never put
  production credentials in Compose files or the image.
- [The CSV builder](../worker.py) reads the data when it runs. It saves
  both parts and the receipt in one transaction. This example caps exports
  at 200,000 rows. Downloads expire after 24 hours. If the worker is
  down, cleanup waits for it to return. Keep the receipt ID.
