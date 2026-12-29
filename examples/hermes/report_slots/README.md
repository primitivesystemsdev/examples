# Will a second report miss its deadline?

One report takes 90 seconds and the next takes 45. Each customer expects
a result within 100 seconds of asking. Can they share one worker?

Run these commands after [installing the plugin](#install-in-hermes).

```sh
hermes report-slots 90000 45000 100000
hermes report-slots 90000 45000 100000 --gap-ms 35000
hermes report-slots 90000 45000 89999
```

| Case | One slot | Two independent slots |
| --- | --- | --- |
| Both ask at once | The second waits 90 seconds and finishes 35 seconds late | Both meet the deadline |
| The second asks 35 seconds later | The second waits 55 seconds and finishes exactly on time | Both meet the deadline |
| Both ask at once with 89,999 ms each | Both miss | The first still misses by 1 ms |

`firstOnTimeSlots` is the smallest slot count that works for this pair.
`minimumGapForOneMs` is how far apart the requests must arrive for one
slot to suffice, in the given order. Both are `null` if a report is too
slow on its own. Measure the slow step before adding workers in that case.

## Install in Hermes

Use [Hermes Agent v1.1.2](https://github.com/NousResearch/hermes-agent/releases/tag/v1.1.2)
with the Python plugin SDK. Check `hermes plugins list` first. If
`report_slots` is already installed, review that copy before proceeding.

From the root of a trusted, clean Git checkout of
[Primitive examples](https://github.com/primitivesystemsdev/examples), review
`examples/hermes/report_slots/` at a published commit. Plugins can run
code with your permissions. Check that the full commit printed by
`git rev-parse HEAD` is the one you reviewed. In Bash or Zsh, install
that version into the active Hermes profile and leave it disabled.

```sh
rev=$(git rev-parse --verify HEAD) &&
hermes plugins install 'primitivesystemsdev/examples#examples/hermes/report_slots' --ref "$rev" --no-enable
```

The installer uses the network. Stop on a warning you don't understand.
To opt in, run `hermes plugins enable report_slots`. Use a new terminal
invocation for the examples above. To turn it off, run
`hermes plugins disable report_slots`.

## Use your own timings

Supply the first duration, second duration and target time in whole
milliseconds from 1 to 86,400,000. The arrival gap defaults to zero and
can be up to 86,400,000. Time each report alone on representative hardware.
For a pure, repeatable calculation, round each measured duration up to at
least 1 ms. Use synthetic inputs. Keep raw results and traces private.

The command uses local arithmetic. The plugin reads no files, starts no
processes and makes no network requests. It adds one agent tool,
`compare_report_slots`, with `first_ms`, `second_ms`, `deadline_ms`
and optional `gap_ms`. Use only synthetic or approved numbers in chat.
Your agent and model provider may see them.

This is Primitive First Worker's two-request calculation for an empty,
first-in, first-out queue. A slot handles one report at a time. Each
report takes the same time in parallel as it does alone. Before choosing
a queue, test concurrent runs against shared CPU and database limits.
Allow for startup, retries and other delays outside your measurements.
For larger bursts, [replay a timing trace](https://github.com/primitivesystemsdev/examples/blob/c61a24f63b6d7fa58e99e22439ad52ece924ffad/docs/how-many-background-workers.md#use-your-own-timings).

## Check the example

From the examples checkout root, run
`python3 -ISB examples/hermes/check_pair.py` with Python 3.11+ and Node
24.24 on 24.x or 26.15.1 on 26.x. It compares the two-request calculation
with [First Worker’s FIFO replay](https://github.com/primitivesystemsdev/examples/blob/c61a24f63b6d7fa58e99e22439ad52ece924ffad/worker-pilot/replay.mjs)
and checks the one-millisecond boundary. Node is only needed for this test.

With the [Hermes SDK](https://github.com/NousResearch/hermes-agent/blob/d8778557d325ba4ad5c7da02ec9717c7e7b72e66/apps/docs/content/en/developer-guide/plugins/sdk-guide.md#test-a-plugin-offline)
available to Python, run `python3 -B examples/hermes/check_sdk.py`
to check the command and tool in memory without a chat session.
