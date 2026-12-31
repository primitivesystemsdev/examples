BEGIN;
INSERT INTO statement_pdf.approved_statements (account, revision, month, page_count)
VALUES ('AC-00102', 'r1', '2026-11', 2);
INSERT INTO statement_pdf.statement_pages
  (account, revision, page_count, page, code, received, picked, returns)
VALUES
  ('AC-00102', 'r1', 2, 1, 'WHX-002', 493, 1319, 3),
  ('AC-00102', 'r1', 2, 2, 'WHX-001', 440, 1240, 0);
INSERT INTO statement_pdf.site_access (viewer, account, code)
VALUES ('reader', 'AC-00102', 'WHX-001'), ('reader', 'AC-00102', 'WHX-002');
COMMIT;
