## What survives acceptance

The signed-in bookkeeper chooses an ID before approval. Keep that ID
across reloads. The server checks ownership and approval, then commits
the owner, ID, input and calculation revision together. Only then may it
return 202. A lookup checks the authenticated owner and ID without
creating a job. Verify the input identity and revision before displaying
the answer. Distinguish time to acceptance from the five-minute result target.

## Recovery cases

| Case | Expected behavior | Application test | Observed |
| --- | --- | --- | --- |
| R1 Lost reply | Find one pending job without another submit | Discard the response after commit, restart the app and read the same ID | Unchecked |
| R2 Interrupted work | The same job finishes | Exit a disposable worker after calculation, start a replacement and expect two invoices | Unchecked |
| R3 Different owner | Reveal no job or result | Read as another test owner while pending and again after completion | Unchecked |
| R4 Changed input | Reject reuse of the ID | Change the payment to 100 cents in a separate conflict test and verify the old answer remains | Unchecked |
| R5 Completed job | Only one answer is saved | Try another pickup and compare the result count with the number of attempts | Unchecked |

## Unknown or failed outcome

If the store is unavailable, stop. Restore the original store before
checking the receipt. An operator may retry one interrupted pure
calculation once after confirming the original worker has stopped.
If that also fails, retain the request and show a terminal failure.
An uncertain save does not authorize another submission.
