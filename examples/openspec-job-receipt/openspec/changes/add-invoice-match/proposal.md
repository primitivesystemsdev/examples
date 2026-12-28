## Why

A bookkeeper asks how few invoices could explain a payment. The page can
close before the calculation finishes. A fresh session must find the same
request. Assume a 10-second request limit, 90 seconds for the largest batch
and a five-minute delivery target. These are planning assumptions.

## What Changes

- Save the approved batch before acknowledging the request.
- Let a separate process calculate the minimum and keep the result.
- Let the owner retrieve the request even if the first reply disappears.

## Capabilities

### New Capabilities

- `invoice-match` — recover a saved calculation after the caller disconnects.

### Modified Capabilities

None.

## Impact

The sample app has one private persistent disk and no queue. Use one
SQLite file and one worker. An existing queue that meets the deadline
would remove the need for another queue. On separate machines, use a
shared durable store. No payment is collected or changed.
