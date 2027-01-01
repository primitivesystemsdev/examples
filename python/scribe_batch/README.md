# Resume a batch of saved ElevenLabs Scribe transcripts

How much of the call had overlapping speech? Use the word timestamps from a saved Scribe response to estimate the overlap. A single file only needs `python3 -EBS speaker_time.py call-01.json`. For a backlog, save the timings before starting the calculations. A separate Python process can finish the reports after you close the terminal.

Try two synthetic recordings. Stop after the first, reopen the queue and finish the second. No audio, API key, web server or new transcription is involved. This is a single-operator example on one persistent disk. Reuse an existing worker if you have one.

**Already started?** Return to the same private folder. [Read the saved receipts](#check-an-interrupted-batch) before retrying anything.

## Set up one fresh copy

Use Bash or Zsh on macOS or Linux with CPython 3.11+, SQLite and `shasum`. From a reviewed checkout of the examples repository, copy the files into a new private directory. Stop on any error.

```sh
umask 077
mkdir -m 700 "$HOME/scribe-trial" &&
  cp python/scribe_batch/*.py python/scribe_batch/call-*.json "$HOME/scribe-trial/" &&
  cd "$HOME/scribe-trial"
```

Save the [Primitive 0.0.13 wheel](https://github.com/primitivesystemsdev/examples/releases/download/python-worker-e1844525/primitive_fastapi_forecast_demo-0.0.13-py3-none-any.whl) here. Check the digest and generate the queue code. The calculation uses Python's standard library. No package installation is needed.

```sh
wheel=primitive_fastapi_forecast_demo-0.0.13-py3-none-any.whl
printf '%s  %s\n' '61d8450cb689f45f111d166f6af15e0866cffdbed8e57ef996a194d2d2c39147' "$wheel" |
  shasum -a 256 -c - &&
  env -u PYTHONHOME PYTHONPATH="./$wheel" python3 -BPS -c 'from first_worker.scaffold import main; main()' report_jobs --app-jobs &&
  cp speaker_time.py report_jobs/calculation.py
```

Review the generated `report_jobs/jobs.py`, the copied `calculation.py` and `batch.py`. Run the coverage check and four tests in temporary queues.

```sh
python3 -EBS -m unittest -v test_batch
```

## Stop after one call

```sh
python3 -EBS batch.py init &&
  python3 -EBS batch.py save call-01.json call-02.json &&
  python3 -EBS batch.py work --once
```

The caller saves two pending reports and exits. The worker saves one result and exits. Close the terminal. In a new terminal, open the same directory and check the receipts.

```sh
cd "$HOME/scribe-trial" &&
  python3 -EBS batch.py status call-01 call-02
```

Expect `call-01` to be `succeeded` and `call-02` to be `pending`. Finish the batch, then run the worker again. It should print `{"completed": 1}` and then `{"completed": 0}`.

```sh
python3 -EBS batch.py work &&
  python3 -EBS batch.py work &&
  python3 -EBS batch.py status call-01 call-02
```

| Recording | speaker_0 | speaker_1 | Any word | Multiple speakers |
| --- | ---: | ---: | ---: | ---: |
| call-01 | 1500 ms | 1000 ms | 2000 ms | 500 ms |
| call-02 | 250 ms | 500 ms | 750 ms | 0 ms |

Each speaker's overlapping words count once. In call-01 two speakers have words at the same time for 500 ms. These are word timestamps, so check the audio before interpreting overlap as an interruption. Speaker IDs are local to each call.

## Check an interrupted batch

Use `python3 -EBS batch.py status call-01 call-02` in the original folder. Status reads SQLite without the input files. Keep the folder, code and `calls.sqlite` with its sidecar files together. Each receipt includes the code revision and a digest of the saved timing data.

- A save can stop partway through. Check each ID. For an absent ID, first confirm the queue, original input and code. Save only missing approved calls. A reused ID with different timing data or code fails.
- For pending work, stop any previous worker first. Run `work` once from the original copy. It processes every pending call in this queue. Only one worker should run at a time. A calculation interrupted before commit can run again.
- Keep completed results. A missing queue, unexpected revision or changed input needs investigation. Do not initialize a replacement to recover an existing batch.

## Use your own files

Start a separate trial with private, single-channel Scribe JSON responses containing diarized words. Use opaque filenames such as `case-47.json`. The filename stem is the request ID. Only word start and end times rounded to milliseconds and speaker labels go into the input. Keep labels, timing data, source transcripts and receipts private. The script skips spacing, audio events and zero-length spans. Missing word times or speaker labels stop the save.

The digest covers the ordered timing spans and labels. Edits to transcript text alone leave it unchanged. Each normalized input and result must fit 64 KiB. For a longer recording, use `speaker_time.py` directly. Keep the calculation free of external writes or paid calls. The fixed owner is for one trusted operator. For a shared app, [use the authenticated owner's ID](../first_worker/app_jobs/README.md).
