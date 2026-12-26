-- Private staging table. Preserve the exact input bytes and JSON text.
CREATE TABLE report_trials (
  owner_id text NOT NULL,
  request_id text NOT NULL,
  original bytea NOT NULL,
  answer text NOT NULL,
  receipt text NOT NULL,
  PRIMARY KEY (owner_id, request_id)
);
