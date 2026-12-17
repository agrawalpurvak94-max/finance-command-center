# Session Handover — 18 Dec 2026

Written for: the next Claude Code session, which is to carry out the VPS deployment.

Prepared 2026-12-17, end of session. Read this with `CLAUDE.md` ("Verified status as of 2026-12-17").

---

## 1. Where the system stands

| Piece | State |
| --- | --- |
| Frontend (Netlify) | Deployed and verified live. |
| Supabase `nhgsypzwikchvavermzm` | `ACTIVE_HEALTHY`, live, 26 accounts. |
| n8n C+D pollers/workers | All 4 active, label-wired, egress verified, one execution re-run green. |
| cc-parser-api | Up, `/health` 200. |
| Workflow E | Still deferred, never run end to end. |
| VPS | Not yet purchased. Package is built and current. |

## 2. Do this first, before anything else

The network dropped late in the 17 Dec session (the ISP's IPv6 route to `*.supabase.co`
died; IPv4 was fine). During that window the n8n container could not reach Supabase **even
by raw IPv4**, and a worker replay failed at `Load API Keys` with "service refused the
connection". Docker was then restarted and **egress was confirmed recovered at the close of the session**
(the container now gets `HTTP 401` from Supabase's REST root, i.e. the endpoint answers; the
earlier symptom was a timeout). A C worker replay that had failed at `Load API Keys` was
re-run and completed `success`. Re-check anyway before trusting the pipeline — if it has
regressed, both workers fail on every email, the pollers retry, and after 3 attempts tag the
mail `FCC Needs Review`.

```bash
docker ps --format "{{.Names}} | {{.Status}}"
docker exec fcc-local-n8n sh -c 'wget -q --timeout=25 -O /dev/null "https://nhgsypzwikchvavermzm.supabase.co/rest/v1/"; echo exit=$?'
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8000/health
```

