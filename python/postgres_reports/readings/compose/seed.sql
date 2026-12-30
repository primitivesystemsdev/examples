-- Disposable Compose database only. Run as postgres after schema.sql.
BEGIN;

CREATE ROLE report_app LOGIN PASSWORD 'demo-app-only';
CREATE ROLE report_worker LOGIN PASSWORD 'demo-worker-only';
REVOKE ALL ON DATABASE reports FROM PUBLIC;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT CONNECT ON DATABASE reports TO report_app, report_worker;
GRANT USAGE ON SCHEMA public TO report_app, report_worker;
ALTER ROLE report_app IN DATABASE reports SET search_path = public;
ALTER ROLE report_worker IN DATABASE reports SET search_path = public;

GRANT SELECT ON daily_exports, daily_parts TO report_app;
GRANT INSERT (owner_key, request_id, station_id, day) ON daily_exports TO report_app;

GRANT SELECT ON readings TO report_worker;
GRANT SELECT (owner_key, request_id, station_id, day, state, created_at, expires_at),
      UPDATE (state, rows, parts, bytes, sha256, expires_at)
    ON daily_exports TO report_worker;
GRANT SELECT (owner_key, request_id), INSERT, DELETE ON daily_parts TO report_worker;

INSERT INTO readings (owner_key, station_id, observed_at, reading_id, level_mm)
SELECT 'int:1', 7, TIMESTAMPTZ '2026-03-08 04:05:06+00', id, 9
FROM generate_series(1, 1001) AS sample(id);

-- Neither neighboring UTC day, the other owner nor the other station belongs in the CSV.
INSERT INTO readings (owner_key, station_id, observed_at, reading_id, level_mm) VALUES
    ('int:1', 7, '2026-03-07 23:59:59+00', 1002, 10),
    ('int:1', 7, '2026-03-09 00:00:00+00', 1003, 11),
    ('int:2', 7, '2026-03-08 04:05:06+00', 1004, 12),
    ('int:1', 8, '2026-03-08 04:05:06+00', 1005, 13);

COMMIT;
