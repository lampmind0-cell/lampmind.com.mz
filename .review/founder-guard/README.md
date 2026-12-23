# Founder administration guard – isolated review draft (not deployed)

## Status
Read-only inspection of the staging Supabase project confirmed the isolated lab schema, RPC and table are absent, and zero synthetic Auth users, sessions and MFA factors remain. Earlier attempted staging transaction failed syntax then was interrupted, and no successful founder-operation test was confirmed. No production change or real personal data used. Do not mark this backend or a login flow operational.

## Safety and scope
The proposed SQL creates ONLY new staging objects, with an empty founder allowlist. It does not alter existing policies, users, sessions, storage, publishing, payments, programmes or products. Never apply to production. No account bootstrap or signup. No service key. No real account IDs or credentials in the files. Owner chooses and authenticates as founder; enrollment and verified TOTP require the owner. No self-promotion. Client calls invoker RPC only after verified auth; all reads/writes still enforced by RLS. This is an isolated draft, never public site content. The SQL does not publish a product. The real production deployment requires separate migration and authorisation.

## Local test
Use a new **disposable** local PostgreSQL cluster and database named lampmind_guard_test. Run `psql -X -v ON_ERROR_STOP=1 -d lampmind_guard_test -f run-local.sql`. The mock Auth schema exists only in one transaction and refuses to run if auth exists or the database name differs. No auth DELETE/UPDATE operations occur. All fixtures are artificial. Test cases exercise RLS and current role/session predicate with mock Auth, NOT Supabase login/MFA issuance or API integration. Database-level test results must be recorded before claiming success. The rollback closes the one transaction; confirm all three cleanup booleans true. A production schema cannot be substituted.

## Rollout gates
1. Review local PASS and staging schema preflight; agree scope. Stage the isolated migration with separately authorized change; check staging project identifier explicitly outside the SQL.
2. Enroll/verify founder MFA using standard Supabase TOTP challenge and verify; test anon and non-founder denied even if AAL2, founder AAL1 denied, founder AAL2 allowed only for the isolated draft; use real token tests in test environment with synthetic accounts only and owner-controlled login. Verify session revocation and role withdrawal using sandbox/test controls; no alteration of genuine users. Check RLS/permissions and advisors.
3. Audit existing production tables, RPC and storage policies; deploy explicit individually reviewed RLS changes and check public workflows. Audit private child data separately. No reuse of insecure legacy administration or local browser "admin" flags.
4. Only after owner verification and explicit authorization, enable founder-only production route. Keep containment on failure. No automatic promotion. Real data access prohibited until tested policy gates. 
5. Rollback: leave public site on containment; do not re-enable weak auth. Isolated staging SQL can be rolled back before commit; after separate staged application, retire only these known new objects after snapshot/review; never drop auth, shared application tables or existing policies.

References: Supabase official docs: https://supabase.com/docs/guides/auth/auth-mfa; https://supabase.com/docs/guides/auth/sessions; https://supabase.com/docs/guides/database/postgres/row-level-security.
