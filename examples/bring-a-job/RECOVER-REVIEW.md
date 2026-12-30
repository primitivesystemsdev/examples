# Lost the terminal review before submitting?

Use this only if `review` ended without showing its output and you **never tried to submit**.
If you're unsure, [read the original records](https://github.com/primitivesystemsdev/examples/blob/main/examples/bring-a-job/TERMINAL.md#read-the-original-records) instead. Never repeat an upload or submission to recover a reply.

Wait for the helper to exit. Keep the original private folder, machine, OS user and shell from [Review one run](https://github.com/primitivesystemsdev/examples/blob/main/examples/bring-a-job/TERMINAL.md#review-one-run).
Point `trial` at the absolute path of the verified `terminal.mjs` beside this page with its SDK installed. The `hosted-trial-55f3ed59` download lacks this option.
Keep both development IDs exported and use the original local worker ID and input file.

```sh
(
  set +x
  unset JOBS_API_KEY || exit 1
  node "${trial:?}" read "${records:?}" --review "${local_id:?}" < "${input_file:?}"
)
```

This reads `trial.sqlite`, `comparison.json`, `result.json`, `preview.json` and `deployed.json` locally. It checks the original input bytes and saved answer against the prepared review. It cannot submit, authorize spending or confirm the version is still active.

Only exit 0 with `prepared` recovers the review. Compare the IDs, version, digest, hashes and estimate, then keep the folder path and `reviewSha256` together. Resume **after** the review command with the original pre-upload checks and separate approval. If the command fails, the original hashes are missing or anything differs, stop and keep the records intact.
