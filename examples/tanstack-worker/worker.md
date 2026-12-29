# Pick up the November export after a restart

Use Node 24.24+ on 24.x. These commands run from the app root without installing dependencies. The tests use temporary directories. Run them before changing the worker.

For a new request, save November once. If you may have saved it already, skip to the status check.

```sh
node --run test:worker &&
node --run worker -- request november 2026-11
```

Close the terminal after `pending`. In a new terminal, run this from the original app root. Start here too if you missed the reply.

```sh
node --run worker -- status november
```

Check for `november` and `2026-11`. Stop on any error or mismatch. If `succeeded`, go straight to saving the file. If `pending` and no worker is running, finish only this request.

```sh
node --run worker -- work-checked november 2026-11 &&
node --run worker -- status november
```

`work-checked` checks the month again before pickup or replay. Expect 100,000 rows and 2,377,880 bytes. If the reply is lost, start with the status check. Never use `work-next` to recover a reply. It can run a different export.

## Save the finished CSV

On macOS or Linux, use a local disk with hard link support. From the app root, run

```sh
node --run save:csv -- november 2026-11 november.csv
```

The command reads the saved result, checks its month, size and SHA-256 against the receipt, then writes a new `first-export/november.csv`. It leaves the queue and any existing file alone. If you missed the reply, check the same file from the app root.

```sh
node --run save:csv -- --check november 2026-11 november.csv
```

A `verified` result means the bytes match. This reads the existing file and leaves it in place. To get another copy, change only the filename in the save command.

To pipe a CSV to another command, check that `node --run save:csv -- --help`
lists `--stdout`. Use `node --run save:csv -- --stdout november 2026-11` as
the producer. It verifies the month and stored bytes before sending the CSV.
Check both exit codes and discard partial output on failure. For files, use
the save command above. Shell redirection can truncate an existing CSV.

## Pick up work without an ID

`work-next` finishes the oldest pending request, whoever saved it. Skip this section if you share the demo. In a new app that only you use, save `november` as the only request. Before pickup, check the queue.

```sh
node --run worker -- summary
```

Continue only if it prints `{"pending":1,"completed":0}`.

```sh
node --run worker -- work-next
node --run worker -- work-next
```

The first pickup finishes `november`. The second prints `{"status":"idle"}`.

## Check the CSV in TanStack Start

This is optional. After installing the app's normal dependencies, start the Node app on loopback from its root. In a POSIX shell, run `LOCAL_EXPORT_DEMO=1 npm run dev -- --host 127.0.0.1`. Open `/first-export` on the printed local URL. Check the page after each command. Reloading only reads state. By default the demo is off.

The page checks only the ID `november` and tells you what to run next.

- Pending means the request is saved and no part of a result is.
- Ready means the saved CSV matched its recorded byte count and SHA-256 digest when the page loaded, and both are the values expected for this sample. The server reads the CSV to check it but never sends it to the page.
- Could not confirm means the database was busy or unreadable, or something saved differs from the sample. Reload once. The page never repairs or reruns anything.

`status` and a repeated `work-checked` report the saved receipt without rereading the CSV, so they can say succeeded when the page cannot confirm it. For a fresh run, use a separate project. The page only checks the ID `november`.

```sh
node --run worker -- request november-2 2026-11 &&
node --run worker -- work-checked november-2 2026-11 &&
node --run save:csv -- november-2 2026-11 november-2.csv
```

The page will still check only `november`. Do not delete the database to clear the message if others use it, because it holds their requests too.

The queue and results live in `first-export/first-export.sqlite`. CSV copies sit beside it. Keep that local directory private and persistent.

Keep this exercise on your machine. Remove the demo route before deployment. Real reports need authentication, ownership checks on each request and read, private storage and a retention policy.
