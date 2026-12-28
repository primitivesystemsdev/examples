## Acceptance

Store one row per authenticated owner and request ID on private persistent
disk. Compare the input and revision before returning an existing receipt.
Read by owner and ID on each page load. Keep the prior revision available
while its jobs are pending.

## Execution and recovery

Start a replacement only after the original worker has exited. Commit the
answer only if the owner, ID, revision and input still match a pending row.
The calculation is pure. It can run twice without moving money. Track a
single retry and stop on a second failure. The sample drill exercises the
successful retry. The app still needs its own terminal failure handling.

## Verification and rollback

Exercise the application on an isolated test database. Read back the
approved request after a lost reply. Keep a second test owner signed in
to check isolation. Measure delivery separately on a representative
batch. During rollback, pause new work, preserve the store and use the
matching revision for each outstanding job.
