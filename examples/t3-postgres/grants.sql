-- Run once with psql after T3 and the worker have created their tables.
-- Only an administrator should write this table. Keep each owner key stable.
BEGIN;
CREATE TABLE primitive_reports.report_grants (
  user_id varchar(255) PRIMARY KEY REFERENCES public.:"users_table"(id) ON DELETE CASCADE,
  owner text COLLATE "C" UNIQUE NOT NULL CHECK (octet_length(owner) BETWEEN 1 AND 256),
  enabled boolean NOT NULL DEFAULT false
);

GRANT USAGE ON SCHEMA primitive_reports TO :"app_role", :"worker_role";
GRANT SELECT ON primitive_reports.report_grants TO :"app_role";
GRANT SELECT, INSERT ON primitive_reports.jobs TO :"app_role";
GRANT SELECT, UPDATE ON primitive_reports.jobs TO :"worker_role";
GRANT SELECT ON primitive_reports.demo_orders TO :"worker_role";
COMMIT;
