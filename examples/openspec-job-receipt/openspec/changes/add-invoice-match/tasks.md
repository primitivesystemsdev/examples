## 1. Accept one request

- [ ] 1.1 Store the approved batch, discard the reply and confirm one pending receipt on a fresh app read (R1).
- [ ] 1.2 Verify a second account sees no receipt before or after completion (R3).
- [ ] 1.3 Submit a deliberately conflicting synthetic payment in a separate test and check the original answer (R4).

## 2. Recover the answer

- [ ] 2.1 Interrupt a disposable test worker and verify the replacement returns two invoices under the same ID (R2).
- [ ] 2.2 Verify a completed request cannot be picked up again and exactly one answer remains (R5).
- [ ] 2.3 Test terminal failure after the retry limit and measure the delivery deadline with a representative workload.
- [ ] 2.4 Record the application results and remaining gaps in receipt.md.
