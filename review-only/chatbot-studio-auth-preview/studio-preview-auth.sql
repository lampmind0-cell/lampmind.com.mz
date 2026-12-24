-- Isolated private preview D1 only. No Supabase writes, no production.
CREATE TABLE IF NOT EXISTS studio_preview_auth_attempts(
 id TEXT PRIMARY KEY,stamp_ms INTEGER NOT NULL,utc_day TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN('login','mfa')),
 ip_digest TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS studio_auth_by_kind ON studio_preview_auth_attempts(kind, stamp_ms, ip_digest);
CREATE INDEX IF NOT EXISTS studio_auth_daily ON studio_preview_auth_attempts(utc_day);
