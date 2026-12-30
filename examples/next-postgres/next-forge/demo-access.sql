-- One explicit grant for the existing synthetic orders. Never reassign a saved queue.
CREATE TABLE primitive_reports.demo_access (
  owner text PRIMARY KEY CHECK (owner = 'demo-alice'),
  org_id text NOT NULL,
  user_id text NOT NULL,
  enabled boolean NOT NULL DEFAULT true
);
