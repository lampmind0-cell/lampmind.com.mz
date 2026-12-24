-- SQLite/D1 reference schema, NOT deployed. Trusted Worker only; no browser SQL access.
PRAGMA foreign_keys=ON;
CREATE TABLE ai_review_provider(
 provider TEXT PRIMARY KEY CHECK(provider IN('cloudflare','gemini')),
 account_scope TEXT NOT NULL UNIQUE, free_only INT NOT NULL CHECK(free_only IN(0,1)),
 utc_day TEXT NOT NULL, observed_ms INTEGER NOT NULL, observed_neurons INTEGER NOT NULL CHECK(observed_neurons>=0),
 daily_neuron_limit INTEGER NOT NULL CHECK(daily_neuron_limit BETWEEN 0 AND 6800),
 daily_request_limit INTEGER NOT NULL CHECK(daily_request_limit BETWEEN 1 AND 1000),
 daily_input_limit INTEGER NOT NULL CHECK(daily_input_limit BETWEEN 1 AND 4096000),
 daily_output_limit INTEGER NOT NULL CHECK(daily_output_limit BETWEEN 1 AND 512000),
 CHECK(provider!='cloudflare' OR daily_neuron_limit<=6800)
);
CREATE TABLE ai_review_model(provider TEXT NOT NULL, model TEXT NOT NULL, PRIMARY KEY(provider,model), FOREIGN KEY(provider) REFERENCES ai_review_provider);
CREATE TABLE ai_review_plan(
 tenant TEXT NOT NULL, actor TEXT NOT NULL, active INT NOT NULL CHECK(active IN(0,1)),
 credit_units INTEGER NOT NULL CHECK(credit_units>=0),
 daily_requests INTEGER NOT NULL CHECK(daily_requests BETWEEN 1 AND 100),
 daily_neurons INTEGER NOT NULL CHECK(daily_neurons BETWEEN 1 AND 500),
 max_stages INTEGER NOT NULL CHECK(max_stages BETWEEN 1 AND 2),
 PRIMARY KEY(tenant,actor)
);
CREATE TABLE ai_review_entitlement(
 tenant TEXT NOT NULL, actor TEXT NOT NULL, service TEXT NOT NULL CHECK(service IN('chatbot','website','document','slides','image')),
 PRIMARY KEY(tenant,actor,service), FOREIGN KEY(tenant,actor) REFERENCES ai_review_plan
);
CREATE TABLE ai_review_service_cap(service TEXT PRIMARY KEY, daily_neurons INTEGER NOT NULL);
INSERT INTO ai_review_service_cap VALUES('chatbot',2200),('website',1300),('document',1200),('slides',800),('image',500);
CREATE TABLE ai_review_pipeline(
 tenant TEXT NOT NULL, actor TEXT NOT NULL, pipeline_id TEXT NOT NULL, service TEXT NOT NULL,
 quote_id TEXT NOT NULL, quote_expires_ms INTEGER NOT NULL, max_units INTEGER NOT NULL CHECK(max_units>=1),
 max_stages INTEGER NOT NULL CHECK(max_stages BETWEEN 1 AND 2), PRIMARY KEY(tenant,actor,pipeline_id),
 FOREIGN KEY(tenant,actor,service) REFERENCES ai_review_entitlement
);
CREATE TABLE ai_review_hold(
 tenant TEXT NOT NULL, actor TEXT NOT NULL, pipeline_id TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN('draft','review')),
 provider TEXT NOT NULL REFERENCES ai_review_provider(provider), account_scope TEXT NOT NULL, model TEXT NOT NULL,
 service TEXT NOT NULL, utc_day TEXT NOT NULL, at_ms INTEGER NOT NULL,
 held_units INTEGER NOT NULL CHECK(held_units>=1), held_neurons INTEGER NOT NULL CHECK(held_neurons>=0),
 held_requests INTEGER NOT NULL CHECK(held_requests=1), held_input INTEGER NOT NULL CHECK(held_input>=0),
 held_output INTEGER NOT NULL CHECK(held_output>=0), usd_micros INTEGER NOT NULL CHECK(usd_micros=0),
 state TEXT NOT NULL DEFAULT 'reserved' CHECK(state IN('reserved','settled','uncertain')),
 used_units INTEGER, used_neurons INTEGER, used_requests INTEGER,used_input INTEGER,used_output INTEGER,
 PRIMARY KEY(tenant,actor,pipeline_id,role),
 FOREIGN KEY(tenant,actor,pipeline_id) REFERENCES ai_review_pipeline,
 FOREIGN KEY(provider,model) REFERENCES ai_review_model,
 CHECK((state IN('reserved','uncertain') AND used_units IS NULL AND used_neurons IS NULL AND used_requests IS NULL AND used_input IS NULL AND used_output IS NULL)
 OR (state='settled' AND used_units IS NOT NULL AND used_neurons IS NOT NULL AND used_requests IS NOT NULL AND used_input IS NOT NULL AND used_output IS NOT NULL AND used_units BETWEEN 0 AND held_units AND used_neurons BETWEEN 0 AND held_neurons AND used_requests BETWEEN 0 AND held_requests AND used_input BETWEEN 0 AND held_input AND used_output BETWEEN 0 AND held_output AND ((used_requests=0 AND used_units=0 AND used_neurons=0 AND used_input=0 AND used_output=0) OR (used_requests=1 AND used_units=held_units))))
);
CREATE VIEW ai_review_meter AS SELECT *,
 CASE WHEN state='settled' THEN used_units ELSE held_units END AS m_units,
 CASE WHEN state='settled' THEN used_neurons ELSE held_neurons END AS m_neurons,
 CASE WHEN state='settled' THEN used_requests ELSE held_requests END AS m_requests,
 CASE WHEN state='settled' THEN used_input ELSE held_input END AS m_input,
 CASE WHEN state='settled' THEN used_output ELSE held_output END AS m_output
 FROM ai_review_hold;
