## What survives acceptance

<!-- Identify the caller's saved request ID, authenticated owner, input identity,
approved revision, commit point, read operation and deadline. Use no real data. -->

## Recovery cases

Supply an application test and record its observation for each case.
Keep unknowns open. A local reference run belongs in a separate note.

| Case | Expected behavior | Application test | Observed |
| --- | --- | --- | --- |
| R1 Lost reply | Discard the reply after commit. A fresh caller finds one job under the original identity without submitting. | TBD | Unchecked |
| R2 Interrupted work | Stop the test worker after computation and before saving. A replacement finishes the same job. | TBD | Unchecked |
| R3 Different owner | Another owner cannot see the request or its result. | TBD | Unchecked |
| R4 Changed input | A conflicting use of the same ID cannot overwrite the approved work. | TBD | Unchecked |
| R5 Completed job | A later pickup cannot change the verified answer. Count saved results separately from attempts. | TBD | Unchecked |

## Unknown or failed outcome

<!-- What can be checked without writing, who can decide on retries and when do they stop? -->
