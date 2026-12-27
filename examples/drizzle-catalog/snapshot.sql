-- Disposable PostgreSQL database with the Typesense guide's public books table.
-- Run once as the loader, outside the web request. Use a fresh batch UUID each time.
BEGIN;
CREATE TABLE catalog_batches (
  batch uuid PRIMARY KEY,
  owner text NOT NULL,
  requested boolean NOT NULL DEFAULT false,
  after_id integer NOT NULL DEFAULT 0 CHECK (after_id >= 0),
  done boolean NOT NULL DEFAULT false CHECK (NOT done OR requested)
);
CREATE TABLE catalog_books (
  batch uuid REFERENCES catalog_batches,
  id integer NOT NULL CHECK (id > 0),
  document jsonb NOT NULL CHECK (octet_length(document::text) <= 16384),
  PRIMARY KEY (batch, id)
);

-- One statement freezes the active books and the exact fields allowed into search.
WITH edition AS (
  INSERT INTO catalog_batches (batch, owner)
  VALUES ('0d498590-a15a-427e-9521-76d724b5fc36', 'alice') RETURNING batch
)
INSERT INTO catalog_books (batch, id, document)
SELECT edition.batch, books.id, jsonb_build_object(
  'title', title, 'authors', CASE WHEN json_typeof(authors::json) = 'array' THEN authors::json ELSE json_build_array(authors) END,
  'publication_year', COALESCE(publication_year, 0),
  'average_rating', COALESCE(average_rating, 0),
  'image_url', COALESCE(image_url, ''),
  'ratings_count', COALESCE(ratings_count, 0)
)
FROM edition CROSS JOIN books
WHERE books.deleted_at IS NULL;
COMMIT;
