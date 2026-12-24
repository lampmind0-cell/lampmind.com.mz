-- Isolated D1 only. Lifetime singleton: never delete or reset an attempted row.
CREATE TABLE IF NOT EXISTS catalogue_binding_smoke(
 singleton INTEGER PRIMARY KEY CHECK(singleton=1),
 state TEXT NOT NULL CHECK(state IN('off','approved','reserved','settled','rejected','unknown','incident')),
 utc_day TEXT NOT NULL DEFAULT '',snapshot_ms INTEGER NOT NULL DEFAULT 0,
 not_before_ms INTEGER NOT NULL DEFAULT 0,expires_ms INTEGER NOT NULL DEFAULT 0,
 remaining_neurons INTEGER NOT NULL DEFAULT 0 CHECK(remaining_neurons BETWEEN 0 AND 10000),
 reserved INTEGER NOT NULL DEFAULT 0 CHECK(reserved IN(0,16)),
 used INTEGER CHECK(used BETWEEN 0 AND 16),
 input_tokens INTEGER CHECK(input_tokens BETWEEN 0 AND 512),
 output_tokens INTEGER CHECK(output_tokens BETWEEN 0 AND 32),
 provider_neurons TEXT,answer TEXT,at_ms INTEGER,completed_ms INTEGER
);
INSERT OR IGNORE INTO catalogue_binding_smoke(singleton,state) VALUES(1,'off');