-- A single INSERT is atomic and SQLite serializes writers: every concurrent reservation
-- observes committed earlier reservations. No read-then-write race in Worker.
CREATE TRIGGER ai_review_admit BEFORE INSERT ON ai_review_hold BEGIN
 SELECT CASE WHEN NEW.state!='reserved' OR NEW.utc_day!=strftime('%Y-%m-%d',NEW.at_ms/1000,'unixepoch') THEN RAISE(ABORT,'invalid_state_or_day') END;
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM ai_review_provider p WHERE p.provider=NEW.provider AND p.account_scope=NEW.account_scope AND p.free_only=1 AND p.utc_day=NEW.utc_day AND p.observed_ms<=NEW.at_ms AND NEW.at_ms-p.observed_ms<=60000) THEN RAISE(ABORT,'provider_not_verified') END;
 SELECT CASE WHEN EXISTS(SELECT 1 FROM ai_review_hold WHERE provider=NEW.provider AND account_scope=NEW.account_scope AND state='uncertain') THEN RAISE(ABORT,'reconcile_first') END;
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM ai_review_plan p JOIN ai_review_pipeline q USING(tenant,actor) WHERE p.tenant=NEW.tenant AND p.actor=NEW.actor AND p.active=1 AND q.pipeline_id=NEW.pipeline_id AND q.service=NEW.service AND q.quote_expires_ms>NEW.at_ms AND q.max_stages<=p.max_stages) THEN RAISE(ABORT,'quote_or_plan') END;
 SELECT CASE WHEN NEW.role='review' AND NOT EXISTS(SELECT 1 FROM ai_review_hold h WHERE h.tenant=NEW.tenant AND h.actor=NEW.actor AND h.pipeline_id=NEW.pipeline_id AND h.role='draft' AND h.state='settled' AND h.model!=NEW.model) THEN RAISE(ABORT,'review_requires_distinct_settled_draft') END;
 SELECT CASE WHEN (SELECT count(*) FROM ai_review_hold h WHERE h.tenant=NEW.tenant AND h.actor=NEW.actor AND h.pipeline_id=NEW.pipeline_id)>=(SELECT max_stages FROM ai_review_pipeline q WHERE q.tenant=NEW.tenant AND q.actor=NEW.actor AND q.pipeline_id=NEW.pipeline_id) THEN RAISE(ABORT,'stage_limit') END;
 SELECT CASE WHEN NEW.held_units+COALESCE((SELECT SUM(m_units) FROM ai_review_meter h WHERE h.tenant=NEW.tenant AND h.actor=NEW.actor AND h.pipeline_id=NEW.pipeline_id),0)>(SELECT max_units FROM ai_review_pipeline q WHERE q.tenant=NEW.tenant AND q.actor=NEW.actor AND q.pipeline_id=NEW.pipeline_id) THEN RAISE(ABORT,'quote_limit') END;
 SELECT CASE WHEN NEW.held_units+COALESCE((SELECT SUM(m_units) FROM ai_review_meter h WHERE h.tenant=NEW.tenant AND h.actor=NEW.actor),0)>(SELECT credit_units FROM ai_review_plan p WHERE p.tenant=NEW.tenant AND p.actor=NEW.actor) THEN RAISE(ABORT,'credit_limit') END;
 SELECT CASE WHEN NEW.held_requests+COALESCE((SELECT SUM(m_requests) FROM ai_review_meter h WHERE h.tenant=NEW.tenant AND h.actor=NEW.actor AND h.utc_day=NEW.utc_day),0)>(SELECT daily_requests FROM ai_review_plan p WHERE p.tenant=NEW.tenant AND p.actor=NEW.actor) THEN RAISE(ABORT,'actor_request_limit') END;
 SELECT CASE WHEN NEW.held_neurons+COALESCE((SELECT SUM(m_neurons) FROM ai_review_meter h WHERE h.tenant=NEW.tenant AND h.actor=NEW.actor AND h.utc_day=NEW.utc_day),0)>(SELECT daily_neurons FROM ai_review_plan p WHERE p.tenant=NEW.tenant AND p.actor=NEW.actor) THEN RAISE(ABORT,'actor_neuron_limit') END;
 SELECT CASE WHEN NEW.held_neurons+COALESCE((SELECT SUM(m_neurons) FROM ai_review_meter h WHERE h.tenant=NEW.tenant AND h.utc_day=NEW.utc_day),0)>500 THEN RAISE(ABORT,'tenant_neuron_limit') END;
 SELECT CASE WHEN NEW.held_neurons+COALESCE((SELECT SUM(m_neurons) FROM ai_review_meter h WHERE h.service=NEW.service AND h.utc_day=NEW.utc_day),0)>(SELECT daily_neurons FROM ai_review_service_cap WHERE service=NEW.service) THEN RAISE(ABORT,'service_neuron_limit') END;
 SELECT CASE WHEN NEW.held_neurons+COALESCE((SELECT SUM(m_neurons) FROM ai_review_meter h WHERE h.provider=NEW.provider AND h.utc_day=NEW.utc_day),0)>(SELECT daily_neuron_limit-observed_neurons FROM ai_review_provider WHERE provider=NEW.provider) THEN RAISE(ABORT,'global_neuron_limit') END;
 SELECT CASE WHEN NEW.held_requests+COALESCE((SELECT SUM(m_requests) FROM ai_review_meter h WHERE h.provider=NEW.provider AND h.utc_day=NEW.utc_day),0)>(SELECT daily_request_limit FROM ai_review_provider WHERE provider=NEW.provider) THEN RAISE(ABORT,'provider_requests') END;
 SELECT CASE WHEN NEW.held_input+COALESCE((SELECT SUM(m_input) FROM ai_review_meter h WHERE h.provider=NEW.provider AND h.utc_day=NEW.utc_day),0)>(SELECT daily_input_limit FROM ai_review_provider WHERE provider=NEW.provider) THEN RAISE(ABORT,'provider_input_limit') END;
 SELECT CASE WHEN NEW.held_output+COALESCE((SELECT SUM(m_output) FROM ai_review_meter h WHERE h.provider=NEW.provider AND h.utc_day=NEW.utc_day),0)>(SELECT daily_output_limit FROM ai_review_provider WHERE provider=NEW.provider) THEN RAISE(ABORT,'provider_output_limit') END;
