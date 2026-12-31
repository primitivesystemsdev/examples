-- Run once after schema.sql as the same owner. Fails if either table exists.
-- Give the app's restricted reader SELECT on both tables, as for the existing ones.
-- An earlier GRANT ON ALL TABLES does not cover tables created later.
BEGIN;

-- Commit this row before the first submission. Insert JSON.stringify(approval) and
-- JSON.stringify(plan), where plan is the unchanged result of prepareStatement.
-- json keeps the original text. jsonb would reorder properties and break the input hash.
CREATE TABLE statement_pdf.hosted_approvals (
  account text NOT NULL,
  revision text NOT NULL,
  approval json NOT NULL,
  plan json NOT NULL,
  PRIMARY KEY (account, revision),
  FOREIGN KEY (account, revision)
    REFERENCES statement_pdf.approved_statements (account, revision),
  -- Allow only the reviewed fields and an origin without credentials, path or query.
  -- IS TRUE also rejects missing values, which a plain CHECK would accept.
  CONSTRAINT reviewed_approval CHECK ((
    approval::jsonb - ARRAY[
      'origin', 'workspaceId', 'projectId', 'versionId', 'revision',
      'inputSha256', 'pdfSha256', 'bytes', 'bundleSha256', 'ceilingMicroUsd'
    ] = '{}'::jsonb
    AND approval ->> 'origin' ~ '^https://[^/?#@[:space:]]+$'
    AND approval ->> 'revision' = revision
  ) IS TRUE),
  -- Bind the saved arguments to this account and the approved input hash.
  -- idempotencyKey is a derived request ID, not an API key.
  CONSTRAINT saved_plan CHECK ((
    plan::jsonb - ARRAY['name', 'params'] = '{}'::jsonb
    AND (plan -> 'params')::jsonb - ARRAY['input', 'idempotencyKey'] = '{}'::jsonb
    AND plan ->> 'name' = 'statements'
    AND plan #>> '{params,idempotencyKey}' ~ '^[a-f0-9]{64}$'
    AND plan #>> '{params,input,account}' = account
    AND encode(sha256(convert_to((plan #> '{params,input}')::text, 'UTF8')), 'hex')
      = approval ->> 'inputSha256'
  ) IS TRUE)
);

-- Insert only id, versionId and job from the accepted create response.
-- No row means the submission outcome is unknown. It does not mean that nothing was sent.
-- The reader compares version_id with the approval, so a mismatch is kept but never served.
CREATE TABLE statement_pdf.hosted_receipts (
  account text NOT NULL,
  revision text NOT NULL,
  run_id text NOT NULL UNIQUE CHECK (run_id ~ '^run_[a-f0-9]{32}$'),
  version_id text NOT NULL CHECK (version_id ~ '^ver_[a-f0-9]{32}$'),
  job text NOT NULL CHECK (job = 'statements'),
  PRIMARY KEY (account, revision),
  FOREIGN KEY (account, revision)
    REFERENCES statement_pdf.hosted_approvals (account, revision)
);

CREATE TRIGGER immutable_hosted_approval
  BEFORE UPDATE OR DELETE OR TRUNCATE ON statement_pdf.hosted_approvals
  FOR EACH STATEMENT EXECUTE FUNCTION statement_pdf.reject_change();

CREATE TRIGGER immutable_hosted_receipt
  BEFORE UPDATE OR DELETE OR TRUNCATE ON statement_pdf.hosted_receipts
  FOR EACH STATEMENT EXECUTE FUNCTION statement_pdf.reject_change();

COMMIT;