`exit=0` means egress is healthy. Anything else: restart Docker Desktop, and if it persists
compare host vs container (`curl -4` from the host worked while the container did not —
that asymmetry points at Docker's NAT, not the ISP).

Then prove the pipeline end to end on a real email rather than assuming — see §4.

## 3. Known defect, not yet fixed

**A failed execution can still answer HTTP 200.** When a node fails before any respond
node is reached, the webhook returns 200 anyway. Seen on execution 2831: `Load API Keys`
failed, nothing was saved, caller saw 200. This is the same family as the
`responseMode: lastNode` defect fixed earlier, and it means **HTTP 200 is not proof that a
transaction or statement was saved.** Always confirm against the database. Fixing it
properly needs an error-output path wired to a `Respond Error` node (422/500) on both
workers.

## 4. Unverified from 17 Dec

The two Gmail labels were wired into both workers and confirmed present in the live n8n
database, but **never observed landing on a real email** — the Inbox was empty and the one
replay attempt died on the connectivity fault above.

- `Label_4` = `FCC/C Processed` (green) — added by C's `Mark Processed` node
- `Label_5` = `FCC/D Processed` (blue) — added by D's `Mark Processed` node

Both are added *alongside* the pre-existing shared `Label_2501108741879432547`
("Processed Statement", 410 messages), so nothing that depended on the old label broke.
To verify: wait for a real alert, or replay a message whose `transactions` row has been
deleted first — and if you delete a row to test, snapshot it with
`select to_jsonb(t) from public.transactions t where id = '...'` so it can be put back.

## 5. Still open (carried forward, in priority order)

1. **Poller Inbox scope.** Both pollers filter `labelIds: ["INBOX"]`, so archived mail is
   invisible to them. This is the root cause of the three HDFC UPI alerts that were
   silently dropped on 17 Dec. Switching to a label-exclusion query would fix it, but on
   first run would sweep 14 days of mail. Dedupe was proven safe (0 duplicates across 4
   replays), so the risk is low — **but confirm with the user before changing it.**
2. **Rotate the Supabase service-role JWT**, still hardcoded in the n8n worker/poller nodes.
   Also still pending: the Supabase DB password, the Google client secret pasted into chat,
   the DuckDNS token, and the server root password sitting in plaintext in a Cloudonfire
   email in `FCC Needs Review`. The client repo's git *history* still contains the nine
   deleted password fixture files.
3. **Credentials module** returns statement passwords in plaintext to the browser on a
   public URL. The user said "not needed now" to the `revoke` fix — do not re-apply it
   unasked, but do not treat it as resolved either.
4. **8 quarantined statements** — 6 IndusInd (parser template work), 2 ICICI (reconciliation).
5. RLS is disabled on `application_settings`, `audit_logs`, `notifications`; all 5 RPCs have
   a mutable `search_path`.
6. Netlify is **not** GitHub-linked (`deploy_source: "api"`). A push is not a deploy.
   Deploy with `npx -y @netlify/mcp@latest --site-id 91dced68-4d76-42ea-b73c-4a9829ea8031
   --proxy-path "<token>"` from a clean client-repo clone.

## 6. VPS deployment

Package: `deploy/fcc-vps-deploy.tar.gz` (225 KB, 121 files), rebuilt 17 Dec with the
**current** workflow exports. The previously packaged D poller was stale and lacked the
Gmail exclusions; deploying it would have reprocessed the HDFC year-end and IndusInd annual
statements and double-counted a full financial year. If you rebuild the package, re-export
from live first and check the poller query still carries its exclusions.

Runbook: `docs/workflows/CLOUD_VM_DEPLOYMENT_CHECKLIST.md`. Floor: 2 vCPU / 4 GB / 50 GB.
Hetzner CX22/23 researched (~EUR 4.50-5/mo, no India DC); the cheaper India-hosted options
were flagged for independent reliability checking before trusting unattended financial
infrastructure to them.

The Supabase migration runbook still exists only in chat — it was never written to a file,
pending the new account's credentials.

## 7. Standing rules

- **Never invent, guess, derive or pattern-match a password.** The source of record is
  `Card Registry - Prakash Singh.xlsx` in the cc-parser repo. This rule was broken once
  earlier in the project; it must not recur.
- `transactions` and `statement_transactions` are separate ledgers and are never summed
  together. Financial Pulse reads `transactions` only.
- Architecture is frozen. Extend, never redesign. No project-wide refactoring.
- Credential-bearing paths (`workflows/`, `deploy/`, `n8n workflows/`, `docs/workflows/`,
  `.env.local.bak*`) are gitignored and must stay out of git.

---

## 8. Merchant Center showed 0 txns / ₹0 on every row — FIXED 17 Dec

Reported by the user with a screenshot: all 1,164 merchant rows read `0 txns`, `₹0` total
spend, `₹0` average and `—` last transaction, while the KPI strip above them reads
Total Spend ₹53,338 / 11 transactions this month. The user asked for this to be written up,
not fixed; they then asked for it to be fixed and deployed in the same session, and it was.
Two migrations were applied. **Section 8 is kept in full because the remaining data-quality
faults below are still open.**

**Outcome:** all 11 live transactions and 3,224 of 3,885 statement transactions now attribute
to a merchant, each counted exactly once. 1,042 of 1,164 merchants show activity. Verified
live in the browser. No frontend code changed, so nothing needed redeploying.

### What was actually measured (read-only, live DB)

```
merchant_memory rows                     1164
transactions rows                          11
transactions with merchant_id set           0   <-- none, ever
statement_transactions rows              3885
statement_transactions.merchant_id    column does not exist
duplicate normalized_merchant values        4
junk merchant rows (times / digits / dash)  8
```

`vw_merchants` computes `transaction_count`, `total_spend` and `last_transaction_at` as
three correlated subqueries over **`transactions` only**, each matching:

```sql
t.merchant_id = mm.id
OR t.merchant_id IS NULL AND upper(trim(t.merchant)) = upper(trim(mm.normalized_merchant))
OR t.merchant_id IS NULL AND upper(trim(t.merchant)) = upper(trim(mm.display_name))
```

### Two separate faults

**(a) The FK is never populated.** `transactions.merchant_id` is NULL on all 11 rows, so the
view always falls through to exact, case-folded *name* matching. Workflow C writes the
merchant as free text (`merchant`, `merchant_raw`) and never resolves it to a
`merchant_memory.id`, even though `lookup_merchant` and
`fn_resolve_merchant_default_category` exist for exactly that. Any spelling drift between
the alert text and `normalized_merchant` means no match. `aliases` is stored but the view
does not consult it, so aliasing cannot rescue a miss either.

**(b) 3,885 statement transactions are invisible to this page.** The view never reads
`statement_transactions`, and that table has **no `merchant_id` column**, so the link cannot
be made today without a migration. This is the bulk of the missing activity and almost
certainly what the user means by "statement transaction not mapping to it correctly".

**Decided and implemented: both ledgers count.** The standing rule is that
`transactions` and `statement_transactions` are separate ledgers and are never summed —
that rule was given specifically for Financial Pulse. Merchant Center is master data rather
than a live cash position, so counting statement activity there may well be correct, but
and the user's report ("statement transaction not mapping to it correctly") settled it.
`vw_merchants` now counts both, and additionally exposes `live_transaction_count` and
`statement_transaction_count` separately so no caller is ever forced to take the sum.

### Also wrong, independently of the above

- **Duplicate merchants with conflicting categories.** `3M Car Care` appears five times in
  the screenshot mapped to Personal Care, Loans & EMI, Other, Personal Care and Loans & EMI.
  Four duplicate `normalized_merchant` values exist, plus more duplicated on `display_name`.
  A merge path exists in the Module 6 contract (`MergeDialog`, "Merge should preserve audit
  history") — use that rather than deleting rows.
- **8 junk merchant rows** created by the parser mistaking fragments for merchant names:
  `11:06 AM`, `12:12 AM`, `2:03 PM`, `6:10 PM`, `6:13 PM`, `6:15 PM`, `000`, and a bare dash.
  These are a Workflow C/D extraction defect, not a frontend one — cleaning the rows without
  fixing the extraction will just let them come back. Note the time-shaped ones look related
  to the `transaction_time` parsing added on 2026-11-23.
- **The KPI strip does not reconcile with the rows beneath it** (₹53,338 / 11 txns vs all
  zeros), so it is computed by a different path from `vw_merchants`. Check whether it is
  reading a different view or aggregating client-side before trusting either number.

### What was applied (2 migrations)

1. `merchant_center_count_both_ledgers` — counted `statement_transactions` as well, and
   started consulting `aliases`, which the old definition stored but ignored.
2. `merchant_center_attribute_each_txn_once` — **required**, because (1) alone was wrong.
   Matching each merchant row independently let duplicate master rows each claim the same
   transaction: 3,885 statement rows became 13,452 links and total spend inflated to about
   Rs.21.4 crore. Inflated figures are worse than the zeros they replaced. Now every name a
   merchant answers to becomes a key, each key is owned by exactly one merchant, and a
   transaction attributes to that single owner (`transactions.merchant_id` wins when set).

Consequence worth knowing: **a duplicate master row now reports 0 instead of a copy of its
twin's figures.** That is deliberate — it keeps totals truthful and leaves the duplicates
visible so they can be merged, rather than hiding them behind multiplied numbers.

### Still open after the fix

1. **661 statement transactions match no merchant at all** (3,224 of 3,885 matched). These
   need either new `merchant_memory` rows or aliases added to existing ones.
2. **Workflow C still never writes `merchant_id`** — all matching is by name, so spelling
   drift still misses. Resolve it via `lookup_merchant` at ingest and backfill.
3. **The KPI strip still does not agree with the rows.** It reads Rs.2,47,39,114 while the
   view sums to Rs.2,61,21,416, so it is computed by a different path. Reconcile the two.
4. **8 junk merchant rows** (`11:06 AM`, `12:12 AM`, `2:03 PM`, `6:10 PM`, `6:13 PM`,
   `6:15 PM`, `000`, a bare dash) — a Workflow C/D extraction defect, likely related to the
   `transaction_time` parsing added 2026-11-23. Fix extraction first or they return.
   Note `000` now shows 2 txns and a last transaction of 01 Jan 2000, so junk rows are
   absorbing real statement lines — those lines are mis-parsed, not merely cosmetic.
5. **Merge the duplicates**, preserving audit history (Module 6's `MergeDialog`).
