## ADDED Requirements

### Requirement: Recover an accepted invoice calculation

The system SHALL retain an accepted calculation for its authenticated
owner under the original request ID, approved input and revision.

#### Scenario: R1 Lost reply

- **WHEN** the app commits a request and exits before returning its receipt
- **THEN** the original owner can read the pending request without another submission

#### Scenario: R2 Interrupted work

- **WHEN** a worker exits before saving the answer for a 125-cent payment with invoices of 50, 75 and 100 cents
- **THEN** its replacement can finish the same job with a minimum of two invoices

#### Scenario: R3 Different owner

- **WHEN** another owner with no request uses the same ID
- **THEN** that owner sees neither the pending receipt nor the completed answer

#### Scenario: R4 Changed input

- **WHEN** the original owner uses the same ID for a different payment
- **THEN** the request conflicts and the existing answer remains unchanged

#### Scenario: R5 Completed job

- **WHEN** a worker attempts to pick up the completed request
- **THEN** the worker skips it and exactly one stored answer remains
