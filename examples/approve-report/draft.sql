-- Run once by hand, only in a fresh, disposable primitive_worker_demo database.
-- A second run fails at CREATE TABLE and changes nothing.
BEGIN;
DO $$
BEGIN
  IF current_database() <> 'primitive_worker_demo' THEN
    RAISE EXCEPTION 'Use a fresh primitive_worker_demo database';
  END IF;
END
$$;

CREATE TABLE public."ReportDraft" (
  owner text COLLATE "C" NOT NULL,
  id text COLLATE "C" NOT NULL,
  month text NOT NULL,
  approved boolean NOT NULL DEFAULT false,
  PRIMARY KEY (owner, id)
);

INSERT INTO public."ReportDraft" (owner, id, month)
VALUES ('demo-alice', 'november', '2026-11');

COMMIT;
