-- Apply only to a separate private preview D1 after explicit approval; not production.
CREATE TABLE IF NOT EXISTS catalogue_ai_control(
 singleton INTEGER PRIMARY KEY CHECK(singleton=1),enabled INTEGER NOT NULL CHECK(enabled IN(0,1)),free_plan_verified INTEGER NOT NULL CHECK(free_plan_verified IN(0,1)),
 utc_day TEXT NOT NULL,snapshot_ms INTEGER NOT NULL,free_neurons_remaining INTEGER NOT NULL CHECK(free_neurons_remaining BETWEEN 0 AND 10000),
 call_cap INTEGER NOT NULL CHECK(call_cap BETWEEN 0 AND 10),neuron_cap INTEGER NOT NULL CHECK(neuron_cap BETWEEN 0 AND 160)
);
INSERT OR IGNORE INTO catalogue_ai_control VALUES(1,0,0,'',0,0,0,0);
CREATE TABLE IF NOT EXISTS catalogue_ai_tenants(
 tenant TEXT PRIMARY KEY,active INTEGER NOT NULL CHECK(active IN(0,1)),valid_until_ms INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS catalogue_ai_requests(
 id TEXT PRIMARY KEY,tenant TEXT NOT NULL REFERENCES catalogue_ai_tenants(tenant),question TEXT NOT NULL,ip_digest TEXT NOT NULL,utc_day TEXT NOT NULL,created_ms INTEGER NOT NULL,
 reserved INTEGER NOT NULL CHECK(reserved=16),used INTEGER CHECK(used BETWEEN 0 AND 16),provider_neurons_text TEXT,
 state TEXT NOT NULL CHECK(state IN('reserved','settled','unknown','incident'))
);
CREATE INDEX IF NOT EXISTS catalogue_ai_day ON catalogue_ai_requests(utc_day,state);
CREATE INDEX IF NOT EXISTS catalogue_ai_tenant ON catalogue_ai_requests(tenant,utc_day);
CREATE INDEX IF NOT EXISTS catalogue_ai_ip ON catalogue_ai_requests(ip_digest,utc_day);
