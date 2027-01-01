# Run a paired WER bootstrap after closing Jupyter

Across six synthetic clips, the candidate speech recognizer made one error
and the baseline made three. Drop the first speaker and they tie. How much
does the change in word error rate (WER) depend on who spoke?

Four speakers fit comfortably in a notebook. With 2,000 speakers,
10,000 bootstrap draws take **20 million speaker picks**. Save just the
counts after scoring both models. A separate CPU process can finish the
bootstrap after you close Jupyter.

## Save one comparison

Use Python 3.14+ with SQLite on one machine with persistent local storage.
Start in the folder that contains `python/` in the unpacked example or
the examples checkout. In Bash or Zsh, put the unchanged
[Primitive worker](../first_worker/app_jobs/jobs.py) beside
[the calculation](calculation.py) in a new private folder. No installs.
If you already submitted or lost a reply, skip setup and [check the save](#check-the-save).

```sh
trial="$HOME/speaker-check"
cd ./python &&
  mkdir -m 700 "$trial" &&
  mkdir "$trial/paired_evaluation" &&
  cp LICENSE "$trial/" &&
  cp paired_evaluation/*.py first_worker/app_jobs/jobs.py "$trial/paired_evaluation/" &&
  cd "$trial"
```

Stop if setup fails. For different synthetic scores, [submit a file](#submit-a-file)
instead. For the six sample clips, run this once.

```sh
python3 -EBS -m paired_evaluation submit
```

```text
pending | 4 speakers | pooled WER 18.75% -> 6.25% | 10,000 draws (40,000 speaker picks)
```

## Check the save

Close Jupyter. In a fresh terminal, check the original folder. This
compares `approved-counts.json` and the calculation revision to the
SQLite receipt without submitting or running work.

```sh
cd "$HOME/speaker-check" &&
  python3 -EBS -m paired_evaluation confirm
```

For `pending`, run **one** worker after checking no worker is active.
Keep that terminal open until it finishes. For `succeeded`, skip to
the last command. Stop on errors.

```sh
python3 -EBS -m paired_evaluation run &&
  python3 -EBS -m paired_evaluation result
```

```json
{"change_pp": -12.5, "middle_95_pp": [-33.33, 14.29]}
```

The candidate's pooled WER fell by 12.5 percentage points. We resample
whole speakers with replacement, keeping both error counts together.
With seed 7 the middle 95% of draws spans zero. A different speaker mix
can reverse the result. Four speakers tell us little about new voices.

After an interruption, **confirm first**. `Jobs.work_approved` checks
the counts and calculation revision, restarts pending work from the
beginning and reuses saved results. On a mismatch or missing file,
stop and check the original disk and folder.

Keep the original code and Python environment. Only `calculation.py`
is checked for code changes. One operator starts each job manually.
The counts and result stay on local disk.

Run the [offline tests](test_worker.py) from the checkout's `python/`
directory or the private folder with
`python3 -EBS -m unittest -v paired_evaluation.test_worker`.

## Submit a file

[Score six synthetic clips](https://github.com/h-gunasekara/cookbook/blob/652dd0cf547126f690ecafe28ebb29c9fff88016/notebooks/en/compare_ctc_by_speaker.ipynb)
in a local notebook on the same machine. Once you have the speaker
table `counts`, you can skip the resampling cells. Set up a fresh trial
folder as above, then run this cell before submitting. Keep one row
per independent speaker in the original order for reproducible draws.

```python
import json
from pathlib import Path

with (Path.home() / "speaker-check" / "counts.json").open("x") as output:
    json.dump(list(counts.values()), output, separators=(",", ":"))
```

```sh
python3 -EBS -m paired_evaluation submit --counts counts.json
```

Then [check the save](#check-the-save). Each row holds
`[reference words, baseline errors, candidate errors]`.
The four sample speakers give this entire file.

```json
[[6,2,0],[4,0,1],[3,1,0],[3,0,0]]
```

Use a UTF-8 JSON array up to 64 KiB, 2–2,000 rows, integers from 0 to
1,000,000 and at least one reference word per speaker. Insertions can
make errors exceed words. Keep speaker IDs, audio and transcripts out.
