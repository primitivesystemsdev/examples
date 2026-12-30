CREATE TABLE readings (
    owner_key text COLLATE "C" NOT NULL CHECK (owner_key <> ''),
    station_id bigint NOT NULL CHECK (station_id > 0),
    observed_at timestamptz NOT NULL CHECK (isfinite(observed_at)),
    reading_id bigint NOT NULL CHECK (reading_id > 0),
    level_mm integer NOT NULL,
    -- This key also serves the export's filter and order.
    PRIMARY KEY (owner_key, station_id, observed_at, reading_id)
);

CREATE TABLE daily_exports (
    owner_key text COLLATE "C" NOT NULL CHECK (owner_key <> ''),
    request_id text COLLATE "C" NOT NULL CHECK (request_id <> ''),
    station_id bigint NOT NULL CHECK (station_id > 0),
    -- Python dates cover exactly this range.
    day date NOT NULL CHECK (day BETWEEN DATE '0001-01-01' AND DATE '9999-12-31'),
    state text NOT NULL DEFAULT 'pending'
        CHECK (state IN ('pending', 'ready', 'too_large', 'expired')),
    created_at timestamptz NOT NULL DEFAULT now(),
    rows integer CHECK (rows >= 0),
    parts integer CHECK (parts > 0),
    bytes integer CHECK (bytes > 0),
    sha256 text COLLATE "C" CHECK (sha256 ~ '^[0-9a-f]{64}$'),
    expires_at timestamptz,
    PRIMARY KEY (owner_key, request_id),
    CONSTRAINT daily_exports_metadata CHECK (
        num_nonnulls(rows, parts, bytes, sha256, expires_at)
        = CASE WHEN state IN ('ready', 'expired') THEN 5 ELSE 0 END
    )
);

CREATE INDEX daily_exports_pending
    ON daily_exports (created_at, owner_key, request_id)
    WHERE state = 'pending';

CREATE INDEX daily_exports_expiry
    ON daily_exports (expires_at, owner_key, request_id)
    WHERE state = 'ready';

CREATE TABLE daily_parts (
    owner_key text COLLATE "C" NOT NULL,
    request_id text COLLATE "C" NOT NULL,
    part integer NOT NULL CHECK (part >= 0),
    data bytea NOT NULL CHECK (octet_length(data) > 0),
    sha256 text COLLATE "C" NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
    PRIMARY KEY (owner_key, request_id, part),
    FOREIGN KEY (owner_key, request_id)
        REFERENCES daily_exports (owner_key, request_id)
);