END;
-- Reserved records cannot be deleted or rewritten. Reconciliation of uncertain records
-- needs a separately reviewed founder-only correction event design; never release automatically.
CREATE TRIGGER ai_review_update BEFORE UPDATE ON ai_review_hold BEGIN
 SELECT CASE WHEN OLD.state!='reserved' OR NEW.state NOT IN('settled','uncertain') OR NEW.tenant IS NOT OLD.tenant OR NEW.actor IS NOT OLD.actor OR NEW.pipeline_id IS NOT OLD.pipeline_id OR NEW.role IS NOT OLD.role OR NEW.provider IS NOT OLD.provider OR NEW.account_scope IS NOT OLD.account_scope OR NEW.model IS NOT OLD.model OR NEW.service IS NOT OLD.service OR NEW.utc_day IS NOT OLD.utc_day OR NEW.at_ms IS NOT OLD.at_ms OR NEW.held_units IS NOT OLD.held_units OR NEW.held_neurons IS NOT OLD.held_neurons OR NEW.held_requests IS NOT OLD.held_requests OR NEW.held_input IS NOT OLD.held_input OR NEW.held_output IS NOT OLD.held_output OR NEW.usd_micros IS NOT OLD.usd_micros THEN RAISE(ABORT,'immutable_hold') END;
END;
CREATE TRIGGER ai_review_delete BEFORE DELETE ON ai_review_hold BEGIN SELECT RAISE(ABORT,'no_delete'); END;

CREATE TRIGGER ai_review_pipeline_update BEFORE UPDATE ON ai_review_pipeline BEGIN SELECT RAISE(ABORT,'immutable_quote'); END;
CREATE TRIGGER ai_review_pipeline_delete BEFORE DELETE ON ai_review_pipeline BEGIN SELECT RAISE(ABORT,'immutable_quote'); END;
