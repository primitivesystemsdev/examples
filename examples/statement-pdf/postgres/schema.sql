-- Run once as an owner role that the app does not use. Fails if the schema exists.
BEGIN;

CREATE SCHEMA statement_pdf;

CREATE TABLE statement_pdf.approved_statements (
  account text NOT NULL CHECK (account ~ '^AC-[0-9]{5}$'),
  revision text NOT NULL CHECK (revision ~ '^[A-Za-z0-9_-]{1,64}$'),
  month text NOT NULL CHECK (month ~ '^20[0-9]{2}-(0[1-9]|1[0-2])$'),
  page_count integer NOT NULL CHECK (page_count BETWEEN 1 AND 50),
  PRIMARY KEY (account, revision),
  UNIQUE (account, revision, page_count)
);

-- Repeating page_count stops anyone from adding a page beyond the approved total.
CREATE TABLE statement_pdf.statement_pages (
  account text NOT NULL,
  revision text NOT NULL,
  page_count integer NOT NULL,
  page integer NOT NULL CHECK (page BETWEEN 1 AND page_count),
  code text NOT NULL CHECK (code ~ '^[A-Z]{3}-[0-9]{3}$'),
  received integer NOT NULL CHECK (received BETWEEN 0 AND 99999),
  picked integer NOT NULL CHECK (picked BETWEEN 0 AND 99999),
  returns integer NOT NULL CHECK (returns BETWEEN 0 AND 99999),
  PRIMARY KEY (account, revision, page),
  UNIQUE (account, revision, code),
  FOREIGN KEY (account, revision, page_count)
    REFERENCES statement_pdf.approved_statements (account, revision, page_count)
);

-- Live permissions. Delete a row to revoke one site.
CREATE TABLE statement_pdf.site_access (
  viewer text NOT NULL CHECK (viewer <> ''),
  account text NOT NULL CHECK (account ~ '^AC-[0-9]{5}$'),
  code text NOT NULL CHECK (code ~ '^[A-Z]{3}-[0-9]{3}$'),
  PRIMARY KEY (viewer, account, code)
);

CREATE FUNCTION statement_pdf.reject_change() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'approved statements are immutable, insert a new revision';
END;
$$;

CREATE TRIGGER immutable_statement
  BEFORE UPDATE OR DELETE OR TRUNCATE ON statement_pdf.approved_statements
  FOR EACH STATEMENT EXECUTE FUNCTION statement_pdf.reject_change();

CREATE TRIGGER immutable_page
  BEFORE UPDATE OR DELETE OR TRUNCATE ON statement_pdf.statement_pages
  FOR EACH STATEMENT EXECUTE FUNCTION statement_pdf.reject_change();

COMMIT;
