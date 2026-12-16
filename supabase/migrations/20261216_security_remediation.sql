-- ============================================================================
-- Security remediation: close anonymous read access to financial data.
-- Prepared 2026-12-16. NOT YET APPLIED. Review before running.
--
-- WHY
--   All 27 public views are SECURITY DEFINER, so they execute with the view
--   owner's rights and bypass RLS entirely. A caller holding only the public
--   anon key (which ships in every SPA bundle by design) can therefore read
--   the full financial dataset without authenticating at all. Verified live
--   against project nhgsypzwikchvavermzm on 2026-12-16.
--
-- DEPENDENCY - READ THIS FIRST
--   Applying Part 1 alone will make the app appear EMPTY. The frontend has no
--   login screen; it authenticates via credentials compiled into the bundle.
--   Once the views respect RLS, a real session is required. Part 1 must ship
--   TOGETHER WITH a real sign-in path, or after it. Do not apply in isolation.
--
-- ROLLBACK
--   Part 1: alter view <name> set (security_invoker = off);
--   Part 2: alter table <name> disable row level security;
-- ============================================================================

-- Requires PostgreSQL 15+. Supabase projects are 15 or 17; verify first:
--   select current_setting('server_version');

begin;

-- ---------------------------------------------------------------------------
-- PART 1 - make every view respect the CALLER's RLS instead of the owner's.
-- ---------------------------------------------------------------------------
alter view public.monthly_summaries            set (security_invoker = on);
alter view public.vw_account_analytics         set (security_invoker = on);
alter view public.vw_account_health            set (security_invoker = on);
alter view public.vw_account_summary           set (security_invoker = on);
alter view public.vw_account_transactions      set (security_invoker = on);
alter view public.vw_accounts                  set (security_invoker = on);
alter view public.vw_cashflow                  set (security_invoker = on);
alter view public.vw_categories                set (security_invoker = on);
alter view public.vw_category_spend            set (security_invoker = on);
alter view public.vw_client_summary            set (security_invoker = on);
alter view public.vw_client_top_categories     set (security_invoker = on);
alter view public.vw_client_top_merchants      set (security_invoker = on);
alter view public.vw_credit_card_utilization   set (security_invoker = on);
alter view public.vw_dashboard_accounts        set (security_invoker = on);
alter view public.vw_dashboard_due_cards       set (security_invoker = on);
alter view public.vw_dashboard_summary         set (security_invoker = on);
alter view public.vw_merchant_spend            set (security_invoker = on);
alter view public.vw_merchant_transactions     set (security_invoker = on);
alter view public.vw_merchants                 set (security_invoker = on);
alter view public.vw_monthly_spend             set (security_invoker = on);
alter view public.vw_statement_summary         set (security_invoker = on);
alter view public.vw_statement_transactions    set (security_invoker = on);
alter view public.vw_statements                set (security_invoker = on);
alter view public.vw_transaction_details       set (security_invoker = on);
alter view public.vw_transaction_search        set (security_invoker = on);
alter view public.vw_transaction_trends        set (security_invoker = on);
alter view public.vw_transactions              set (security_invoker = on);

-- ---------------------------------------------------------------------------
-- PART 2 - enable RLS on the three tables that currently have none.
--
-- Deliberately NOT one blanket policy: these three have different access
-- models, per CLAUDE.md's instruction not to apply the same policy to all.
-- ---------------------------------------------------------------------------

-- application_settings: non-secret app config, readable by any signed-in user;
-- only service_role writes. Rows flagged is_sensitive are never client-readable.
alter table public.application_settings enable row level security;

create policy application_settings_read_authenticated
  on public.application_settings for select
  to authenticated
  using (is_sensitive = false);

-- audit_logs: append-only history. Readable by signed-in users, writable only
-- by service_role (n8n). No update/delete policy at all, by design.
alter table public.audit_logs enable row level security;

create policy audit_logs_read_authenticated
  on public.audit_logs for select
  to authenticated
  using (true);

-- notifications: per-user. Each user sees only their own rows.
-- Column user_id confirmed present in the live schema on 2026-12-16.
alter table public.notifications enable row level security;

create policy notifications_read_own
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid());

commit;

-- ---------------------------------------------------------------------------
-- VERIFY AFTER APPLYING - all of these must return 0 rows for the anon key:
--   curl -H "apikey: <ANON>" \
--     "https://<ref>.supabase.co/rest/v1/vw_transactions?select=id&limit=1"
-- ---------------------------------------------------------------------------
