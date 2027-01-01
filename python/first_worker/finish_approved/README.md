# Finish one approved owner's report

**Lost the worker's reply?** [Check the saved state](#check-while-the-app-is-down)
before running anything else. Never submit or approve again to check.

Two owners have a report called `may`, and the other owner's was saved first.
`finish.py` finishes only the one you approved. Without arguments it makes one call to
`Jobs.work_approved` and never picks up other work, resubmits or runs `init`.

It needs Python 3.11+ and a checkout or new scaffold whose `Jobs` has
`work_approved`. Use the [FastAPI router](../app_jobs/README.md) in your app as `report_jobs`.
Keep existing queues on the release that created them. For a new trial,
[generate `report_jobs/` from the 0.0.14 wheel](https://github.com/primitivesystemsdev/examples/releases/tag/python-worker-a6c9bfed).
Follow “Adapt the calculation” in the generated README for your own function.

## Try it

Copy [finish.py](finish.py) and [test_finish.py](test_finish.py) beside `report_jobs/`. From that folder, run

```sh
python3 -EsB -m unittest -v test_finish
```

In the source checkout, run the same command from `finish_approved/`.
The tests use the real `jobs.py`, a synthetic calculation and temporary
queues. They don't test your own `calculation.py`.

## Supply the approval

Send one UTF-8 JSON object, up to 128 KiB, with exactly these fields.

```json
{
  "owner": {"type": "int", "value": 7},
  "key": "may",
  "revision": "<64 lowercase hex characters from the approval>",
  "batch": {"payment": 125, "invoices": [50, 75]}
}
```

In the included invoice calculation, the two invoices cover 125 cents.
Use your actual approved inputs and revision. An ID like `may` can exist in
more than one account.

For a UUID owner, use `{"type": "uuid", "value": "<lowercase hyphenated UUID>"}`.
An integer owner must be from 1 through `2**63 - 1`.

Have trusted server code export the original approval record with Python's
`json.dumps`. Use the validated `model_dump()` batch, including defaults.
Never build the approval from browser input, a receipt or the queue.

The adapter refuses duplicate keys, extra or missing fields and numbers
that `json.dumps` would write differently, such as `1e2`, `17.50` or `-0`.
`17` and `17.0` are different approvals. `Jobs` limits the encoded batch
to 64 KiB.

## Check while the app is down

If a worker stopped without showing its answer, wait for it to exit. Use
the original release. Export `REPORT_DB` as the original absolute queue
path and set `APPROVAL_FILE` to the private server export above. Run beside
`report_jobs/`.

```sh
python3 -EsB finish.py --check < "${APPROVAL_FILE:?}"
```

This reads the default SQLite queue in read-only mode. It matches the
typed owner, ID, revision and exact batch. It never runs the calculation.
Keep the queue and its journal mode fixed. For a WAL database, use the
signed-in GET instead. Even a read can create SQLite files in WAL mode.

- `succeeded` (exit 0) means the result is saved. Restart the app and GET
  the original URL as the same owner to see it.
- `pending` (exit 3) means no answer was saved at the time of the check.
  Work may have started. Investigate before deciding whether to run it again.
- On any other outcome, stop. Keep the original database and journal together.
  If SQLite needs to roll back a write, this check stops. Use the original
  app to recover the receipt.

## Finish the report

1. Stop other workers. GET the original report URL as the same owner. Continue
   only if it is pending and its `revision` and `inputSha256` match the approval.
2. Use the release that accepted the report and its Python environment.
   Export `REPORT_DB` as the original absolute path.
3. Set `APPROVAL_FILE` to the exported file, readable only by you. Put only
   the path in the shell, never the JSON. From the folder containing `finish.py`, run

   ```sh
   python3 -EsB finish.py < "$APPROVAL_FILE"
   ```

4. Follow the result, then delete the exported file when you no longer need it.

| Output | Exit | Next step |
| --- | --- | --- |
| `Saved.` | 0 | GET the original URL as the same owner. |
| `Already finished.` | 0 | Nothing ran. GET the original URL as the same owner. |
| `Stop (...)` | 1 | GET the original URL as the same owner and stop. Check the approval, `REPORT_DB` and release. |
| `Refused.` | 2 | The queue is untouched. Correct the server export. Don't edit the approval by hand. |

`Stop (Conflict)` means the approval doesn't match this queue or release.
Treat a killed process, missing output or any other exit code as `Stop`.
The result may already be saved. The adapter never retries.

## What it trusts

- The person running it, the app folder, its Python environment, `REPORT_DB`
  and the approval export. The adapter can't verify who approved the JSON.
- One worker at a time and one persistent local disk. SQLite may need write
  access to recover an interrupted write.
- A repeatable calculation without outside effects. An interrupted run can
  repeat it. Only `calculation.py` is hashed, so keep its helpers and
  dependencies unchanged too.

Output contains no owner, key, batch, result or path. Python prints and
warnings from the calculation are discarded. Logs, files and child
processes it creates are outside this protection.
