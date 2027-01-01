# Run a background job after the Chainlit chat closes

How do you let someone approve a calculation, close the chat and see the
answer in a new session? This demo uses `AskActionMessage` to confirm a
stock forecast. The request lives in SQLite. A separate Python process
runs 100,000 simulated months, even if the Chainlit server has stopped.

This is a single-user demo for a private machine. Every chat sees the same
synthetic shop and can approve its forecast. Keep the server on loopback.
No model, API key or real inventory is needed.

**Already queued or unsure?** [Find the original forecast](#if-the-reply-was-lost). Don’t prepare another shop to check.

## Try it

Use Python 3.11–3.13 with SQLite. Review [the app](app.py), [the local worker](forecast.py)
and [the dependencies](requirements.txt) before installing. Some Chainlit
dependencies build from source and run their own setup code.
The install includes [Primitive’s local forecast example](https://github.com/primitivesystemsdev/examples/tree/1d814551a6f980d911316e28d5096063832bfdb9/python/first_worker)
from a pinned release. From this demo folder in Bash or Zsh, copy the
files to a fresh private directory outside the checkout.

```sh
umask 077
demo=$(mktemp -d "$HOME/chainlit-forecast.XXXXXXXX") &&
  cp app.py forecast.py chainlit.md requirements.txt "$demo/" &&
  cd "$demo" &&
  pwd &&
  python3 -m venv .venv &&
  .venv/bin/python -m pip install -r requirements.txt &&
  .venv/bin/python forecast.py prepare
```

Keep the printed directory for the rest of the demo. Expect `ready`.
Stop if any step fails.
Run the following command from that directory.

```sh
.venv/bin/chainlit run app.py --host 127.0.0.1
```

1. Choose **Cancel**. Type `status` and check that nothing was queued.
2. Start a new chat and choose **Queue forecast**. Wait for **Queued**,
   close the tab and stop Chainlit with Ctrl+C.
3. In the same terminal, run the worker while Chainlit is stopped.

   ```sh
   .venv/bin/python forecast.py status
   .venv/bin/python forecast.py work
   ```

   Expect `pending` and then `succeeded`. A second `work` prints the saved
   result without repeating the calculation.
4. Start Chainlit again with the command above. A new chat should show
   **49,415 of 100,000** months with a stockout, without asking for
   approval again.

## If the reply was lost

Stop the app and worker. Check `.venv/bin/python forecast.py status` in
the original directory. Keep the same files and use just one worker.
If the state is `pending`, the same `work` command can finish it. If
it’s `succeeded`, read the saved answer. Checking status can record a
completed result locally. It never starts the simulation.
If it is `unconfirmed`, follow the [receipt recovery steps](https://github.com/primitivesystemsdev/examples/blob/1d814551a6f980d911316e28d5096063832bfdb9/python/first_worker/PROJECT.md#recover-a-missing-local-receipt)
with `.venv/bin/python`. Stop if the files are missing or the receipt
cannot be verified. Never repeat preparation or approval to find a result.
