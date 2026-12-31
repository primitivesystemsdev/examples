# Resume 200 separate PDFs after the first 73

Use this when an operator needs one monthly file per account. This local
worker runs the [statement job](../jobs/statements.ts) once per remaining
account. It sends no mail and calls no service.

Already started? [Check the original folder](#check-the-original-folder).
Keep the inputs, renderer and disk together.

## Start a new batch

Use a fresh examples checkout with Node 24.24+ on 24.x or 26.15.1+
on 26.x and npm 11. Choose an unused private folder. The install
downloads the locked dependencies and replaces this example’s `node_modules`.

```sh
cd examples/statement-pdf &&
  npm ci --workspaces=false --ignore-scripts --omit=dev --no-audit --no-fund &&
  node --test --test-isolation=none batch/batch.test.mjs &&
  node batch/demo.mjs start "$HOME/november-statements"
```

## Check the original folder

The synthetic run deliberately stops after 73 complete files. From
`examples/statement-pdf`, use the **same folder** even if you lost the reply.

```sh
node batch/demo.mjs check "$HOME/november-statements"
```

If `remaining` is zero, you’re done. On an error, stop and investigate.
If you see pending files and no worker is active, continue in the same folder.

```sh
node batch/demo.mjs resume "$HOME/november-statements" &&
  node batch/demo.mjs check "$HOME/november-statements"
```

`check` only reads. Expect 73 reused and 127 written on resume, then 200
verified and zero remaining. Open the individual PDFs in the folder. Each
filename binds the file bytes and account to the approved batch.

To reuse [runBatch](batch.mjs), replace the [demo fixture](demo.mjs) with a
server-only `loadApproved()` returning
`{ owner, revision, statements }` in fixed order or `null` if the signed-in
operator cannot access the entire batch. Use a fresh lookup each time.
`readStatement(folder, loadApproved, account)` rechecks access before returning
bytes or `null` for a pending file. Keep the directory outside the web root.
The filenames include account IDs. Only the app should have access.

Use one writer on persistent private disk. Keep the original inputs, renderer
and locked dependencies. A damaged file, gap or changed approval stops resume.
Restore the original folder before continuing. A lost tail looks unfinished
and may render again. Keep sending and billing outside this retry loop.
