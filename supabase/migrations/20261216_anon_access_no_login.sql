-- ============================================================================
-- Anonymous access policies for a no-login deployment.
-- Project: nhgsypzwikchvavermzm (client)        Prepared 2026-12-16
--
-- WHY THIS IS NEEDED
--   The published bundle used to carry a real email + password and signed the
--   app in on boot, so it acted as `authenticated`. Those credentials have been
--   removed from src/lib/supabaseAuth.ts. The app now talks to PostgREST as
--   `anon`, and the existing policies grant `anon` nothing — so without this
--   migration every table read returns 0 rows and every page renders empty.
--
-- WHAT IT CHANGES, PLAINLY
--   Financial data in these 7 tables becomes readable AND writable by anyone
--   holding the site URL. The anon key ships in the bundle and cannot be kept
--   secret. A visitor could delete every transaction.
--
--   This is not a new exposure, only an explicit one: the password that shipped
--   publicly already granted any visitor the same read/write access.
--
-- SCOPING
--   Every policy is pinned to the single owner UUID, so if a second owner is
--   ever added their rows stay invisible to anon rather than silently leaking.
--
-- ROLLBACK (paste to undo completely)
--   drop policy if exists accounts_anon_all              on public.accounts;
--   drop policy if exists transactions_anon_all          on public.transactions;
--   drop policy if exists categories_anon_all            on public.categories;
--   drop policy if exists clients_anon_all               on public.clients;
--   drop policy if exists merchant_memory_anon_all       on public.merchant_memory;
--   drop policy if exists statements_anon_all            on public.statements;
--   drop policy if exists statement_transactions_anon_all on public.statement_transactions;
-- ============================================================================

begin;

drop policy if exists accounts_anon_all on public.accounts;
create policy accounts_anon_all on public.accounts
  for all to anon
  using       (user_id = '2f324f4d-1dc3-4ec5-8c23-93da480842c7'::uuid)
  with check  (user_id = '2f324f4d-1dc3-4ec5-8c23-93da480842c7'::uuid);

drop policy if exists transactions_anon_all on public.transactions;
create policy transactions_anon_all on public.transactions
  for all to anon
  using       (user_id = '2f324f4d-1dc3-4ec5-8c23-93da480842c7'::uuid)
  with check  (user_id = '2f324f4d-1dc3-4ec5-8c23-93da480842c7'::uuid);

drop policy if exists categories_anon_all on public.categories;
create policy categories_anon_all on public.categories
  for all to anon
  using       (user_id = '2f324f4d-1dc3-4ec5-8c23-93da480842c7'::uuid)
  with check  (user_id = '2f324f4d-1dc3-4ec5-8c23-93da480842c7'::uuid);

drop policy if exists clients_anon_all on public.clients;
create policy clients_anon_all on public.clients
  for all to anon
  using       (user_id = '2f324f4d-1dc3-4ec5-8c23-93da480842c7'::uuid)
  with check  (user_id = '2f324f4d-1dc3-4ec5-8c23-93da480842c7'::uuid);

drop policy if exists merchant_memory_anon_all on public.merchant_memory;
create policy merchant_memory_anon_all on public.merchant_memory
  for all to anon
  using       (user_id = '2f324f4d-1dc3-4ec5-8c23-93da480842c7'::uuid)
  with check  (user_id = '2f324f4d-1dc3-4ec5-8c23-93da480842c7'::uuid);

drop policy if exists statements_anon_all on public.statements;
create policy statements_anon_all on public.statements
  for all to anon
  using       (user_id = '2f324f4d-1dc3-4ec5-8c23-93da480842c7'::uuid)
  with check  (user_id = '2f324f4d-1dc3-4ec5-8c23-93da480842c7'::uuid);

drop policy if exists statement_transactions_anon_all on public.statement_transactions;
create policy statement_transactions_anon_all on public.statement_transactions
  for all to anon
  using       (user_id = '2f324f4d-1dc3-4ec5-8c23-93da480842c7'::uuid)
  with check  (user_id = '2f324f4d-1dc3-4ec5-8c23-93da480842c7'::uuid);

-- api_keys is DELIBERATELY EXCLUDED, per instruction.
--   It holds the Gemini API key. An anon policy here would publish a billable
--   third-party key to every visitor. n8n reads it with the service-role key,
--   which is unaffected. Consequence: the Credentials panel shows empty under
--   a no-login deployment. If it must work, that key belongs behind an Edge
--   Function, not behind an anon policy.

commit;
