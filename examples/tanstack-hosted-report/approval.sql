-- Run once after next-hosted-report/schema.sql. The app role needs only
-- SELECT and UPDATE (receipt) on report_trials. Keep grant edits admin-only.
BEGIN;
ALTER TABLE report_trials ADD COLUMN spend_review_sha256 text
  CHECK (spend_review_sha256 ~ '^[a-f0-9]{64}$');

-- Recheck under the row lock in case the grant was withdrawn after authorization.
-- Consume it on the claim. Saving the eventual receipt needs no second grant.
CREATE FUNCTION claim_report_trial() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.spend_review_sha256 IS NULL OR
     OLD.spend_review_sha256 IS DISTINCT FROM (OLD.receipt::jsonb->>'reviewSha256') THEN
    RETURN NULL;
  END IF;
  NEW.spend_review_sha256 := NULL;
  RETURN NEW;
END;
$$;
CREATE TRIGGER claim_report_trial BEFORE UPDATE OF receipt ON report_trials
  FOR EACH ROW WHEN ((OLD.receipt::jsonb->>'status') = 'prepared')
  EXECUTE FUNCTION claim_report_trial();
COMMIT;

-- As admin in psql, bind owner_id (the test operator) and request_id from
-- preparation, and review_sha256 from the privately reviewed output.
-- Grant permission for one explicit approval click. Expect UPDATE 1.
-- UPDATE report_trials SET spend_review_sha256 = :'review_sha256'
-- WHERE owner_id = :'owner_id' AND request_id = :'request_id'
--   AND receipt::jsonb->>'status' = 'prepared'
--   AND receipt::jsonb->>'reviewSha256' = :'review_sha256';

-- Withdraw before claim. A committed claim may already have spent credit.
-- UPDATE report_trials SET spend_review_sha256 = NULL
-- WHERE owner_id = :'owner_id' AND request_id = :'request_id'
--   AND spend_review_sha256 = :'review_sha256';
